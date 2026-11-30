#!/usr/bin/env python3
"""itch, FULL, and ARCHIVE_FULL. Index.html at the archive root. Forward slashes.

  wording-well-vX_YY-itch.zip          playable live/ tree. Kind=HTML. Upload this.
  wording-well-vX_YY_FULL.zip          playable + authored source. Kind=HTML, under 1000 files.
  wording-well-vX_YY_ARCHIVE_FULL.zip  that, plus the lexicon sources. Uncapped.
  (the 4th zip, *-win-unpacked.zip, is tools/package_steam_depot.py after npm run dist)

KEEP-FOREVER: exit 2 if this version's zip already exists.
GATE: refuses to package while the ROADMAP line-count block is stale.
"""
import os
import re
import sys
import zipfile
import shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIVE = os.path.join(ROOT, "live")
# ue5/ build outputs (2.40): UBT intermediates are hundreds of MB and rebuildable.
SKIP = {".git", "__pycache__", "node_modules", ".vs", "dist-desktop", "_stage", "_perf", "obj", "bin", "target", "Intermediate", "Saved", "DerivedDataCache"}
FULL_SKIP = SKIP | {"lexicon_src", "zig-cache", ".zig-cache", "zig-out", "Binaries"}
SOURCE = ["tools", "c", "kernels", "zig", "desktop", "docs", "_playbooks", "rust", "cpp", "go", "d", "odin", "assembly", "grain", "malbolge", "csharp", "ue5"]
SOURCE_FILES = [
    "ROADMAP.md", "README.md", "AGENTS.md", "package.json", "package-lock.json",
    "polyitch.toml", "Wording Well Initial Spec.txt",
]
FULL_SKIP_EXTS = (".wasm", ".pdb", ".ilk", ".exp", ".obj", ".o")


def version():
    text = open(os.path.join(LIVE, "version.js"), encoding="utf-8").read()
    return re.search(r"VERSION\s*=\s*'([^']+)'", text).group(1)


def gate():
    road = open(os.path.join(ROOT, "ROADMAP.md"), encoding="utf-8").read()
    head = road.split("<!-- LINECOUNT:END -->", 1)[0]
    ver = version()
    if f"Wording Well v{ver}" not in head:
        sys.exit("ROADMAP line-count block is stale — run python tools/linecount.py")


def walk(base, skip_dirs, skip_exts=()):
    out = []
    for dp, dn, fns in os.walk(base):
        dn[:] = [d for d in dn if d not in skip_dirs]
        for fn in fns:
            if fn in {".DS_Store", "Thumbs.db"}:
                continue
            if skip_exts and fn.lower().endswith(skip_exts):
                continue
            ap = os.path.join(dp, fn)
            out.append((ap, os.path.relpath(ap, base).replace("\\", "/")))
    return out


def source_items(skip_dirs, skip_exts):
    items = []
    for d in SOURCE:
        base = os.path.join(ROOT, d)
        if not os.path.isdir(base):
            continue
        for ap, rel in walk(base, skip_dirs, skip_exts):
            items.append((ap, f"{d}/{rel}"))
    for fn in SOURCE_FILES:
        ap = os.path.join(ROOT, fn)
        if os.path.isfile(ap):
            items.append((ap, fn))
    return items


def write_zip(path, items):
    if os.path.exists(path):
        print("KEEP-FOREVER", path)
        return 2
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for ap, arc in items:
            if "\\" in arc or arc.startswith("/") or ".." in arc.split("/"):
                raise SystemExit("bad archive name " + arc)
            zi = zipfile.ZipInfo(arc)
            zi.compress_type = zipfile.ZIP_DEFLATED
            zi.external_attr = 0o644 << 16
            zi.file_size = os.path.getsize(ap)
            with open(ap, "rb") as source, zf.open(zi, "w") as target:
                shutil.copyfileobj(source, target, 1024 * 1024)
    with zipfile.ZipFile(path) as zf:
        bad = [n for n in zf.namelist() if "\\" in n]
    if bad:
        raise SystemExit("backslash in " + bad[0])
    print(os.path.basename(path), len(items))
    return 0


def main():
    gate()
    ver = version().replace(".", "_")
    stem = f"wording-well-v{ver}"
    live_items = walk(LIVE, SKIP)
    names = [arc for _, arc in live_items]
    if "index.html" not in names:
        sys.exit("itch zip has no index.html at the archive root")
    if any(n.endswith("words.txt") for n in names):
        sys.exit("itch zip still contains words.txt")
    if not any(n.endswith("assets/lexicon/words.js") for n in names):
        sys.exit("itch zip is missing words.js")
    code = 0
    code |= write_zip(os.path.join(ROOT, stem + "-itch.zip"), live_items)
    full = list(live_items) + source_items(FULL_SKIP, FULL_SKIP_EXTS)
    if len(full) > 1000:
        print("FULL would exceed 1000 files:", len(full))
        return 1
    code |= write_zip(os.path.join(ROOT, stem + "_FULL.zip"), full)
    archive = list(live_items) + source_items(SKIP, ())
    code |= write_zip(os.path.join(ROOT, stem + "_ARCHIVE_FULL.zip"), archive)
    return code


if __name__ == "__main__":
    sys.exit(main())
