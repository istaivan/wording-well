// Keep one HTTP origin alive across two distinct Electron processes.
const fs=require('fs'),path=require('path'),os=require('os'),http=require('http'),{spawn}=require('child_process');
const root=path.resolve(__dirname,'..'),out=path.join(root,'tools/_perf');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'ww-opening-probe-'));
const base=process.env.WW_WEB_ROOT||path.join(root,'live');
const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.png':'image/png','.wav':'audio/wav'};
const server=http.createServer((req,res)=>{
  const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\//,'')||'index.html',file=path.resolve(base,name);
  if(!file.startsWith(path.resolve(base)+path.sep)){res.writeHead(404);res.end();return;}
  fs.readFile(file,(err,body)=>{res.writeHead(err?404:200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(err?'':body);});
});
async function launch(phase,clear=false){
  const report=path.join(out,`openings-${phase}.json`);
  if(fs.existsSync(report))fs.unlinkSync(report);
  return new Promise((resolve,reject)=>{
    const child=spawn('cmd.exe',['/d','/s','/c','npx --no-install electron tools/openings_probe.cjs'],{cwd:root,windowsHide:true,stdio:['ignore','pipe','pipe'],env:{...process.env,WW_OPENING_URL:`http://127.0.0.1:${server.address().port}/?probe=1`,WW_OPENING_PROFILE:profile,WW_OPENING_REPORT:report,WW_OPENING_RESET:clear?'1':'0'}});
    child.stdout.on('data',d=>process.stdout.write(d));child.stderr.on('data',d=>process.stderr.write(d));
    const timer=setTimeout(()=>{spawn('taskkill',['/PID',String(child.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});reject(Error('opening probe deadline'));},60000);
    child.once('error',e=>{clearTimeout(timer);reject(e);});
    child.once('exit',code=>{clearTimeout(timer);try{const data=JSON.parse(fs.readFileSync(report,'utf8'));if(code!==0||!data.ok)throw Error(JSON.stringify(data));resolve(data);}catch(e){reject(e);}});
  });
}
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const phases=[await launch(1),await launch(2),await launch(3,true)],runs=phases.flatMap(p=>p.runs);
  for(const field of ['floor','board','topics'])if(new Set(runs.map(r=>JSON.stringify(r[field]))).size!==runs.length)throw Error('repeated '+field);
  const changed=runs.slice(1).map((r,i)=>r.topics.filter((v,j)=>v!==runs[i].topics[j]).length);
  if(changed.some(n=>n<18))throw Error('topic progression barely reshuffled');
  if(BigInt(phases[1].runs[0].ordinal)<=BigInt(phases[0].runs.at(-1).ordinal))throw Error('cold boot lost journal');
  if(phases[0].historySalt!==phases[1].historySalt)throw Error('cold boot replaced saved seed');
  if(phases[2].historySalt===phases[1].historySalt||phases[2].runs[0].ordinal!=='0')throw Error('cache clear did not start new history');
  fs.writeFileSync(path.join(out,'openings.json'),JSON.stringify({ok:true,coldStarts:3,cacheClears:1,replays:runs.length-3,changedTopicPositions:changed,phases},null,2));
  console.log('OPENINGS-OK',JSON.stringify({coldStarts:3,cacheClears:1,replays:runs.length-3,unique:runs.length,minChangedTopics:Math.min(...changed)}));
})().catch(e=>{console.error('OPENINGS-FAIL',String(e));process.exitCode=1;}).finally(()=>server.close());
