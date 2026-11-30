"""Four muted real-renderer/audio probes, separate receipts, bounded owner."""
from pathlib import Path
import subprocess,sys,json,shutil,threading,time
root=Path(__file__).resolve().parent.parent;out=root/'tools/_perf';phase='starting';done=False
def beat():
 while not done:
  (out/'SWEEP_STATUS.txt').write_text(time.strftime('%H:%M:%S')+' '+phase+'\n');time.sleep(5)
threading.Thread(target=beat,daemon=True).start()
rows=[]
try:
 for name,args in [('normal',[]),('missing',['--fallback']),('corrupt-brag',['--corrupt-brag']),('all-codecs-fail',['--cascade-png'])]:
  phase=name;print('BRAG-PROBE '+name,flush=True)
  with (out/f'brag-probe-{name}-2_20.log').open('w',encoding='utf-8')as log:
   subprocess.run(['cmd','/c','npx','--no-install','electron','tools/deepening_probe.cjs',*args],cwd=root,stdout=log,stderr=subprocess.STDOUT,check=True,timeout=95)
  source=out/('deepening_fallback.json'if name=='missing'else'deepening.json');r=json.loads(source.read_text());assert r['ok'] and not r['data']['failed'],r
  shutil.copy2(source,out/f'brag-probe-{name}-2_20.json')
  rows.append(dict(mode=name,ok=True,art=r['data']['art'],voices=r['data']['voices'],playback=r['data']['playback']))
 (root/'docs/BRAG_RUNTIME_2_20.json').write_text(json.dumps(rows,indent=2)+'\n');phase='BRAG-PROBES-OK';print(phase,flush=True)
finally:
 done=True;(out/'SWEEP_STATUS.txt').write_text(phase+'\n')
