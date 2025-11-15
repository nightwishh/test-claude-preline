#!/usr/bin/env python3
import argparse
import io
import json
import os
import re
import sys
import subprocess
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
SCRIPT_DIR = Path(__file__).resolve().parent
CHECK_SCRIPT = SCRIPT_DIR / "check.py"


def run_post_edit_check(path: str) -> None:
    if not CHECK_SCRIPT.exists():
        return

    abs_path = os.path.abspath(path)
    cmd = [sys.executable, str(CHECK_SCRIPT), abs_path]
    
    # Enable JSX syntax checking for .tsx/.jsx files
    if abs_path.endswith(('.tsx', '.jsx')):
        cmd.append('--jsx-syntax')
    
    print(f"[edit.py] Running post-edit check for {abs_path}")
    result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)

    if result.stdout:
        end = "" if result.stdout.endswith("\n") else "\n"
        print(result.stdout, end=end)

    if result.stderr:
        end = "" if result.stderr.endswith("\n") else "\n"
        print(result.stderr, file=sys.stderr, end=end)

    if result.returncode == 0:
        print(f"[edit.py] ✅ check.py passed for {abs_path}")
    else:
        print(
            f"[edit.py] ⚠️ check.py reported issues for {abs_path} (exit {result.returncode}).",
            file=sys.stderr,
        )


# -------------------------
# IO + newline preservation
# -------------------------

def read_file(path: str, encoding: str) -> str:
    with io.open(path, "r", encoding=encoding, errors="replace", newline="") as f:
        return f.read()


def write_file(path: str, text: str, encoding: str) -> None:
    # Ensure parent directory exists if the path includes directories
    parent = os.path.dirname(path)
    if parent and not os.path.isdir(parent):
        os.makedirs(parent, exist_ok=True)
    with io.open(path, "w", encoding=encoding, newline="") as f:
        f.write(text)


def detect_newline_style(s: str) -> str:
    if "\r\n" in s:
        return "\r\n"
    if "\r" in s and "\n" not in s:
        return "\r"
    return "\n"


def split_lines_keep_style(s: str) -> Tuple[List[str], str, bool]:
    """Returns (lines_without_endings, newline_style, had_final_newline)"""
    newline = detect_newline_style(s)
    had_final_nl = s.endswith(("\n", "\r", "\r\n"))
    lines = s.splitlines(keepends=False)
    return lines, newline, had_final_nl


def join_lines_with_style(lines: List[str], newline: str, ensure_final_newline: Optional[bool]) -> str:
    out = newline.join(lines)
    if ensure_final_newline is True:
        if not out.endswith(("\n", "\r", "\r\n")):
            out += newline
    elif ensure_final_newline is False:
        # leave as-is (no forced trailing newline)
        pass
    else:
        # preserve prior behavior (handled by caller)
        pass
    return out


def read_text_arg(text: Optional[str], file_path: Optional[str], encoding: str) -> Optional[str]:
    if text is not None:
        if text == "-":
            return sys.stdin.read()
        return text
    if file_path:
        with io.open(file_path, "r", encoding=encoding, errors="replace") as f:
            return f.read()
    return None

# -------------------------
# Line-number helpers
# -------------------------

def clamp_range_1based(n_from: int, n_to: int, total: int) -> Tuple[int, int]:
    """
    Returns 0-based [start, end_excl] or (-1, -1) if invalid after clamping.
    Special-case: when total == 0, accept any range as the empty slice (0, 0).
    """
    if total <= 0:
        return 0, 0

    n_from = max(1, n_from)
    n_to = min(total, n_to)
    if n_from > n_to:
        return -1, -1
    return n_from - 1, n_to


def check_insert_at(at: int, total: int) -> int:
    """
    Insert BEFORE 1..total+1; returns 0-based index where to insert.
    at == total+1 means append.
    """
    if at < 1 or at > total + 1:
        raise ValueError(f"--at must be between 1 and {total+1} (got {at})")
    return at - 1

# -------------------------
# Preview helpers (using read.py)
# -------------------------

MAX_PREVIEW_LINES = 60  # suppress preview when it would print more than this many lines


def run_read_preview_by_range(read_script: str, path: str, lfrom: int, lto: int) -> Tuple[int, str]:
    """Call read.py to print a bounded range [lfrom..lto] inclusive, with line numbers."""
    cmd = [sys.executable, read_script, path, "--from", str(lfrom), "--to", str(lto)]
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    return proc.returncode, proc.stdout


def run_read_preview_by_grep(read_script: str, path: str, pattern: str, before: int, after: int, use_regex: bool = False) -> Tuple[int, str]:
    """Call read.py to grep for pattern with context."""
    cmd = [sys.executable, read_script, path, "--grep", pattern, "-B", str(before), "-A", str(after)]
    if use_regex:
        cmd.append("-r")
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    return proc.returncode, proc.stdout


def sanitize_grep_literal(s: str) -> str:
    """Use a short, likely-present literal from s for grep preview."""
    for line in s.splitlines():
        lit = line.strip()
        if lit:
            return lit[:80]
    return s[:80] if s else ""

# -------------------------
# Core ops
# -------------------------

def op_replace(lines: List[str], start: int, end_excl: int, new_lines: List[str]) -> None:
    lines[start:end_excl] = new_lines


def op_delete(lines: List[str], start: int, end_excl: int) -> None:
    del lines[start:end_excl]


def op_insert(lines: List[str], idx: int, new_lines: List[str]) -> None:
    if not new_lines:
        return
    lines[idx:idx] = new_lines


def op_append(lines: List[str], new_lines: List[str]) -> None:
    if not new_lines:
        return
    lines.extend(new_lines)


def op_regex(text: str, pattern: str, repl: str, flags: int, count: int) -> Tuple[str, int]:
    rx = re.compile(pattern, flags)
    new_text, n = rx.subn(repl, text, count=count if count >= 0 else 0)
    return new_text, n

# -------------------------
# CLI
# -------------------------

def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        description="Simple, capable file editor (replace/delete/insert/append/regex). Line numbers are 1-based."
    )
    p.add_argument("--batch", dest="batch_file",
                   help="Path to a JSON file containing a batch of edit operations (object with 'operations' array or an array).")
    p.add_argument("--batch-json", dest="batch_json",
                   help="Inline JSON string describing a batch of edit operations (object with 'operations' array or an array).")
    p.add_argument("--encoding", default="utf-8", help="File encoding (default: utf-8).")
    p.add_argument("--backup", action="store_true", help="Write a .bak backup file (disabled by default).")
    p.add_argument("--dry-run", action="store_true", help="Show what would happen; do not modify files.")
    # newline control: default None = preserve; True = force ensure; False = force no final newline
    p.add_argument("--ensure-final-newline", action="store_true", help="Ensure the output ends with a newline.")
    p.add_argument("--no-final-newline", action="store_true", help="Ensure the output does NOT end with a newline.")

    # Preview controls
    p.add_argument("--read-script", default="src/scripts/read.py",
                   help="Path to read.py used for previews (default: src/scripts/read.py).")
    p.add_argument("-B", "--context-before", type=int, default=20, help="Preview lines before the edited block (default: 20).")
    p.add_argument("-A", "--context-after", type=int, default=20, help="Preview lines after the edited block (default: 20).")
    p.add_argument("--no-preview", action="store_true", help="Disable printing the edited section preview.")

    sub = p.add_subparsers(dest="cmd")
    sub.required = False

    # replace
    sp = sub.add_parser("replace", help="Replace a line range or target snippet with provided text.")
    sp.add_argument("path")
    sp.add_argument("--from", dest="line_from", type=int, help="Starting line number (optional). Default: 1 or inferred from context.")
    sp.add_argument("--to", dest="line_to", type=int, help="Ending line number (optional). Default: end of file when omitted.")
    sp.add_argument("--text", help="Inline text to use. Use '-' to read from stdin.")
    sp.add_argument("--file", dest="text_file", help="Read replacement text from file.")
    sp.add_argument("--target", help="Literal or regex snippet to replace when line numbers are omitted.")
    sp.add_argument("--target-is-regex", action="store_true", help="Treat --target as a regular expression.")
    sp.add_argument("--target-ignore-case", action="store_true", help="Regex flag: IGNORECASE.")
    sp.add_argument("--target-multiline", action="store_true", help="Regex flag: MULTILINE.")
    sp.add_argument("--target-dotall", action="store_true", help="Regex flag: DOTALL.")
    sp.add_argument("--target-count", type=int, default=-1, help="Maximum number of target matches to replace (-1 = all).")

    # delete
    sp = sub.add_parser("delete", help="Delete a line range.")
    sp.add_argument("path")
    sp.add_argument("--from", dest="line_from", type=int, required=True)
    sp.add_argument("--to", dest="line_to", type=int, required=True)

    # insert
    sp = sub.add_parser("insert", help="Insert text BEFORE a given line number (1..len+1).")
    sp.add_argument("path")
    sp.add_argument("--at", dest="line_at", type=int, required=True)
    sp.add_argument("--text", help="Inline text to insert. Use '-' to read from stdin.")
    sp.add_argument("--file", dest="text_file", help="Read text to insert from file.")

    # append
    sp = sub.add_parser("append", help="Append text to the end of file.")
    sp.add_argument("path")
    sp.add_argument("--text", help="Inline text to append. Use '-' to read from stdin.")
    sp.add_argument("--file", dest="text_file", help="Read text to append from file.")

    # regex
    sp = sub.add_parser("regex", help="Regex search/replace across the whole file.")
    sp.add_argument("path")
    sp.add_argument("--pattern", required=True, help="Regular expression pattern.")
    sp.add_argument("--repl", required=True, help="Replacement text. Use '\\n' in shell for newlines.")
    sp.add_argument("-i", "--ignore-case", action="store_true")
    sp.add_argument("-m", "--multiline", action="store_true", help="^/$ match line starts/ends across lines.")
    sp.add_argument("-s", "--dotall", action="store_true", help="Dot matches newlines.")
    sp.add_argument("--count", type=int, default=-1, help="Max replacements (-1 = all).")

    return p

# -------------------------
# Batch helpers
# -------------------------

def load_batch_operations(batch_file: Optional[str], batch_json: Optional[str]) -> Optional[List[Dict[str, Any]]]:
    if not batch_file and not batch_json:
        return None

    if batch_file and batch_json:
        print("error: use only one of --batch or --batch-json.", file=sys.stderr)
        sys.exit(2)

    if batch_file:
        try:
            with io.open(batch_file, "r", encoding="utf-8") as fh:
                raw = fh.read()
        except OSError as exc:
            print(f"error: could not read batch file {batch_file}: {exc}", file=sys.stderr)
            sys.exit(2)
    else:
        raw = batch_json or ""

    try:
        data = json.loads(raw)
    except json.JSONDecodeError as exc:
        print(f"error: failed to parse batch JSON: {exc}", file=sys.stderr)
        sys.exit(2)

    if isinstance(data, dict):
        operations = data.get("operations")
        if operations is None:
            print("error: batch JSON object must contain an 'operations' array.", file=sys.stderr)
            sys.exit(2)
    elif isinstance(data, list):
        operations = data
    else:
        print("error: batch JSON must be an array or an object containing 'operations'.", file=sys.stderr)
        sys.exit(2)

    if not isinstance(operations, list):
        print("error: 'operations' must be an array.", file=sys.stderr)
        sys.exit(2)

    if not operations:
        print("error: batch JSON contains no operations.", file=sys.stderr)
        sys.exit(2)

    return operations


def gather_global_cli_tokens(args: argparse.Namespace, parser: argparse.ArgumentParser) -> List[str]:
    tokens: List[str] = []
    if getattr(args, "encoding", parser.get_default("encoding")) != parser.get_default("encoding"):
        tokens.extend(["--encoding", str(args.encoding)])
    if getattr(args, "backup", False):
        tokens.append("--backup")
    if getattr(args, "dry_run", False):
        tokens.append("--dry-run")
    if getattr(args, "ensure_final_newline", False):
        tokens.append("--ensure-final-newline")
    if getattr(args, "no_final_newline", False):
        tokens.append("--no-final-newline")
    if getattr(args, "no_preview", False):
        tokens.append("--no-preview")

    if getattr(args, "context_before", parser.get_default("context_before")) != parser.get_default("context_before"):
        tokens.extend(["--context-before", str(args.context_before)])
    if getattr(args, "context_after", parser.get_default("context_after")) != parser.get_default("context_after"):
        tokens.extend(["--context-after", str(args.context_after)])
    if getattr(args, "read_script", parser.get_default("read_script")) != parser.get_default("read_script"):
        tokens.extend(["--read-script", str(args.read_script)])

    return tokens


def _stringify(value: Any) -> str:
    return value if isinstance(value, str) else str(value)


def _get_non_empty_string(op: Dict[str, Any], key: str) -> Optional[str]:
    if key not in op or op[key] is None:
        return None

    value = _stringify(op[key])
    if value.strip() == "":
        return None

    return value


def _coerce_to_bool(value: Any, key: str, op_idx: int) -> bool:
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return value != 0
    if isinstance(value, str):
        normalized = value.strip().lower()
        if normalized in {"1", "true", "yes", "y", "on"}:
            return True
        if normalized in {"0", "false", "no", "n", "off"}:
            return False
    raise ValueError(f"operation #{op_idx}: '{key}' must be a boolean value")


def _add_optional_bool(tokens: List[str], op: Dict[str, Any], key: str, flag: str, op_idx: int) -> None:
    if key not in op:
        return
    value = op[key]
    bool_value = _coerce_to_bool(value, key, op_idx)
    if bool_value:
        tokens.append(flag)


def _add_optional_string(tokens: List[str], op: Dict[str, Any], key: str, flag: str, op_idx: int) -> None:
    if key not in op or op[key] is None:
        return
    value = _stringify(op[key])
    if value.strip() == "":
        return
    tokens.extend([flag, value])


def _add_optional_int(tokens: List[str], op: Dict[str, Any], key: str, flag: str, op_idx: int) -> None:
    if key not in op or op[key] is None:
        return
    try:
        value = int(op[key])
    except (TypeError, ValueError):
        raise ValueError(f"operation #{op_idx}: '{key}' must be an integer") from None
    tokens.extend([flag, str(value)])


def build_cli_tokens_for_operation(op: Dict[str, Any], op_idx: int, global_tokens: List[str]) -> List[str]:
    if not isinstance(op, dict):
        raise ValueError(f"operation #{op_idx} must be an object")

    tokens = list(global_tokens)

    prefix_tokens: List[str] = []
    _add_optional_string(prefix_tokens, op, "encoding", "--encoding", op_idx)
    _add_optional_bool(prefix_tokens, op, "backup", "--backup", op_idx)
    _add_optional_bool(prefix_tokens, op, "dry_run", "--dry-run", op_idx)
    _add_optional_bool(prefix_tokens, op, "ensure_final_newline", "--ensure-final-newline", op_idx)
    _add_optional_bool(prefix_tokens, op, "no_final_newline", "--no-final-newline", op_idx)
    _add_optional_bool(prefix_tokens, op, "no_preview", "--no-preview", op_idx)
    _add_optional_string(prefix_tokens, op, "read_script", "--read-script", op_idx)
    _add_optional_int(prefix_tokens, op, "context_before", "--context-before", op_idx)
    _add_optional_int(prefix_tokens, op, "context_after", "--context-after", op_idx)

    if prefix_tokens:
        tokens.extend(prefix_tokens)

    op_name_raw = op.get("operation") or op.get("cmd")
    if op_name_raw is None or str(op_name_raw).strip() == "":
        raise ValueError(f"operation #{op_idx} is missing the 'operation' field")
    op_name_normalized = str(op_name_raw).strip().lower()

    alias_map = {
        "replace_file": "replace",
        "replace-file": "replace",
    }

    op_name = alias_map.get(op_name_normalized, op_name_normalized)

    tokens.append(op_name)

    if "path" not in op or op["path"] is None:
        raise ValueError(f"operation #{op_idx} is missing the 'path' field")
    tokens.append(_stringify(op["path"]))

    if op_name == "replace":
        _add_optional_int(tokens, op, "line_from", "--from", op_idx)
        _add_optional_int(tokens, op, "line_to", "--to", op_idx)

        text_file_value = _get_non_empty_string(op, "text_file")
        if text_file_value is not None:
            tokens.extend(["--file", text_file_value])
        else:
            text_value = op.get("text")
            if text_value is None:
                text_value = op.get("replacement")
            if text_value is not None:
                tokens.extend(["--text", _stringify(text_value)])

        if op.get("target") is not None:
            tokens.extend(["--target", _stringify(op["target"])])
        _add_optional_bool(tokens, op, "target_is_regex", "--target-is-regex", op_idx)
        _add_optional_bool(tokens, op, "target_ignore_case", "--target-ignore-case", op_idx)
        _add_optional_bool(tokens, op, "target_multiline", "--target-multiline", op_idx)
        _add_optional_bool(tokens, op, "target_dotall", "--target-dotall", op_idx)
        _add_optional_int(tokens, op, "target_count", "--target-count", op_idx)

    elif op_name == "delete":
        _add_optional_int(tokens, op, "line_from", "--from", op_idx)
        _add_optional_int(tokens, op, "line_to", "--to", op_idx)

    elif op_name == "insert":
        _add_optional_int(tokens, op, "line_at", "--at", op_idx)
        text_file_value = _get_non_empty_string(op, "text_file")
        if text_file_value is not None:
            tokens.extend(["--file", text_file_value])
        elif op.get("text") is not None:
            tokens.extend(["--text", _stringify(op["text"])])

    elif op_name == "append":
        text_file_value = _get_non_empty_string(op, "text_file")
        if text_file_value is not None:
            tokens.extend(["--file", text_file_value])
        elif op.get("text") is not None:
            tokens.extend(["--text", _stringify(op["text"])])

    elif op_name == "regex":
        if op.get("pattern") is None:
            raise ValueError(f"operation #{op_idx}: 'pattern' is required for regex edits")
        tokens.extend(["--pattern", _stringify(op["pattern"])])

        replacement = op.get("replacement")
        if replacement is None:
            replacement = op.get("text")
        if replacement is None:
            raise ValueError(f"operation #{op_idx}: 'replacement' (or 'text') is required for regex edits")
        tokens.extend(["--repl", _stringify(replacement)])

        _add_optional_bool(tokens, op, "ignore_case", "--ignore-case", op_idx)
        _add_optional_bool(tokens, op, "regex_ignore_case", "--ignore-case", op_idx)
        _add_optional_bool(tokens, op, "multiline", "--multiline", op_idx)
        _add_optional_bool(tokens, op, "regex_multiline", "--multiline", op_idx)
        _add_optional_bool(tokens, op, "dotall", "--dotall", op_idx)
        _add_optional_bool(tokens, op, "regex_dotall", "--dotall", op_idx)
        _add_optional_int(tokens, op, "count", "--count", op_idx)
        _add_optional_int(tokens, op, "regex_count", "--count", op_idx)

    else:
        raise ValueError(f"operation #{op_idx}: unsupported operation '{op_name_raw}'")

    return tokens

# -------------------------
# Execution helpers
# -------------------------

def execute_single_command(args: argparse.Namespace) -> None:
    ensure_final: Optional[bool] = None
    if getattr(args, "ensure_final_newline", False) and getattr(args, "no_final_newline", False):
        print("error: choose either --ensure-final-newline or --no-final-newline, not both.", file=sys.stderr)
        sys.exit(2)
    if getattr(args, "ensure_final_newline", False):
        ensure_final = True
    elif getattr(args, "no_final_newline", False):
        ensure_final = False

    cmd = getattr(args, "cmd", None)
    if not cmd:
        print("error: missing subcommand (replace/delete/insert/append/regex).", file=sys.stderr)
        sys.exit(2)

    path = getattr(args, "path", None)
    if not path:
        print("error: command requires a path argument.", file=sys.stderr)
        sys.exit(2)

    file_exists = os.path.isfile(path)
    encoding = args.encoding

    if cmd == "replace":
        if file_exists:
            original = read_file(path, encoding)
            lines, newline, had_final = split_lines_keep_style(original)
        else:
            original = ""
            lines = []
            newline = "\n"
            had_final = False
    else:
        if not file_exists:
            print(f"error: file not found: {path}", file=sys.stderr)
            sys.exit(2)
        original = read_file(path, encoding)
        lines, newline, had_final = split_lines_keep_style(original)

    total_before = len(lines)
    action_summary = ""
    edited_start_1based: Optional[int] = None
    edited_end_1based: Optional[int] = None

    if cmd == "replace":
        new_text = read_text_arg(getattr(args, "text", None), getattr(args, "text_file", None), encoding)
        if new_text is None:
            print("error: replace requires --text/--file (or --text - for stdin).", file=sys.stderr)
            sys.exit(2)

        target = getattr(args, "target", None)
        line_from = getattr(args, "line_from", None)
        line_to = getattr(args, "line_to", None)
        target_is_regex = getattr(args, "target_is_regex", False)
        target_ignore_case = getattr(args, "target_ignore_case", False)
        target_multiline = getattr(args, "target_multiline", False)
        target_dotall = getattr(args, "target_dotall", False)
        target_count = getattr(args, "target_count", -1)

        if file_exists:
            if target:
                flags = 0
                if target_ignore_case:
                    flags |= re.IGNORECASE
                if target_multiline:
                    flags |= re.MULTILINE
                if target_dotall:
                    flags |= re.DOTALL

                pattern = target if target_is_regex else re.escape(target)
                regex = re.compile(pattern, flags)
                max_replacements = target_count if target_count is not None and target_count >= 0 else 0
                final_text, replacements = regex.subn(lambda _: new_text, original, count=max_replacements)

                if replacements == 0:
                    print(f"warning: target not found in {path}", file=sys.stderr)

                lines, newline, had_final = split_lines_keep_style(final_text)
                action_summary = f"replaced {replacements} occurrence(s) using target"
                edited_start_1based = None
                edited_end_1based = None
            else:
                effective_from = line_from if line_from is not None else 1
                effective_to = line_to if line_to is not None else len(lines)

                if len(lines) == 0:
                    effective_to = 0 if line_to is None else line_to

                start, end_excl = clamp_range_1based(effective_from, effective_to, len(lines))
                if start == -1:
                    print("error: invalid range (from > to) after clamping.", file=sys.stderr)
                    sys.exit(2)

                new_lines = new_text.splitlines()
                op_replace(lines, start, end_excl, new_lines)
                edited_start_1based = start + 1
                edited_end_1based = start + len(new_lines)

                if line_from is None and line_to is None:
                    action_summary = f"replaced entire file content with {len(new_lines)} line(s)"
                else:
                    lf = effective_from
                    lt = effective_to if (effective_to is not None and effective_to > 0) else lf + max(len(new_lines), 1) - 1
                    action_summary = f"replaced lines {lf}-{lt} with {len(new_lines)} line(s)"
        else:
            lines, newline, had_final = split_lines_keep_style(new_text)
            edited_start_1based = 1
            edited_end_1based = len(lines)
            action_summary = f"created new file with {len(lines)} line(s) (replace on missing file)"

    elif cmd == "delete":
        start, end_excl = clamp_range_1based(args.line_from, args.line_to, len(lines))
        if start == -1:
            print("error: invalid range (from > to) after clamping.", file=sys.stderr)
            sys.exit(2)
        count = end_excl - start
        op_delete(lines, start, end_excl)
        action_summary = f"deleted lines {args.line_from}-{args.line_to} ({count} line(s))"
        seam_line = start + 1
        edited_start_1based = seam_line
        edited_end_1based = seam_line

    elif cmd == "insert":
        new_text = read_text_arg(getattr(args, "text", None), getattr(args, "text_file", None), encoding)
        if new_text is None:
            print("error: insert requires --text/--file (or --text - for stdin).", file=sys.stderr)
            sys.exit(2)
        new_lines = new_text.splitlines()
        try:
            idx = check_insert_at(args.line_at, len(lines))
        except ValueError as exc:
            print(f"error: {exc}", file=sys.stderr)
            sys.exit(2)
        op_insert(lines, idx, new_lines)
        action_summary = f"inserted {len(new_lines)} line(s) before line {args.line_at}"
        edited_start_1based = idx + 1
        edited_end_1based = idx + len(new_lines)

    elif cmd == "append":
        new_text = read_text_arg(getattr(args, "text", None), getattr(args, "text_file", None), encoding)
        if new_text is None:
            print("error: append requires --text/--file (or --text - for stdin).", file=sys.stderr)
            sys.exit(2)
        new_lines = new_text.splitlines()
        op_append(lines, new_lines)
        action_summary = f"appended {len(new_lines)} line(s) at end"
        edited_start_1based = total_before + 1
        edited_end_1based = total_before + len(new_lines)

    elif cmd == "regex":
        flags = 0
        if args.ignore_case:
            flags |= re.IGNORECASE
        if args.multiline:
            flags |= re.MULTILINE
        if args.dotall:
            flags |= re.DOTALL

        if not file_exists:
            print(f"error: file not found: {path}", file=sys.stderr)
            sys.exit(2)

        new_text, n = op_regex(original, args.pattern, args.repl, flags, args.count)
        action_summary = f"regex replaced {n} occurrence(s)"

        if args.dry_run:
            print(f"{path}: {action_summary} (dry-run)")
            return

        if args.backup and file_exists:
            write_file(path + ".bak", original, encoding)

        write_file(path, new_text, encoding)
        print(f"{path}: {action_summary}")

        if not args.no_preview and n > 0:
            grep_literal = sanitize_grep_literal(args.repl)
            if grep_literal:
                rc, out = run_read_preview_by_grep(
                    args.read_script, path, grep_literal, args.context_before, args.context_after, use_regex=False
                )
                if rc != 0:
                    print("(preview failed)", file=sys.stderr)
                else:
                    preview_len = len(out.splitlines())
                    if preview_len > MAX_PREVIEW_LINES:
                        print(f"--- preview suppressed: would print {preview_len} lines (limit {MAX_PREVIEW_LINES}). ---")
                    elif preview_len > 0:
                        print(f"--- preview (grep replacement with -B {args.context_before} -A {args.context_after}) ---")
                        sys.stdout.write(out)
        run_post_edit_check(path)
        return

    else:
        print(f"error: unsupported command '{cmd}'", file=sys.stderr)
        sys.exit(2)

    desired_final = had_final if ensure_final is None else ensure_final
    out = "\n".join(lines)
    out = out.replace("\n", newline)
    if desired_final and not out.endswith(("\n", "\r", "\r\n")):
        out += newline
    if not desired_final and out.endswith(("\n", "\r", "\r\n")):
        if out.endswith("\r\n"):
            out = out[:-2]
        else:
            out = out[:-1]

    if args.dry_run:
        print(f"{path}: {action_summary} (dry-run)")
        return

    if args.backup and file_exists:
        write_file(path + ".bak", original, encoding)

    write_file(path, out, encoding)
    print(f"{path}: {action_summary}")

    if not args.no_preview and edited_start_1based is not None and edited_end_1based is not None:
        total_after = len(lines)
        start_win = max(1, edited_start_1based - args.context_before)
        end_win = min(total_after, edited_end_1based + args.context_after)
        preview_len = end_win - start_win + 1

        if preview_len > MAX_PREVIEW_LINES:
            edited_block_len = max(0, edited_end_1based - edited_start_1based + 1)
            print(
                f"--- preview suppressed: would print {preview_len} lines "
                f"(edited block: {edited_block_len} line(s); limit {MAX_PREVIEW_LINES}). ---"
            )
        else:
            print(
                f"--- preview (lines {start_win}-{end_win}, around edited block "
                f"{edited_start_1based}-{edited_end_1based}) ---"
            )
            rc, preview_out = run_read_preview_by_range(args.read_script, path, start_win, end_win)
            if rc != 0:
                print("(preview failed)", file=sys.stderr)
            else:
                sys.stdout.write(preview_out)

    run_post_edit_check(path)

# -------------------------
# Entrypoint
# -------------------------

def main() -> None:
    parser = build_parser()
    args, unknown = parser.parse_known_args()
    if unknown:
        print(f"[warn] ignoring unknown args: {' '.join(unknown)}", file=sys.stderr)

    operations = load_batch_operations(args.batch_file, args.batch_json)

    if operations is None:
        if not args.cmd:
            parser.print_usage(sys.stderr)
            sys.exit(2)
        execute_single_command(args)
        return

    if args.cmd:
        print("error: cannot specify both batch mode and an inline subcommand.", file=sys.stderr)
        sys.exit(2)

    global_tokens = gather_global_cli_tokens(args, parser)

    for idx, op in enumerate(operations, start=1):
        try:
            token_list = build_cli_tokens_for_operation(op, idx, global_tokens)
        except ValueError as exc:
            print(f"error: {exc}", file=sys.stderr)
            sys.exit(2)

        try:
            op_args = parser.parse_args(token_list)
        except SystemExit as exc:
            print(f"error: failed to parse batch operation #{idx}", file=sys.stderr)
            sys.exit(exc.code)

        execute_single_command(op_args)


if __name__ == "__main__":
    main()
