#!/usr/bin/env python3
"""
TypeScript / CSS checker helper.

Usage:
  python3 src/scripts/check.py                      # project-wide type check
  python3 src/scripts/check.py src/App.tsx          # show errors only for this file
  python3 src/scripts/check.py --project tsconfig.json [file]
  python3 src/scripts/check.py --cwd . [file]

Notes:
- TypeScript disallows combining -p/--project with explicit source files.
  To support "check a single file", we run a project-wide check (using your tsconfig)
  and filter diagnostics to only those that refer to the requested file.
"""

import argparse
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Optional, Tuple


def repo_root_from_here() -> Path:
    # If this file lives at src/scripts/check.py, repo root is two parents up.
    return Path(__file__).resolve().parents[2]


def ensure_tools():
    if shutil.which("npx") is None:
        print(
            "[check.py] Missing required tool: npx. "
            "Please install Node.js (which provides npm/npx).",
            file=sys.stderr,
        )
        sys.exit(127)


def ensure_package_json(cwd: Path):
    if not (cwd / "package.json").exists():
        print(
            f"[check.py] No package.json found in: {cwd}\n"
            "Use --cwd to point at your React app root.",
            file=sys.stderr,
        )
        sys.exit(2)


TS_LIKE_EXTS = {".ts", ".tsx", ".cts", ".mts", ".js", ".jsx"}
CSS_LIKE_EXTS = {".css", ".pcss", ".postcss", ".scss", ".sass", ".less"}


def run_and_filter(cmd, cwd: Path, target_file: Optional[Path]) -> Tuple[int, bool]:
    """
    Run the command, streaming output. If target_file is provided, only print
    diagnostics that belong to that file. Returns (process_exit_code, printed_any_for_target).
    """
    print(f"[check.py] Running: {' '.join(cmd)}")
    print(f"[check.py] CWD: {cwd}\n")

    # Normalize target matching to both relative and absolute forms
    rel_target = None
    abs_target = None
    if target_file is not None:
        abs_target = str(target_file.resolve())
        try:
            rel_target = str(target_file.resolve().relative_to(cwd.resolve()))
        except Exception:
            rel_target = target_file.name  # fallback

    # Pattern TypeScript uses: "<path>(line,col): <severity> TSxxxx: message"
    fileline_re = re.compile(r"^(?P<path>.*)\(\d+,\d+\):\s")

    printed_for_target = False
    in_block_for_target = False

    proc = subprocess.Popen(
        cmd,
        cwd=str(cwd),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
    )
    try:
        assert proc.stdout is not None
        for raw in proc.stdout:
            line = raw.rstrip("\n")

            if target_file is None:
                # No filtering; stream everything
                print(line)
                continue

            m = fileline_re.match(line)
            if m:
                fpath = m.group("path")
                # Normalize incoming path to absolute/relative comparisons
                if Path(fpath).is_absolute():
                    fpath_abs = str(Path(fpath).resolve())
                else:
                    fpath_abs = str((cwd / fpath).resolve())
                try:
                    fpath_rel = str(Path(fpath_abs).resolve().relative_to(cwd.resolve()))
                except Exception:
                    fpath_rel = fpath

                # Enter/exit block depending on whether this diagnostic starts for target file
                if fpath_abs == abs_target or fpath_rel == rel_target or fpath == rel_target or fpath == abs_target:
                    in_block_for_target = True
                    printed_for_target = True
                    print(line)
                else:
                    in_block_for_target = False
            else:
                # Continuation lines (notes, related info). Print only if we're inside target block.
                if target_file is None or in_block_for_target:
                    print(line)
                # otherwise suppress
        proc.wait()
        return proc.returncode, printed_for_target
    except KeyboardInterrupt:
        proc.kill()
        raise


def classify_mode(target_file: Optional[Path]) -> str:
    if target_file is None:
        return "tsc"

    suffix = target_file.suffix.lower()
    if suffix in CSS_LIKE_EXTS:
        return "css"

    return "tsc"


def path_for_cli(path: Path, cwd: Path) -> str:
    try:
        return str(path.resolve().relative_to(cwd.resolve()))
    except Exception:
        return str(path.resolve())


def run_jsx_syntax_check(cwd: Path, target_file: Path) -> tuple[int, bool]:
    """
    Run JSX/React syntax validation using Node.js with @babel/parser.
    Returns (exit_code, found_errors).
    """
    target_path = path_for_cli(target_file, cwd)
    abs_target = target_file.resolve()
    
    print(f"[check.py] Running JSX syntax check for {target_path}", file=sys.stderr)
    
    # Create a simple Node.js script to parse the file with Babel
    parse_script = '''
const fs = require('fs');
const parser = require('@babel/parser');

const filePath = process.argv[2];
const code = fs.readFileSync(filePath, 'utf8');

try {
  parser.parse(code, {
    sourceType: 'module',
    plugins: ['typescript', 'jsx']
  });
  console.log('✅ JSX syntax valid');
  process.exit(0);
} catch (error) {
  console.error('JSX Syntax Error:', error.message);
  console.error(`  at ${filePath}:${error.loc ? error.loc.line + ':' + error.loc.column : 'unknown'}`);
  process.exit(1);
}
'''
    
    import tempfile
    with tempfile.NamedTemporaryFile(mode='w', suffix='.cjs', delete=False, dir=cwd) as tmp:
        tmp_path = Path(tmp.name)
        tmp.write(parse_script)
    
    try:
        cmd = ["node", str(tmp_path), str(abs_target)]
        
        print(f"[check.py] Running: node <parser-script> {target_path}", file=sys.stderr)
        print(f"[check.py] CWD: {cwd}", file=sys.stderr)
        
        result = subprocess.run(
            cmd,
            cwd=cwd,
            capture_output=True,
            text=True,
            timeout=10
        )
        
        # Print output
        if result.stdout:
            for line in result.stdout.strip().split('\n'):
                if '✅' not in line:  # Don't print success marker yet
                    print(line, file=sys.stderr)
        
        if result.stderr:
            for line in result.stderr.strip().split('\n'):
                print(line, file=sys.stderr)
        
        if result.returncode == 0:
            print(f"[check.py] ✅ No JSX syntax errors in {target_path}", file=sys.stderr)
            return 0, False
        else:
            print(f"[check.py] ⚠️ JSX syntax errors found in {target_path}", file=sys.stderr)
            return 1, True
            
    except subprocess.TimeoutExpired:
        print(f"[check.py] ⚠️ JSX syntax check timed out", file=sys.stderr)
        return 0, False
    except FileNotFoundError:
        print(f"[check.py] ⚠️ Node.js not available - skipping JSX syntax check", file=sys.stderr)
        return 0, False
    except Exception as e:
        print(f"[check.py] ⚠️ JSX syntax check failed: {e}", file=sys.stderr)
        return 0, False
    finally:
        # Clean up temp file
        try:
            tmp_path.unlink()
        except:
            pass


def run_css_checks(cwd: Path, target_file: Path) -> int:
    target_path = path_for_cli(target_file, cwd)
    print(f"[check.py] CSS mode for: {target_path}")

    with tempfile.TemporaryDirectory(prefix="check-css-") as tmpdir:
        tailwind_output = Path(tmpdir) / "tailwind.css"
        lightning_output = Path(tmpdir) / "lightning.css"

        tailwind_cmd = [
            "npx",
            "tailwindcss",
            "--input",
            target_path,
            "--output",
            str(tailwind_output),
        ]

        rc_tailwind, _ = run_and_filter(tailwind_cmd, cwd, None)
        if rc_tailwind != 0:
            return rc_tailwind

        lightning_cmd = [
            "npx",
            "lightningcss",
            str(tailwind_output),
            "-o",
            str(lightning_output),
        ]

        rc_lightning, _ = run_and_filter(lightning_cmd, cwd, None)
        return rc_lightning


def main():
    parser = argparse.ArgumentParser(description="Run TypeScript (tsc), JSX syntax, or CSS checks.")
    parser.add_argument(
        "file",
        nargs="?",
        help="Optional path to a single .ts/.tsx file to check (output filtered to this file).",
    )
    parser.add_argument(
        "--project",
        "-p",
        help="Path to tsconfig.json (defaults to tsconfig.json in CWD if present).",
    )
    parser.add_argument(
        "--cwd",
        help="Directory to run from (React app root). Defaults to repo root (two levels up).",
    )
    parser.add_argument(
        "--no-pretty",
        action="store_true",
        help="Disable pretty output (forces --pretty false).",
    )
    parser.add_argument(
        "--jsx-syntax",
        action="store_true",
        help="Also run JSX/React syntax validation (catches unclosed tags, etc.).",
    )

    args, unknown = parser.parse_known_args()
    if unknown:
       print(f"[warn] ignoring unknown args: {' '.join(unknown)}", file=sys.stderr)

    ensure_tools()

    cwd = Path(args.cwd).resolve() if args.cwd else repo_root_from_here()
    ensure_package_json(cwd)

    target_file = None  # type: Optional[Path]
    if args.file:
        target_file = Path(args.file)
        if not target_file.exists():
            print(
                "[check.py] Warning: file not found: {} (tool may still reference it differently)."
                .format(target_file),
                file=sys.stderr,
            )

    mode = classify_mode(target_file)

    if mode == "css":
        if target_file is None:
            print("[check.py] Internal error: CSS mode requires a specific file.", file=sys.stderr)
            sys.exit(2)

        rc_css = run_css_checks(cwd, target_file)
        display_path = path_for_cli(target_file, cwd)
        if rc_css == 0:
            print(f"\n[check.py] ✅ CSS checks passed for {display_path}.")
        else:
            print(
                f"\n[check.py] ❌ CSS checks failed for {display_path} (exit {rc_css}).",
                file=sys.stderr,
            )
        sys.exit(rc_css)

    # Build the tsc command
    cmd = ["npx", "tsc", "--noEmit"]

    # Use tsconfig.json like VSCode does
    if args.project:
        cmd += ["-p", args.project]
    else:
        tsconfig = cwd / "tsconfig.json"
        if tsconfig.exists():
            cmd += ["-p", str(tsconfig)]

    # Keep output concise by default
    if args.no_pretty or os.environ.get("CI"):
        cmd += ["--pretty", "false"]

    # IMPORTANT: Do NOT append the file when -p is used; TS5042 forbids mixing.
    # If no -p was found (no tsconfig), fall back to passing the file (best effort).
    if target_file is not None:
        if "-p" not in cmd and "--project" not in cmd:
            # No project config available: best-effort single-file check
            cmd += [str(target_file)]
        # else: we will filter the project-wide diagnostics to the target file

    rc, printed_for_target = run_and_filter(cmd, cwd, target_file)

    # Run JSX syntax check if requested and we have a .tsx/.jsx file
    jsx_rc = 0
    jsx_errors = False
    if args.jsx_syntax and target_file is not None and target_file.suffix.lower() in ['.tsx', '.jsx']:
        jsx_rc, jsx_errors = run_jsx_syntax_check(cwd, target_file)
    
    # Exit logic:
    # - No specific file: mirror tsc exit code.
    # - Specific file: if we printed errors for it, use tsc exit; otherwise succeed (0),
    #   even if the project had other errors elsewhere.
    # - Also consider JSX syntax check results
    if target_file is None:
        final_rc = rc
        if rc == 0:
            print("\n[check.py] ✅ TypeScript check passed.")
        else:
            print(
                "\n[check.py] ❌ TypeScript check failed with exit code {}.".format(rc),
                file=sys.stderr,
            )
    else:
        if printed_for_target or jsx_errors:
            # Combine tsc and JSX errors
            final_rc = rc if (rc != 0 or jsx_rc != 0) else 0
            if final_rc == 0:
                print("\n[check.py] ✅ No errors in {}.".format(target_file))
            else:
                print(
                    "\n[check.py] ❌ Errors found in {}.".format(target_file),
                    file=sys.stderr,
                )
        else:
            final_rc = jsx_rc if jsx_rc != 0 else 0
            if final_rc == 0:
                msg = "[check.py] ✅ No errors in {}.".format(target_file)
                if rc != 0:
                    msg += " (Project has errors elsewhere.)"
                print("\n" + msg)
            else:
                print(
                    "\n[check.py] ❌ JSX syntax errors found in {}.".format(target_file),
                    file=sys.stderr,
                )

    sys.exit(final_rc)


if __name__ == "__main__":
    main()
