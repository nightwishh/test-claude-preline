#!/usr/bin/env python3
import argparse
import fnmatch
import io
import os
import re
import sys
from typing import Iterable, List, Tuple, Dict, Any

# ---------- Defaults ----------
DEFAULT_IGNORES = {
    ".git", ".hg", ".svn", ".cache", "__pycache__",
    "node_modules", "dist", "build", "out",
    ".tox", ".mypy_cache", ".pytest_cache", ".venv", "venv",
    ".next", ".nuxt", ".svelte-kit", ".turbo", ".vercel",
    "coverage", ".parcel-cache", "tmp", "temp"
}
DEFAULT_IGNORED_FILES = {
    "package-lock.json", "package.lock.json",
    "pnpm-lock.yaml", "yarn.lock"
}
DEFAULT_MAX_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB
TEXT_EXT_HINT = {
    ".txt", ".md", ".rst", ".py", ".js", ".ts", ".tsx", ".jsx", ".json", ".yml", ".yaml",
    ".toml", ".ini", ".cfg", ".env", ".html", ".htm", ".css", ".scss", ".less",
    ".xml", ".csv", ".tsv", ".sql", ".sh", ".bash", ".zsh", ".ps1", ".bat", ".cmd",
    ".c", ".h", ".hpp", ".hh", ".hxx", ".cc", ".cpp", ".cxx", ".m", ".mm", ".swift",
    ".java", ".kt", ".go", ".rs", ".php", ".rb", ".pl", ".lua", ".r", ".jl",
    ".dart", ".scala", ".clj", ".cljs", ".edn", ".hs"
}

TYPE_PRESETS = {
    # names -> list of extensions (with leading dot)
    "web": [".ts", ".tsx", ".js", ".jsx", ".css", ".scss", ".less"],
    "ts": [".ts", ".tsx"],
    "js": [".js", ".jsx"],
    "styles": [".css", ".scss", ".less"],
    "all": [],  # means no extra include filters unless user supplies --include
}

def is_probably_binary(path: str) -> bool:
    try:
        with open(path, "rb") as f:
            chunk = f.read(2048)
            if b"\x00" in chunk:
                return True
    except Exception:
        return True
    return False

def _normalize_include_globs(include_globs: List[str]) -> List[str]:
    normalized = []
    for g in include_globs or []:
        if g is None:
            continue
        g = g.strip().strip('"').strip("'")
        if not g:
            continue
        if "*" in g or "?" in g or "[" in g:
            normalized.append(g)
        else:
            if g.startswith("."):
                normalized.append(f"*{g}")
            else:
                basename = os.path.basename(g)
                if "." in basename:
                    normalized.append(f"*{g}")
                else:
                    normalized.append(f"*{g}*")
    return normalized

def _includes_from_types(types: List[str]) -> List[str]:
    out = []
    for t in types or []:
        t = t.strip().lower()
        if t in TYPE_PRESETS:
            for ext in TYPE_PRESETS[t]:
                out.append(f"*{ext}")
        else:
            # treat arbitrary token as extension or glob
            if t.startswith("."):
                out.append(f"*{t}")
            elif "*" in t or "?" in t or "[" in t:
                out.append(t)
            else:
                out.append(f"*.{t}")
    return out

def iter_files(root: str, include_globs: List[str], exclude_globs: List[str],
               include_hidden: bool, max_size: int, use_default_ignores: bool) -> Iterable[str]:
    include_globs = _normalize_include_globs(include_globs)
    for dirpath, dirnames, filenames in os.walk(root):
        # prune directories in-place
        pruned = []
        for d in list(dirnames):
            if (use_default_ignores and d in DEFAULT_IGNORES) or (not include_hidden and d.startswith(".")):
                pruned.append(d)
        for d in pruned:
            dirnames.remove(d)

        for name in filenames:
            if (not include_hidden) and name.startswith("."):
                continue
            if use_default_ignores and name in DEFAULT_IGNORED_FILES:
                continue

            path = os.path.join(dirpath, name)
            try:
                if max_size is not None and os.path.getsize(path) > max_size:
                    continue
            except OSError:
                continue

            # Apply include/exclude patterns against the full path.
            if include_globs:
                if not any(fnmatch.fnmatch(path, g) for g in include_globs):
                    continue
            if exclude_globs:
                if any(fnmatch.fnmatch(path, g) for g in exclude_globs):
                    continue

            yield path

def make_matcher(pattern: str, regex: bool, ignore_case: bool):
    flags = re.IGNORECASE if ignore_case else 0
    if regex:
        rx = re.compile(pattern, flags)
        return lambda s: list(rx.finditer(s)), True
    else:
        needle = pattern if not ignore_case else pattern.lower()
        def finder(s: str):
            hay = s if not ignore_case else s.lower()
            out = []
            start = 0
            while True:
                idx = hay.find(needle, start)
                if idx == -1:
                    break
                a, b = idx, idx + len(needle)
                class _M:
                    def __init__(self, a, b, s):
                        self._s = (a, b)
                        self._src = s
                    def span(self):
                        return self._s
                    def group(self, *_):
                        a_, b_ = self._s
                        return self._src[a_:b_]
                out.append(_M(a, b, s))
                start = b if b > start else start + 1
            return out
        return finder, False

def highlight_line(line: str, matches: List[Tuple[int,int]], enable_color: bool) -> str:
    if not enable_color or not matches:
        return line.rstrip("\n")
    parts = []
    last = 0
    for (a, b) in matches:
        parts.append(line[last:a])
        parts.append("\x1b[31m")
        parts.append(line[a:b])
        parts.append("\x1b[0m")
        last = b
    parts.append(line[last:])
    return "".join(parts).rstrip("\n")

def merge_windows(spans: List[Tuple[int,int]]) -> List[Tuple[int,int]]:
    if not spans:
        return []
    spans.sort()
    merged = [spans[0]]
    for a, b in spans[1:]:
        la, lb = merged[-1]
        if a <= lb:
            merged[-1] = (la, max(lb, b))
        else:
            merged.append((a, b))
    return merged

def search_file(path: str, finder, is_regex: bool, before: int, after: int,
                color: bool, match_filenames: bool) -> Tuple[List[str], int]:
    """Return (rendered blocks, match_line_count)."""
    out_blocks: List[str] = []
    filename_hits = False
    if match_filenames:
        basename = os.path.basename(path)
        hits = finder(basename)
        if hits:
            filename_hits = True

    ext = os.path.splitext(path)[1].lower()
    if ext not in TEXT_EXT_HINT and is_probably_binary(path):
        if filename_hits:
            out_blocks.append(f"{path}:\n    [filename match]\n")
        return out_blocks, 0

    try:
        with io.open(path, "r", encoding="utf-8", errors="replace") as f:
            lines = f.readlines()
    except Exception:
        if filename_hits:
            out_blocks.append(f"{path}:\n    [filename match]\n")
        return out_blocks, 0

    hit_lines: List[Tuple[int, List[Tuple[int,int]]]] = []
    for i, line in enumerate(lines):
        matches = finder(line)
        if matches:
            spans = [m.span() for m in matches]
            hit_lines.append((i, spans))

    if not hit_lines and not filename_hits:
        return out_blocks, 0

    windows = []
    for i, _ in hit_lines:
        start = max(0, i - before)
        end = min(len(lines), i + after + 1)
        windows.append((start, end))
    windows = merge_windows(windows)

    header_emitted = False
    if filename_hits and not hit_lines:
        out_blocks.append(f"{path}:\n    [filename match]\n")
        return out_blocks, 0

    for (start, end) in windows:
        if not header_emitted:
            out_blocks.append(f"{path}:")
            header_emitted = True
        if len(windows) > 1:
            out_blocks.append("----")
        for idx in range(start, end):
            spans = next((sp for (i, sp) in hit_lines if i == idx), [])
            ln = idx + 1
            text = highlight_line(lines[idx], spans, color)
            out_blocks.append(f"{ln:6d}  {text}")
        out_blocks.append("")
    return out_blocks, len(hit_lines)

# ---------- helpers for capped output ----------

def _truncate_blocks(blocks: List[str], max_lines: int) -> List[str]:
    if max_lines is None or max_lines <= 0:
        return blocks
    if len(blocks) <= max_lines:
        return blocks
    shown = blocks[:max_lines]
    hidden = len(blocks) - max_lines
    # Ensure nice ending
    if shown and shown[-1].strip() != "":
        shown.append("")
    shown.append(f"[… truncated {hidden} more lines …]")
    shown.append("")
    return shown

# ---------- Auto-regex retry ----------

def _pattern_looks_regexy(p: str) -> bool:
    return bool(re.search(r'(\\.|[|^$*+?{}\[\]()/])', p))

def _run_search(args, finder, is_regex) -> bool:
    use_color = (not args.no_color) and sys.stdout.isatty()
    max_size = None if args.max_size == 0 else args.max_size

    matches: List[Dict[str, Any]] = []
    for path in iter_files(args.root, args.include, args.exclude,
                           args.hidden, max_size, use_default_ignores=not args.no_default_ignores):
        blocks, hit_count = search_file(
            path, finder, is_regex,
            before=args.before, after=args.after,
            color=use_color, match_filenames=args.filename
        )
        if blocks:
            matches.append({
                "path": path,
                "blocks": blocks,
                "hits": hit_count,
                "lines": len(blocks)
            })

    if not matches:
        print("Matched files (0):")
        return False

    # Always list all filenames (summary)
    # Sort for stable output: by hits (desc) then path
    if args.list_order == "hits":
        matches_sorted = sorted(matches, key=lambda m: (-m["hits"], m["path"]))
    else:
        matches_sorted = sorted(matches, key=lambda m: m["path"])

    print(f"Matched files ({len(matches_sorted)}):")
    for m in matches_sorted:
        hit_note = f" ({m['hits']} line matches)" if m['hits'] else ""
        print(f"  {m['path']}{hit_note}")
    print("")

    # Detailed view for top N
    detailed = matches_sorted[: args.max_files]
    if detailed:
        print(f"Details (top {len(detailed)} by {args.list_order}, capped at {args.max_lines_per_file} lines/file):")
        print("")
        for m in detailed:
            capped = _truncate_blocks(m["blocks"], args.max_lines_per_file)
            print("\n".join(capped))

    # If there are more, show how many remain
    remaining = len(matches_sorted) - len(detailed)
    if remaining > 0:
        print(f"[{remaining} more matching file(s) not expanded. Use --max-files to see more.]")

    return True

class FriendlyArgumentParser(argparse.ArgumentParser):
    def error(self, message):
        if "the following arguments are required: pattern" in message:
            # Give a helpful hint when the last token looks like a dashed regex
            argv = " ".join(sys.argv[1:])
            hint = ""
            if re.search(r"\s--\S", argv) and "|" in argv:
                hint = "\nHint: your pattern starts with '-' — add '--' before it, or use '-e/--expr'."
            super().error(message + hint)
        else:
            super().error(message)

def main():
    epilog = """Examples:
  # simplest: search in src/ for common web files (default)
  search.py brand

  # regex, with dashed tokens — use -e to avoid needing '--'
  search.py -r -e "--brand-primary|--brand-secondary|brand"

  # or end options and pass positional pattern that starts with '-'
  search.py -r -- "--brand-primary|--brand-secondary|brand"

  # restrict by preset types instead of repeating --include
  search.py -t ts -e "MyComponent|useFoo"

  # custom includes and 5 lines of context total
  search.py -C 5 --include '*.md' --include '*.yml' foo

  # control expansion
  search.py -r --max-files 5 --max-lines-per-file 80 --list-order path "brand"
"""
    parser = FriendlyArgumentParser(
        description="Recursive text search with ±context output. Always lists all matching files; expands details for top-N files.",
        epilog=epilog,
        formatter_class=argparse.RawDescriptionHelpFormatter
    )

    # Pattern as positional OR via -e/--expr
    parser.add_argument(
        "pattern",
        nargs="*",
        help="Text to search for (string or regex). You can provide multiple words without quoting; they'll be joined with spaces.")
    parser.add_argument("-e", "--expr", dest="pattern_opt",
        help="Pattern to search for (use this if your pattern starts with '-' or is easier to quote).")

    parser.add_argument("-r", "--regex", action="store_true",
        help="Interpret pattern as a regular expression.")
    parser.add_argument("-i", "--ignore-case", action="store_true",
        help="Case-insensitive search.")

    # Context: either -B/-A or -C for both
    parser.add_argument("-B", "--before", type=int, default=20,
        help="Lines of context before a match (default: 20).")
    parser.add_argument("-A", "--after", type=int, default=20,
        help="Lines of context after a match (default: 20).")
    parser.add_argument("-C", "--context", type=int,
        help="Set both --before and --after to this value.")

    # Compatibility/sugar
    parser.add_argument("-n", action="store_true",
        help="Show line numbers (always enabled, accepted for compatibility).")
    parser.add_argument("-H", "--with-filename", dest="filename", action="store_true",
        help="Also match the pattern against filenames (alias: ripgrep-like -H).")

    # File filtering
    parser.add_argument("--include", action="append", default=[],
        help="Only include files matching this glob or extension (repeatable). Examples: --include '*.tsx' or --include .tsx")
    parser.add_argument("--exclude", action="append", default=[],
        help="Exclude files matching this glob (repeatable).")
    parser.add_argument("-t", "--types", action="append",
        help=f"Type presets: {', '.join(TYPE_PRESETS.keys())}. You can repeat or comma-separate.")

    parser.add_argument("--hidden", action="store_true",
        help="Include hidden files and directories.")
    parser.add_argument("--no-color", action="store_true",
        help="Disable ANSI color highlighting.")
    parser.add_argument("--max-size", type=int, default=DEFAULT_MAX_SIZE_BYTES,
        help=f"Skip files larger than this many bytes (default: {DEFAULT_MAX_SIZE_BYTES}). Use 0 to disable.")
    parser.add_argument("--root", default="src",
        help="Directory to start searching from (default: src).")
    parser.add_argument("--strict-no-match", action="store_true",
        help="Exit with code 1 if no matches are found (default: exit 0).")
    parser.add_argument("--no-auto-regex", action="store_true",
        help="Disable automatic retry as regex when literal search finds nothing.")
    parser.add_argument("--no-default-ignores", action="store_true",
        help="Do not skip default ignored directories/files (node_modules, dist, lockfiles, etc.).")

    # New controls for capped output
    parser.add_argument("--max-files", type=int, default=3,
        help="Maximum number of files to expand with detailed code (default: 3).")
    parser.add_argument("--max-lines-per-file", type=int, default=60,
        help="Maximum lines to show per expanded file (default: 60).")
    parser.add_argument("--list-order", choices=["hits", "path"], default="hits",
        help="Order for listing/choosing top files: 'hits' (desc) or 'path' (asc). Default: hits.")

    args, unknown = parser.parse_known_args()

    pattern_tokens: List[str] = list(args.pattern)
    extra_pattern_tokens = [token for token in unknown if not token.startswith("-")]
    unknown_options = [token for token in unknown if token.startswith("-")]

    if extra_pattern_tokens:
        pattern_tokens.extend(extra_pattern_tokens)

    pattern = args.pattern_opt if args.pattern_opt is not None else " ".join(pattern_tokens).strip()

    if unknown_options:
        print(f"[warn] ignoring unknown args: {' '.join(unknown_options)}", file=sys.stderr)

    # Merge -C into -A/-B
    if args.context is not None:
        args.before = args.context
        args.after = args.context

    # Resolve pattern from positional or -e/--expr
    if not pattern:
        parser.error("the following arguments are required: pattern")

    # Expand includes and type presets (always additive)
    includes: List[str] = []
    if args.include:
        includes.extend(args.include)

    types_raw: List[str] = []
    if args.types:
        for t in args.types:
            types_raw.extend([x.strip() for x in t.split(",") if x.strip()])

    if not includes and not types_raw:
        types_raw = ["web"]

    if types_raw:
        includes.extend(_includes_from_types(types_raw))

    args.include = includes

    args.pattern = pattern

    # First attempt: literal unless -r given
    regex_flag = args.regex
    finder, is_regex = make_matcher(pattern, regex_flag, args.ignore_case)
    any_output = _run_search(args, finder, is_regex)

    # Fallback to regex if pattern looks regex-y
    if (not any_output) and (not args.regex) and (not args.no_auto_regex) and _pattern_looks_regexy(pattern):
        sys.stderr.write("[info] no literal matches; retrying as regex...\n")
        finder2, _ = make_matcher(pattern, True, args.ignore_case)
        any_output = _run_search(args, finder2, True)

    if not any_output and args.strict_no_match:
        sys.exit(1)

if __name__ == "__main__":
    main()
