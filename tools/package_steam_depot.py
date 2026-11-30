#!/usr/bin/env python3
"""The fourth zip: wording-well-vX_YY-win-unpacked.zip

Run AFTER `npm run dist` finishes, alone. Zips dist-desktop/win-unpacked/
with archive root folder win-unpacked/. Copies the portable exe to
wording-well-vX_YY-win64.exe. Verifies the exe, resources/app.asar, and that
the asar package.json version is this game's VERSION.

KEEP-FOREVER: exit 2 if this version's depot zip or root exe already exists.
"""
import json
import os
import re
import shutil
import struct
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SLUG = "wording-well"
UNPACKED = os.path.join(ROOT, "dist-desktop", "win-unpacked")


def version():
    txt = open(os.path.join(ROOT, "live", "version.js"), encoding="utf-8").read()
    m = re.search(r"VERSION\s*=\s*'(\d+)\.(\d+)'", txt)
    if not m:
        sys.exit("FATAL: no VERSION in live/version.js")
    return m.group(1), m.group(2)


def asar_package_version(asar_path):
    with open(asar_path, "rb") as f:
        f.read(4)
        header_size = struct.unpack("<I", f.read(4))[0]
        f.read(4)
        json_len = struct.unpack("<I", f.read(4))[0]
        header = json.loads(f.read(json_len).decode("utf-8"))
        base = 8 + header_size
        ent = header.get("files", {}).get("package.json")
        if not ent or "offset" not in ent:
            return None
        f.seek(base + int(ent["offset"]))
        return json.loads(f.read(int(ent["size"])).decode("utf-8")).get("version")


def main():
    maj, mnr = version()
    vus = f"{maj}_{mnr}"
    want = f"{maj}.{mnr}.0"
    normalized = '.'.join(str(int(part)) for part in want.split('.'))
    if not os.path.isdir(UNPACKED):
        sys.exit(f"FATAL: {UNPACKED} missing — run npm run dist first")
    exes = [f for f in os.listdir(UNPACKED) if f.lower().endswith(".exe") and "elevate" not in f.lower()]
    asar = os.path.join(UNPACKED, "resources", "app.asar")
    if not exes:
        sys.exit("FATAL: no game exe in win-unpacked")
    if not os.path.isfile(asar):
        sys.exit("FATAL: resources/app.asar missing")
    av = asar_package_version(asar)
    print(f"VERSION {maj}.{mnr} · asar package.json {av} · exe {exes[0]}")
    if av not in (want, normalized):
        sys.exit(f"FATAL: asar version {av} does not match {want}")

    # electron-builder normalizes 1.07.0 to 1.7.0 in artifact names.
    candidates = {f'{SLUG}-v{v}-win64.exe' for v in (want, normalized)}
    exact = [f for f in os.listdir(os.path.join(ROOT, 'dist-desktop')) if f in candidates]
    if len(exact) != 1:
        sys.exit(f'FATAL: expected one matching portable executable, got {exact}')
    src = os.path.join(ROOT, 'dist-desktop', exact[0])
    if os.path.getsize(src) <= 0:
        sys.exit('FATAL: empty portable executable')
    dst = os.path.join(ROOT, f'{SLUG}-v{vus}-win64.exe')
    if os.path.exists(dst):
        print('KEEP-FOREVER', dst)
        return 2

    out = os.path.join(ROOT, f"{SLUG}-v{vus}-win-unpacked.zip")
    if os.path.exists(out):
        print("KEEP-FOREVER", out)
        return 2
    n = 0
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for d, _, fs in os.walk(UNPACKED):
            for fn in fs:
                p = os.path.join(d, fn)
                rel = os.path.relpath(p, UNPACKED).replace("\\", "/")
                z.write(p, "win-unpacked/" + rel)
                n += 1
    with zipfile.ZipFile(out) as z:
        names = z.namelist()
        if any("\\" in x for x in names):
            sys.exit("FATAL: backslash in depot zip")
        if not any(x.startswith("win-unpacked/") and x.endswith(".exe") for x in names):
            sys.exit("FATAL: exe missing in zip")
        if "win-unpacked/resources/app.asar" not in names:
            sys.exit("FATAL: app.asar missing in zip")
        bad = z.testzip()
        if bad is not None:
            sys.exit(f"FATAL: corrupt member {bad}")
    print(f"DEPOT {n} files -> {out} ({os.path.getsize(out) // 1048576} MB)")

    shutil.copy2(src, dst)
    print(f"PORTABLE -> {dst} ({os.path.getsize(dst) // 1048576} MB)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
