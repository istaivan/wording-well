// Launch the actual portable EXE, silently, with isolated saves and a deadline.
const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const root = path.resolve(__dirname, '..');
const version = /VERSION\s*=\s*'([^']+)'/.exec(fs.readFileSync(path.join(root,'live/version.js'),'utf8'))[1];
const normalized = (version + '.0').split('.').map(Number).join('.');
const exe = path.join(root,'dist-desktop',`wording-well-v${normalized}-win64.exe`);
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'ww-cold-smoke-'));
async function launch(index){
  const report=path.join(root,'tools/_perf',`desktop-${version}-${index}.json`);
  if(fs.existsSync(report))fs.unlinkSync(report);
  return new Promise((resolve,reject)=>{
    const child=spawn(exe,['--ww-smoke'],{cwd:root,windowsHide:true,stdio:'ignore',env:{...process.env,WW_SMOKE_REPORT:report,WW_SMOKE_PROFILE:profile}});
    const timer=setTimeout(()=>{
      spawn('taskkill',['/PID',String(child.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});
      reject(Error('portable runtime deadline'));
    },45000);
    child.once('error',e=>{clearTimeout(timer);reject(e);});
    child.once('exit',code=>{
      clearTimeout(timer);
      try{
        const data=JSON.parse(fs.readFileSync(report,'utf8'));
        if(code!==0||data.version!==version||!Array.isArray(data.failed)||data.failed.length)throw Error(JSON.stringify({code,data}));
        resolve(data);
      }catch(e){reject(e);}
    });
  });
}
(async()=>{
  const first=await launch(1),second=await launch(2);
  if(BigInt(second.opening.ordinal)<=BigInt(first.opening.ordinal))throw Error('cold launch reused run counter');
  // Remove only the journals in this freshly created test profile, including backups.
  const {OPENING_KEY,GUARD_KEY}=await import('../live/openings.js');
  for(const key of [OPENING_KEY,GUARD_KEY])for(const suffix of ['', '.bak']){
    const file=path.join(profile,'saves',key+suffix);
    if(fs.existsSync(file))fs.unlinkSync(file);
  }
  const third=await launch(3),coldStarts=[first.opening,second.opening,third.opening];
  if(third.opening.ordinal!=='0')throw Error('cleared desktop history retained its counter');
  for(const key of ['floor','board','topics'])if(new Set(coldStarts.map(r=>JSON.stringify(r[key]))).size!==coldStarts.length)throw Error('cold/reset launch repeated '+key);
  const data={...third,coldStarts,clearedHistories:1};
  fs.writeFileSync(path.join(root,'tools/_perf',`desktop-${version}.json`),JSON.stringify(data,null,2));
  console.log('DESKTOP-OK',JSON.stringify({version,failed:data.failed,coldStarts:data.coldStarts.length,clearedHistories:1,ordinals:data.coldStarts.map(r=>r.ordinal),changedTopics:first.opening.topics.filter((v,i)=>v!==second.opening.topics[i]).length,wasm:data.wasm}));
})().catch(e=>{console.error('DESKTOP-FAIL',String(e));process.exitCode=1;});
