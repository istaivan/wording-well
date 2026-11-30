"""Detached, fail-closed release owner. Sequential gates and durable heartbeat."""
from pathlib import Path
import subprocess, json, time, threading, hashlib, zipfile, re, sys, os
ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'tools/_perf'; OUT.mkdir(exist_ok=True)
status=OUT/'SHIP_STATUS.txt'
phase='starting'; done=False
def beat():
    while not done:
        status.write_text(time.strftime('%Y-%m-%d %H:%M:%S')+' '+phase+'\n',encoding='utf-8')
        time.sleep(10)
threading.Thread(target=beat,daemon=True).start()
def run(label,args,timeout=600,env=None):
    global phase
    phase=label;print(label,flush=True)
    subprocess.run(args,cwd=ROOT,check=True,timeout=timeout,env=env)
try:
    version=re.search(r"VERSION\s*=\s*'([^']+)'",(ROOT/'live/version.js').read_text()).group(1)
    stem='wording-well-v'+version.replace('.','_')
    run('SMOKE',['node','tools/smoke.mjs'])
    # 2.40: the page's C kernel built natively by MSVC (UBT's compiler) answers like its JS twin.
    run('NATIVE PARITY',['node','tools/native_parity.mjs'],timeout=300)
    run('CONTENT ZIPS',[sys.executable,'tools/package_zips.py'])
    # The extracted upload, not the source tree, must actually play.
    stage=ROOT/'tools/_stage'/('itch-'+version.replace('.','_'))
    stage.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(ROOT/(stem+'-itch.zip')) as z:
        assert all(not n.startswith('/') and '..' not in n.split('/') and '\\' not in n for n in z.namelist())
        z.extractall(stage)
    run('ITCH RUNTIME',['cmd','/c','npx','--no-install','electron','tools/deepening_probe.cjs'],timeout=100,
        env={**os.environ,'WW_WEB_ROOT':str(stage)})
    run('ITCH OPENINGS',['node','tools/openings_check.cjs'],timeout=185,
        env={**os.environ,'WW_WEB_ROOT':str(stage)})
    run('ITCH HIDDEN READINGS',['cmd','/c','npx','--no-install','electron','tools/chance_probe.cjs'],timeout=75,
        env={**os.environ,'WW_WEB_ROOT':str(stage)})
    run('ITCH WORD WAGERS',['cmd','/c','npx','--no-install','electron','tools/wager_probe.cjs'],timeout=80,
        env={**os.environ,'WW_WEB_ROOT':str(stage)})
    # 2.41: phones and tablets, both orientations, real touch events, on the extracted upload.
    run('ITCH MOBILE',['cmd','/c','npx','--no-install','electron','tools/mobile_probe.cjs'],timeout=900,
        env={**os.environ,'WW_WEB_ROOT':str(stage)})
    run('WINDOWS BUILD',['cmd','/c','npm','run','dist'])
    run('PORTABLE RUNTIME',['node','tools/desktop_check.cjs'],timeout=150)
    run('DEPOT ZIP',[sys.executable,'tools/package_steam_depot.py'])
    phase='VERIFY'; rows=[]
    for suffix in ['-itch.zip','_FULL.zip','_ARCHIVE_FULL.zip','-win-unpacked.zip','-win64.exe']:
        p=ROOT/(stem+suffix); assert p.is_file() and p.stat().st_size>0,p
        if suffix.endswith('.zip'):
            with zipfile.ZipFile(p) as z:
                assert z.testzip() is None,p
                assert all('\\' not in n for n in z.namelist()),p
                if 'win-unpacked' not in suffix:
                    assert z.read('version.js')==(ROOT/'live/version.js').read_bytes(),p
                    assert 'index.html' in z.namelist()
        h=hashlib.sha256()
        with p.open('rb') as f:
            for block in iter(lambda:f.read(1024*1024),b''):h.update(block)
        rows.append(dict(file=p.name,bytes=p.stat().st_size,sha256=h.hexdigest()))
    (ROOT/('docs/RELEASE_'+version.replace('.','_')+'.json')).write_text(json.dumps(dict(version=version,verified=rows),indent=2)+'\n')
    done=True;phase='SHIPPED '+version;status.write_text(phase+'\n');print(phase,flush=True)
except BaseException as e:
    done=True;status.write_text('SHIP-FAIL '+repr(e)+'\n');print('SHIP-FAIL',repr(e),flush=True);raise
