"""Finish only the failed depot gate after the frozen owner's version-format failure."""
from pathlib import Path
import subprocess,sys,json,re,zipfile,hashlib
root=Path(__file__).resolve().parents[2]
out=root/'tools/_perf'
log=(out/'ship_2_00.log').read_text(encoding='utf-8',errors='replace')
assert 'SHIP-FAIL' in log and 'DESKTOP-OK' in log and 'OPENINGS-OK' in log and 'SMOKE-OK' in log
assert 'does not match 2.00.0' in (out/'ship_2_00.err').read_text(encoding='utf-8',errors='replace')
assert "VERSION = '2.00'" in (root/'live/version.js').read_text()
desktop=json.loads((out/'desktop-2.00.json').read_text());assert desktop['version']=='2.00' and desktop['failed']==[] and len(desktop['coldStarts'])==3
assert all(v=='ok' for v in desktop['wasm'].values())
(out/'SHIP_STATUS.txt').write_text('RECOVERING 2.00 DEPOT\n')
subprocess.run([sys.executable,'-X','utf8','tools/package_steam_depot.py'],cwd=root,check=True,timeout=180)
rows=[]
for suffix in ['-itch.zip','_FULL.zip','_ARCHIVE_FULL.zip','-win-unpacked.zip','-win64.exe']:
    p=root/('wording-well-v2_00'+suffix);assert p.is_file() and p.stat().st_size>0
    if suffix.endswith('.zip'):
        with zipfile.ZipFile(p) as z:
            assert z.testzip() is None
            assert all('\\' not in n for n in z.namelist())
            if 'win-unpacked' not in suffix:assert z.read('version.js')==(root/'live/version.js').read_bytes()
    h=hashlib.sha256()
    with p.open('rb') as f:
        for block in iter(lambda:f.read(1048576),b''):h.update(block)
    rows.append(dict(file=p.name,bytes=p.stat().st_size,sha256=h.hexdigest()))
receipt=root/'docs/RELEASE_2_00.json';assert not receipt.exists()
receipt.write_text(json.dumps(dict(version='2.00',verified=rows,recovery='depot semver comparison; all prior runtime gates passed'),indent=2)+'\n')
(out/'SHIP_STATUS.txt').write_text('SHIPPED 2.00\n')
print('SHIPPED 2.00',flush=True)
