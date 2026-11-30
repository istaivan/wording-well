// Muted visual receipt: the forge chart, the veteran's road, the traps card and a staged stair
// with ranks I-V and every trap, rendered by the production page. PNGs go to tools/_perf.
const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path'),http=require('http'),os=require('os');
const root=path.resolve(__dirname,'..'),out=path.join(root,'tools/_perf');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'ww-shots-')));
for(const s of ['mute-audio','disable-audio-output'])app.commandLine.appendSwitch(s);
let win,server;const finish=(ok,r)=>{console.log('SHOTS-'+(ok?'OK':'FAIL'),JSON.stringify(r));win?.destroy();server?.close();app.exit(ok?0:1);};
setTimeout(()=>finish(false,{failed:['deadline']}),60000);
app.whenReady().then(async()=>{
 const base=process.env.WW_WEB_ROOT||path.join(root,'live'),mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.png':'image/png','.wav':'audio/wav'};
 server=http.createServer((q,r)=>{const f=path.resolve(base,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/^\//,'')||'index.html');fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});r.end(e?'':b);});});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 win=new BrowserWindow({width:1024,height:600,show:false,webPreferences:{offscreen:true}});win.webContents.setAudioMuted(true);
 const faults=[];win.webContents.on('console-message',d=>{if(d.level==='error'&&!/404|Failed to load resource/.test(d.message))faults.push(d.message);});
 await win.loadURL('http://127.0.0.1:'+server.address().port+'/?probe=1');const js=e=>win.webContents.executeJavaScript(e);
 for(let i=0;i<200&&!(await js('!!window.__WW'));i++)await new Promise(r=>setTimeout(r,100));
 const shots=await js(`(async()=>{
  const out={},cards=[...document.querySelectorAll('.card.demo')];
  for(const id of ['forge','road','traps','training','bindings']){const c=cards.find(s=>s.dataset.demo===id);const cards2=[...document.querySelectorAll('.card')];while(!c.classList.contains('on'))document.getElementById('nextc').click();await new Promise(r=>setTimeout(r,2300));out[id]=c.querySelector('canvas').toDataURL('image/png');}
  document.getElementById('play').click();await new Promise(r=>setTimeout(r,300));
  const g=window.__WW.game,t=g.tomb;t.heroes=[];
  const kinds=['skeleton','knight','banshee','hexer','warden'];
  t.floors.forEach((fl,i)=>{if(!i)return;fl.defenders=[{type:kinds[i%5],hp:9,max:12,vet:1,tier:Math.min(5,i),scars:[2,4,7,11,16,16][i-1]}];});
  t.floors[2].cage=1;t.floors[3].stone=1;t.floors[4].blades=3;t.floors[4].spin=2;t.floors[5].trap=true;t.floors[5].spike=2;t.floors[3].rubble=0;
  t.heroes=[{archetype:'knight',hp:20,maxHp:20,sanity:9,floor:1,progress:0.5,step:0.5,caged:2}];
  window.__WW.drawShaft(performance.now(),16);out.stair=document.getElementById('shaft').toDataURL('image/png');
  return out;})()`);
 for(const [k,v]of Object.entries(shots))fs.writeFileSync(path.join(out,'shot-'+k+'.png'),Buffer.from(v.split(',')[1],'base64'));
 finish(!faults.length,{saved:Object.keys(shots),faults});
}).catch(e=>finish(false,{failed:[String(e.stack||e)]}));
