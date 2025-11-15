#!/usr/bin/env python3
"""
Build helper for React app.

Usage:
  python3 src/scripts/build.py
  python3 src/scripts/build.py --cwd .           # specify app root
  python3 src/scripts/build.py --script build    # run a different npm script

Streams `npm run build` output and exits with the same status code.
"""

import argparse
import shutil
import subprocess
import sys
from pathlib import Path


def repo_root_from_here() -> Path:
    # If this file lives at src/scripts/build.py, repo root is two parents up.
    return Path(__file__).resolve().parents[2]


def ensure_tools():
    missing = []
    if shutil.which("npm") is None:
        missing.append("npm")
    if missing:
        print(
            f"[build.py] Missing required tool(s): {', '.join(missing)}. "
            "Please install Node.js (which provides npm).",
            file=sys.stderr,
        )
        sys.exit(127)


def ensure_package_json(cwd: Path):
    if not (cwd / "package.json").exists():
        print(
            f"[build.py] No package.json found in: {cwd}\n"
            "Use --cwd to point at your React app root.",
            file=sys.stderr,
        )
        sys.exit(2)


def run_stream(cmd, cwd: Path) -> int:
    print(f"[build.py] Running: {' '.join(cmd)}")
    print(f"[build.py] CWD: {cwd}\n")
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
        for line in proc.stdout:
            sys.stdout.write(line)
    except KeyboardInterrupt:
        proc.kill()
        raise
    proc.wait()
    return proc.returncode


def main():
    parser = argparse.ArgumentParser(description="Run npm build for the React app.")
    parser.add_argument(
        "--cwd",
        help="Directory to run from (React app root). Defaults to repo root (two levels up).",
    )
    parser.add_argument(
        "--script",
        default="build",
        help="NPM script name to run (default: build).",
    )
    args, unknown = parser.parse_known_args()
    if unknown:
       print(f"[warn] ignoring unknown args: {' '.join(unknown)}", file=sys.stderr)

    ensure_tools()

    cwd = Path(args.cwd).resolve() if args.cwd else repo_root_from_here()
    ensure_package_json(cwd)

    cmd = ["npm", "run", args.script]
    rc = run_stream(cmd, cwd)
    if rc == 0:
        print(f"\n[build.py] ✅ npm run {args.script} completed successfully.")
    else:
        print(f"\n[build.py] ❌ npm run {args.script} failed with exit code {rc}.", file=sys.stderr)
    sys.exit(rc)


if __name__ == "__main__":
    main()
