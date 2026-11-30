#!/usr/bin/env python3
"""Per-language line count for ROADMAP.md and live/linecount.js."""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP = {".git", "__pycache__", "node_modules", "polyitch", "vendor", "lexicon_src", "lexicon", "obj", "bin", "target"}
HAND = [
    ("JavaScript", "the well, the stair, the deck, and every twin", [("live", (".js",), True), ("desktop", (".js", ".cjs"), True)]),
    ("C", "score, letter value, word weight, high-row bonus, rime peel", [("c", (".c", ".h"), False)]),
    ("WAT", "which floor cell a stone lands on", [("kernels", (".wat",), False)]),
    ("Zig", "the letter bag", [("zig", (".zig",), False)]),
    ("Python", "lexicon, music, packaging, line count", [("tools", (".py",), False)]),
    ("PowerShell", "the wasm build", [("tools", (".ps1",), False)]),
    ("HTML", "the page", [("live", (".html",), True)]),
    ("CSS", "layout", [("live", (".css",), True)]),
    ("Rust", "short-word admission", [("rust", (".rs",), False)]),
    ("C++", "maximal word spans", [("cpp", (".cpp",), False)]),
    ("Go", "topic rotation", [("go", (".go",), False)]),
    ("D", "mission requirements", [("d", (".d",), False)]),
    ("Odin", "parcel countdown", [("odin", (".odin",), False)]),
    ("AssemblyScript", "award staggering", [("assembly", (".ts",), False)]),
    ("Grain", "mission reward algebra", [("grain", (".gr",), False)]),
    ("C#", "build-time topic hints", [("csharp", (".cs",), False)]),
    ("Malbolge", "generated inscription and reused VM", [("malbolge", (".mb", ".c"), False)]),
    ("GLSL", "quiet halo", [("live/shaders", (".vert", ".frag"), False)]),
]
OTHER = [
    ("Test harness", "smoke", [("tools", (".mjs",), False)]),
    ("Documentation", "roadmap, agents, docs", [("docs", (".md",), False), (".", (".md",), True)]),
]


def version():
    with open(os.path.join(ROOT, "live", "version.js"), encoding="utf-8") as f:
        return re.search(r"VERSION\s*=\s*'([^']+)'", f.read()).group(1)


def count(dirs, seen):
    lines = files = 0
    for d, exts, top in dirs:
        base = os.path.join(ROOT, d) if d != "." else ROOT
        if not os.path.isdir(base):
            continue
        for dirpath, dirnames, filenames in os.walk(base):
            dirnames[:] = [x for x in dirnames if x not in SKIP]
            if top and os.path.abspath(dirpath) != os.path.abspath(base):
                continue
            for fn in filenames:
                if not fn.lower().endswith(exts) or fn == "linecount.js":
                    continue
                ap = os.path.abspath(os.path.join(dirpath, fn))
                if ap in seen:
                    continue
                seen.add(ap)
                with open(ap, encoding="utf-8", errors="replace") as f:
                    lines += sum(1 for _ in f)
                files += 1
    return lines, files


def block(ver):
    seen = set()
    rows = []
    total_l = total_f = 0
    for label, what, dirs in HAND + OTHER:
        lines, files = count(dirs, seen)
        rows.append((label, lines, files, what))
        total_l += lines
        total_f += files
    out = ["<!-- LINECOUNT:START -->", f"Wording Well v{ver}", "", "| | lines | files | |", "|---|---:|---:|---|"]
    for label, lines, files, what in rows:
        out.append(f"| {label} | {lines} | {files} | {what} |")
    out.append(f"| **Total** | **{total_l}** | **{total_f}** | |")
    out.append("<!-- LINECOUNT:END -->")
    return "\n".join(out) + "\n", rows


def main():
    ver = version()
    text, _rows = block(ver)
    road = os.path.join(ROOT, "ROADMAP.md")
    src = open(road, encoding="utf-8").read()
    new = re.sub(r"<!-- LINECOUNT:START -->.*?<!-- LINECOUNT:END -->\n?", text, src, count=1, flags=re.S)
    open(road, "w", encoding="utf-8", newline="\n").write(new)
    body = text.replace("<!-- LINECOUNT:START -->\n", "").replace("<!-- LINECOUNT:END -->\n", "").strip()
    js = "export const LINECOUNT = " + json_string(body) + ";\n"
    open(os.path.join(ROOT, "live", "linecount.js"), "w", encoding="utf-8", newline="\n").write(js)
    print(text)


def json_string(s):
    return '"' + s.replace("\\", "\\\\").replace('"', '\\"').replace("\n", "\\n") + '"'


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    main()
