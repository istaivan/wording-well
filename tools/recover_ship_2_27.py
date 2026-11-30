"""Finish the known fixture-only failed gate, then ship source-corrected 2.28.
Sources change only at the verified boundary between versions. All failures stop.
"""
from pathlib import Path
import subprocess,sys,json,hashlib,zipfile,re,os,threading,time
root=Path(__file__).resolve().parent.parent;out=root/'tools/_perf';phase='RECOVER 2.27';done=False
def beat():
 while not done:
  (out/'CHAIN_STATUS.txt').write_text(time.strftime('%H:%M:%S')+' '+phase+'\n');time.sleep(10)
threading.Thread(target=beat,daemon=True).start()
def run(label,args,timeout=150,env=None):
 global phase
 phase=label;print(label,flush=True);subprocess.run(args,cwd=root,check=True,timeout=timeout,env=env)
try:
 log=(out/'ship_2_27.log').read_text(encoding='utf-8',errors='replace');assert 'SMOKE-OK' in log and 'held squares missing on the glass' in log and 'SHIP-FAIL' in log
 assert "VERSION = '2.27'" in (root/'live/version.js').read_text()
 env={**os.environ,'WW_WEB_ROOT':str(root/'tools/_stage/itch-2_27')}
 run('RECOVER 2.27 ITCH',['cmd','/c','npx','--no-install','electron','tools/deepening_probe.cjs'],env=env)
 run('RECOVER 2.27 OPENINGS',['node','tools/openings_check.cjs'],timeout=185,env=env)
 run('RECOVER 2.27 HIDDEN',['cmd','/c','npx','--no-install','electron','tools/chance_probe.cjs'],env=env)
 run('RECOVER 2.27 WAGERS',['cmd','/c','npx','--no-install','electron','tools/wager_probe.cjs'],env=env)
 run('RECOVER 2.27 WINDOWS',['cmd','/c','npm','run','dist'],timeout=600)
 run('RECOVER 2.27 PORTABLE',['node','tools/desktop_check.cjs'],timeout=150)
 run('RECOVER 2.27 DEPOT',[sys.executable,'-X','utf8','tools/package_steam_depot.py'],timeout=180)
 rows=[]
 for suffix in ['-itch.zip','_FULL.zip','_ARCHIVE_FULL.zip','-win-unpacked.zip','-win64.exe']:
  p=root/('wording-well-v2_27'+suffix);assert p.is_file()and p.stat().st_size>0
  if suffix.endswith('.zip'):
   with zipfile.ZipFile(p)as z:
    assert z.testzip()is None and all('\\'not in n for n in z.namelist())
    if 'win-unpacked'not in suffix:assert z.read('version.js')==(root/'live/version.js').read_bytes()
  rows.append(dict(file=p.name,bytes=p.stat().st_size,sha256=hashlib.sha256(p.read_bytes()).hexdigest()))
 receipt=root/'docs/RELEASE_2_27.json';assert not receipt.exists();receipt.write_text(json.dumps(dict(version='2.27',verified=rows,recovery='explicit bounded-growth renderer fixture; all extracted-runtime gates rerun'),indent=2)+'\n')
 print('SHIPPED 2.27',flush=True)
 phase='STAGE 2.28'
 for rel,a,b in [('live/version.js',"VERSION = '2.27'","VERSION = '2.28'"),('live/selfcheck.js','eq("version", VERSION, "2.27")','eq("version", VERSION, "2.28")')]:
  p=root/rel;s=p.read_text(encoding='utf-8');assert s.count(a)==1;p.write_text(s.replace(a,b),encoding='utf-8')
 for rel in ['package.json','package-lock.json']:
  p=root/rel;j=json.loads(p.read_text());j['version']='2.28.0'
  if j.get('packages',{}).get('') is not None:j['packages']['']['version']='2.28.0'
  p.write_text(json.dumps(j,indent=2)+'\n')
 note='''# Wording Well 2.28 — source-corrected wager probe

2.28 = 2.27 + (0.01 x 1): the legacy renderer fixture explicitly uses bounded growth and measures it after one drop, while the player-facing Ask/Collect/Stake behavior is checked by the separate real wager probe. The old fixture had asserted a nine-drop automatic hold; that contradicts the ROT fix and failed the first 2.27 ship. All extracted runtime gates were rerun before completing the preserved 2.27 artifacts. This successor includes the corrected harness in its FULL source archive. Gameplay, the 36 foundational twos, four-second choice, concurrent tracker, three-drop stakes, rewards and balance blend are unchanged from [2.27](BALANCE_2_27.md). The standard owner again verifies all five deliverables before RELEASE_2_28.json appears.
'''
 (root/'docs/DEEPENING_2_28.md').write_text(note,encoding='utf-8')
 p=root/'ROADMAP.md';s=p.read_text(encoding='utf-8');a='## Sittings\n';assert a in s;s=s.replace(a,a+'\n### 2026-10-06 — bounded fixture matches the ROT fix (v2.28)\n\n2.28 = 2.27 + (0.01 x 1): package the corrected bounded-growth renderer fixture. Its old nine-drop indefinite-hold assertion was incompatible with the new player-owned stakes; the fixture now selects its compatibility mode explicitly and measures after one drop. All 2.27 runtime gates were rerun and its five artifacts verified before this successor. Gameplay remains the researched 2.27 blend. [Source correction](docs/DEEPENING_2_28.md).\n',1);p.write_text(s,encoding='utf-8')
 run('2.28 COUNTS',[sys.executable,'-X','utf8','tools/linecount.py'])
 toolenv={**os.environ,'PYTHONPATH':'D:/DPS Polyasset UE5 Tool'}
 run('2.28 INVENTORY',[sys.executable,'-X','utf8','-m','polyasset','inventory','--path',str(root),'--write'],env=toolenv)
 run('2.28 BUDGET',[sys.executable,'-X','utf8','-m','polyasset','budget','--path',str(root),'--write'],env=toolenv)
 run('SHIP 2.28',[sys.executable,'-X','utf8','tools/ship.py'],timeout=1000)
 phase='CHAIN-SHIPPED 2.28';print(phase,flush=True)
except BaseException as e:
 phase='CHAIN-FAIL '+repr(e);print(phase,flush=True);raise
finally:
 done=True;(out/'CHAIN_STATUS.txt').write_text(phase+'\n')
