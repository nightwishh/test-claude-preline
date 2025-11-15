#!/usr/bin/env python3
"""
read.py — multi-file reader with per-file config:
- Always prints line numbers.
- Optional --from/--to, --head, --tail.
- --grep (plain or --regex) with -B/-A context and ANSI highlight.
- Reads from files or stdin (use path "-" for stdin).
- NEW: multiple files & per-file overrides via --file PATH[;key=val...].
"""

import argparse
import io
import os
import re
import sys
from typing import List, Tuple, Optional, Dict, Any

# ---------- IO ----------

def read_text(path: str, encoding: str) -> str:
    if path == "-":
        data = sys.stdin.read()
        return data
    with io.open(path, "r", encoding=encoding, errors="replace", newline="") as f:
        return f.read()

def split_lines(s: str) -> List[str]:
    # Split without endlines; we print our own '\n'
    return s.splitlines(keepends=False)

# ---------- Helpers ----------

def clamp_range_1based(n_from: Optional[int], n_to: Optional[int], total: int) -> Tuple[int, int]:
    """
    Returns 0-based [start, end_excl]; validates and clamps when possible.

    When the requested range lies completely past EOF (e.g. file shorter than --from),
    we return an empty slice instead of treating it as fatal.
    """
    if total <= 0:
        return 0, 0

    start = 1 if n_from is None else max(1, n_from)
    end = total if n_to is None else min(total, n_to)

    if start > total:
        # range starts beyond EOF -> empty slice
        return total, total

    if end < start:
        return -1, -1

    return start - 1, end

def make_matcher(pattern: str, regex: bool, ignore_case: bool):
    """
    Returns a function line -> List[(start,end)] of matches (always tuples).
    """
    flags = re.IGNORECASE if ignore_case else 0
    if regex:
        rx = re.compile(pattern, flags)
        def finder(line: str) -> List[Tuple[int,int]]:
            return [(m.start(), m.end()) for m in rx.finditer(line)]
        return finder
    else:
        needle = pattern if not ignore_case else pattern.lower()
        nlen = len(needle)
        def finder(line: str) -> List[Tuple[int,int]]:
            hay = line if not ignore_case else line.lower()
            out: List[Tuple[int,int]] = []
            i = 0
            while True:
                j = hay.find(needle, i)
                if j == -1: break
                out.append((j, j+nlen))
                i = j + max(nlen, 1)
            return out
        return finder

def highlight(line: str, spans: List[Tuple[int,int]], enable: bool) -> str:
    if not enable or not spans:
        return line
    parts, last = [], 0
    for a, b in spans:
        parts.append(line[last:a])
        parts.append("\x1b[31m")  # red
        parts.append(line[a:b])
        parts.append("\x1b[0m")
        last = b
    parts.append(line[last:])
    return "".join(parts)

# ---------- Per-file spec parsing ----------

def parse_bool(val: str) -> bool:
    return val.strip() in ("1", "true", "True", "yes", "Y", "y")

def parse_int(val: str) -> Optional[int]:
    try:
        return int(val)
    except Exception:
        return None

def parse_file_spec(spec: str) -> Dict[str, Any]:
    """
    PATH[;key=value;key=value...]
    keys: enc, from, to, head, tail, grep, regex(0/1), i(0/1), B, A
    """
    parts = spec.split(";")
    path = parts[0]
    kvs = {}
    for seg in parts[1:]:
        if not seg:
            continue
        if "=" not in seg:
            # allow bare flags like ;regex or ;i meaning True
            k = seg.strip()
            if k:
                kvs[k] = "1"
            continue
        k, v = seg.split("=", 1)
        kvs[k.strip()] = v.strip()
    out: Dict[str, Any] = {"path": path}
    # map keys
    if "enc" in kvs: out["encoding"] = kvs["enc"]
    if "from" in kvs and parse_int(kvs["from"]) is not None: out["line_from"] = parse_int(kvs["from"])
    if "to"   in kvs and parse_int(kvs["to"])   is not None: out["line_to"]   = parse_int(kvs["to"])
    if "head" in kvs and parse_int(kvs["head"]) is not None: out["head"]      = parse_int(kvs["head"])
    if "tail" in kvs and parse_int(kvs["tail"]) is not None: out["tail"]      = parse_int(kvs["tail"])
    if "grep" in kvs: out["grep"] = kvs["grep"]
    if "regex" in kvs: out["regex"] = parse_bool(kvs["regex"])
    if "i" in kvs: out["ignore_case"] = parse_bool(kvs["i"])
    if "B" in kvs and parse_int(kvs["B"]) is not None: out["before"] = parse_int(kvs["B"])
    if "A" in kvs and parse_int(kvs["A"]) is not None: out["after"]  = parse_int(kvs["A"])
    return out

# ---------- Core runners ----------

def run_grep_mode(lines: List[str], pattern: str, regex: bool, ignore_case: bool, before: int, after: int) -> bool:
    """
    Returns True if any match printed; False if no matches.
    """
    total = len(lines)
    finder = make_matcher(pattern, regex, ignore_case)
    hits_by_line: dict[int, List[Tuple[int,int]]] = {}
    for i, line in enumerate(lines):
        spans = finder(line)
        if spans:
            hits_by_line[i] = spans

    if not hits_by_line:
        return False

    # Build and merge windows around each hit
    windows: List[Tuple[int,int]] = []
    B, A = max(0, before), max(0, after)
    for idx in hits_by_line.keys():
        a = max(0, idx - B)
        b = min(total, idx + A + 1)
        windows.append((a, b))
    windows.sort()

    merged: List[Tuple[int,int]] = []
    for a, b in windows:
        if not merged or a > merged[-1][1]:
            merged.append((a, b))
        else:
            merged[-1] = (merged[-1][0], max(merged[-1][1], b))

    tty = sys.stdout.isatty()
    first = True
    for a, b in merged:
        if not first:
            print("----")
        first = False
        for j in range(a, b):
            ln = j + 1
            spans = hits_by_line.get(j, [])
            print(f"{ln:6d}  {highlight(lines[j], spans, enable=tty)}")
    return True

def run_range_mode(lines: List[str], line_from: Optional[int], line_to: Optional[int], head: Optional[int], tail: Optional[int]) -> None:
    total = len(lines)
    start, end = 0, total
    if head is not None and tail is not None:
        print("error: choose either --head or --tail, not both.", file=sys.stderr)
        sys.exit(2)

    if head is not None:
        n = max(0, min(head, total))
        start, end = 0, n
    elif tail is not None:
        n = max(0, min(tail, total))
        start, end = total - n, total
    elif line_from is not None or line_to is not None:
        start, end = clamp_range_1based(line_from, line_to, total)
        if start == -1:
            print("error: invalid range (from > to) after clamping.", file=sys.stderr)
            sys.exit(2)

    for i in range(start, end):
        print(f"{i+1:6d}  {lines[i]}")

def process_one_file(opts: Dict[str, Any]) -> bool:
    """
    Process a single file with options.
    Returns True if (grep requested and had at least one match), False otherwise.
    """
    path = opts["path"]
    encoding = opts.get("encoding", "utf-8")

    # Basic existence check (skip for stdin)
    if path != "-" and not os.path.isfile(path):
        print(f"error: no such file {path}", file=sys.stderr)
        return False

    try:
        text = read_text(path, encoding)
    except Exception as e:
        print(f"error: could not read {path}: {e}", file=sys.stderr)
        return False

    lines = split_lines(text)

    if opts.get("grep"):
        return run_grep_mode(
            lines=lines,
            pattern=opts["grep"],
            regex=bool(opts.get("regex", False)),
            ignore_case=bool(opts.get("ignore_case", False)),
            before=int(opts.get("before", 3)),
            after=int(opts.get("after", 3)),
        )
    else:
        run_range_mode(
            lines=lines,
            line_from=opts.get("line_from"),
            line_to=opts.get("line_to"),
            head=opts.get("head"),
            tail=opts.get("tail"),
        )
        return False  # range mode doesn't imply "match"

# ---------- Main ----------

def main():
    ap = argparse.ArgumentParser(
        description="Read files (or '-') with line numbers; optional range/head/tail or grep-with-context. Supports per-file config."
    )
    # NEW: multiple per-file specs
    ap.add_argument(
        "--file",
        action="append",
        help="Per-file spec: PATH[;key=val...] keys: enc, from, to, head, tail, grep, regex(0/1), i(0/1), B, A. Can be repeated."
    )

    # Back-compat: positional paths (0..N). Global flags apply to all.
    ap.add_argument("paths", nargs="*", help="Path(s) to file(s), or '-' to read from stdin")

    # Global defaults (used if not overridden per-file)
    ap.add_argument("--encoding", default="utf-8", help="Default file encoding (fallback if per-file enc not set)")

    # Simple range / head / tail (global, unless overridden per-file)
    ap.add_argument("--from", dest="line_from", type=int, help="Start line (1-based)")
    ap.add_argument("--to", dest="line_to", type=int, help="End line (1-based, inclusive)")
    ap.add_argument("--head", type=int, help="Show only the first N lines")
    ap.add_argument("--tail", type=int, help="Show only the last N lines")

    # Grep-like (global, unless overridden per-file)
    ap.add_argument("--grep", help="Search pattern (plain text by default)")
    ap.add_argument("-r", "--regex", action="store_true", help="Interpret --grep as regex")
    ap.add_argument("-i", "--ignore-case", action="store_true")
    ap.add_argument("-B", "--before", type=int, default=3, help="Context lines before a match (grep mode)")
    ap.add_argument("-A", "--after", type=int, default=3, help="Context lines after a match (grep mode)")

    args, unknown = ap.parse_known_args()
    if unknown:
        print(f"[warn] ignoring unknown args: {' '.join(unknown)}", file=sys.stderr)

    # Build list of file option dicts
    file_opts: List[Dict[str, Any]] = []

    if args.file:
        for spec in args.file:
            opts = parse_file_spec(spec)
            # Inherit global defaults where not set
            opts.setdefault("encoding", args.encoding)
            if args.grep is not None and "grep" not in opts:
                opts["grep"] = args.grep
            if "grep" in opts:
                # Grep mode defaults
                if "regex" not in opts:
                    opts["regex"] = bool(args.regex)
                if "ignore_case" not in opts:
                    opts["ignore_case"] = bool(args.ignore_case)
                if "before" not in opts:
                    opts["before"] = int(args.before)
                if "after" not in opts:
                    opts["after"] = int(args.after)
            else:
                # Range mode defaults
                if "line_from" not in opts and args.line_from is not None:
                    opts["line_from"] = args.line_from
                if "line_to" not in opts and args.line_to is not None:
                    opts["line_to"] = args.line_to
                if "head" not in opts and args.head is not None:
                    opts["head"] = args.head
                if "tail" not in opts and args.tail is not None:
                    opts["tail"] = args.tail
            file_opts.append(opts)

    # If positional paths provided (and no --file specs), apply globals to each
    if args.paths and not args.file:
        for p in args.paths:
            opts: Dict[str, Any] = {"path": p, "encoding": args.encoding}
            if args.grep:
                opts.update({
                    "grep": args.grep,
                    "regex": bool(args.regex),
                    "ignore_case": bool(args.ignore_case),
                    "before": int(args.before),
                    "after": int(args.after),
                })
            else:
                if args.line_from is not None: opts["line_from"] = args.line_from
                if args.line_to   is not None: opts["line_to"]   = args.line_to
                if args.head      is not None: opts["head"]      = args.head
                if args.tail      is not None: opts["tail"]      = args.tail
            file_opts.append(opts)

    # If still nothing, show help
    if not file_opts:
        ap.print_help(sys.stderr)
        sys.exit(2)

    # Process files
    multi = len(file_opts) > 1
    any_grep_requested = any(bool(o.get("grep")) for o in file_opts)
    any_grep_matched = False

    for idx, opts in enumerate(file_opts):
        if multi:
            if idx > 0:
                print()
            print(f"==> {opts['path']} <==")
        matched = process_one_file(opts)
        any_grep_matched = any_grep_matched or matched

    if any_grep_requested and not any_grep_matched:
        # grep-style non-zero exit when no matches in any file
        sys.exit(1)

if __name__ == "__main__":
    main()
