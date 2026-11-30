// Mobile matrix (2.41): the production page under Chromium device emulation with real touch
// events, at the CSS viewports and pixel ratios of current phones, foldables and tablets, in
// both orientations. Muted. Writes tools/_perf/mobile.json and a PNG per device.
//   npx electron tools/mobile_probe.cjs [--baseline]   (WW_ONLY="iPhone 16" for one device)
// Emulation is Chromium's: it proves layout, hit targets and touch paths, not WebKit or Gecko.
const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path'),http=require('http'),os=require('os');
const root=path.resolve(__dirname,'..'),out=path.join(root,'tools/_perf');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'ww-mobile-')));
for(const s of ['mute-audio','disable-audio-output','disable-gpu-shader-disk-cache'])app.commandLine.appendSwitch(s);
// name, CSS width, CSS height (portrait), device pixel ratio. 2026 shipping or common in use.
const DEVICES=[
 ['iPhone SE 3',375,667,2],['iPhone 13 mini',375,812,3],['iPhone 16',393,852,3],['iPhone 17 Pro Max',440,956,3],
 ['Pixel 9a',412,915,2.625],['Pixel 10 Pro',412,915,3],['Galaxy S25',360,780,3],['Galaxy S25 Ultra',412,891,3.5],
 ['Galaxy A16',360,800,2],['Galaxy Z Flip 7',412,990,2.625],['Galaxy Z Fold 7 cover',360,872,3],['Galaxy Z Fold 7 open',904,1080,2.4],
 ['Pixel 10 Pro Fold open',832,1000,2.6],['iPad mini',744,1133,2],['iPad Air 11',820,1180,2],['iPad Pro 13',1032,1376,2],
 ['Galaxy Tab S10',800,1280,2],['Kindle Fire HD 10',800,1280,1.5],
];
const only=process.env.WW_ONLY||null;
const cases=DEVICES.filter(d=>!only||only.split(',').includes(d[0])).flatMap(([n,w,h,dpr])=>[[n+' portrait',w,h,dpr],[n+' landscape',h,w,dpr]]);
let win,server,done=false;
function finish(ok,result){if(done)return;done=true;fs.writeFileSync(path.join(out,'mobile.json'),JSON.stringify({ok,result},null,1));console.log('MOBILE-PROBE-'+(ok?'OK':'FAIL'),JSON.stringify(result.summary||result));win?.destroy();server?.close();app.exit(ok?0:1);}
setTimeout(()=>finish(false,{failed:['deadline']}),600000);
app.whenReady().then(async()=>{
 const base=process.env.WW_WEB_ROOT||path.join(root,'live'),mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.png':'image/png','.wav':'audio/wav','.ttf':'font/ttf'};
 server=http.createServer((q,r)=>{if(process.env.WW_TRACE)console.log('REQ',q.url);const f=path.resolve(base,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/^\//,'')||'index.html');if(!f.startsWith(path.resolve(base))){r.writeHead(404);r.end();return;}fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});r.end(e?'':b);});});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/?probe=1',rows=[],failed=[];
 fs.mkdirSync(path.join(out,'mobile'),{recursive:true});
 // One window for the whole matrix. Emulation sent before any page has loaded crashes this
 // Electron (43.7), and a fresh window's first load after another was destroyed is flaky; so
 // load once, attach once, then per device: emulate, reload (one retry on an aborted load).
 win=new BrowserWindow({width:1400,height:1400,useContentSize:true,show:false,webPreferences:{offscreen:true,backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const load=async u=>{for(let i=0;i<3;i++){try{await win.loadURL(u);return;}catch(e){if(i===2)throw e;await new Promise(r=>setTimeout(r,300));}}};
 await load(url);
 const dbg=win.webContents.debugger;dbg.attach('1.3');
 let faults=[];win.webContents.on('console-message',d=>{if(d.level==='error'&&!/404|Failed to load resource/.test(d.message))faults.push(d.message);});
 for(const [name,w,h,dpr] of cases){
  await dbg.sendCommand('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:dpr,mobile:true,screenOrientation:{type:w<h?'portraitPrimary':'landscapePrimary',angle:w<h?0:90}});
  await dbg.sendCommand('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await dbg.sendCommand('Emulation.setEmitTouchEventsForMouse',{enabled:true,configuration:'mobile'});
  faults=[];await load(url+'&device='+encodeURIComponent(name));const js=e=>win.webContents.executeJavaScript(e);
  for(let i=0;i<200&&!(await js('!!window.__WW'));i++)await new Promise(r=>setTimeout(r,100));
  // A real touch tap at the centre of an element, through the input pipeline.
  const tap=async sel=>{const r=await js(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const b=e.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2,w:b.width,h:b.height};})()`);if(!r)return null;
   await dbg.sendCommand('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x,y:r.y}]});await dbg.sendCommand('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await new Promise(q=>setTimeout(q,80));return r;};
  const row={name,w,h,dpr,failed:[]};
  const deck=await js(`(()=>{const d=document.documentElement;const on=document.querySelector('.card.on');const nav=[...document.querySelectorAll('#deck nav button')].map(b=>{const r=b.getBoundingClientRect();return [r.width,r.height,r.bottom<=innerHeight+1&&r.right<=innerWidth+1&&r.left>=-1];});return {overflowX:d.scrollWidth>innerWidth+1,card:on&&on.getBoundingClientRect().bottom<=innerHeight+1,nav};})()`);
  if(deck.overflowX)row.failed.push('deck scrolls sideways');
  if(deck.nav.some(([bw,bh,inside])=>!inside||bw<40||bh<40))row.failed.push('deck arrows small or off screen');
  // A phone player starts from the deck's own Enter button; it must be on screen on every card.
  const enter=await js(`(()=>{const b=document.getElementById('deck-enter');if(!b||!b.offsetParent)return false;const r=b.getBoundingClientRect();return r.bottom<=innerHeight+1&&r.right<=innerWidth+1&&r.width>=44&&r.height>=44;})()`);
  if(!process.argv.includes('--baseline')&&!enter)row.failed.push('deck Enter missing, small or off screen');
  // A sideways swipe turns the card.
  if(!process.argv.includes('--baseline')){const first=await js("[...document.querySelectorAll('.card')].findIndex(c=>c.classList.contains('on'))");
   await dbg.sendCommand('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:w*0.8,y:h*0.45}]});for(let k=1;k<=5;k++)await dbg.sendCommand('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:w*0.8-k*w*0.12,y:h*0.45}]});
   await dbg.sendCommand('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await new Promise(q=>setTimeout(q,80));
   const second=await js("[...document.querySelectorAll('.card')].findIndex(c=>c.classList.contains('on'))");if(second!==first+1)row.failed.push('swipe did not turn the card '+first+'->'+second);}
  await tap(enter?'#deck-enter':'#play');await new Promise(r=>setTimeout(r,500));
  const play=await js(`(()=>{const api=window.__WW,g=api.game,st=document.getElementById('stage').getBoundingClientRect(),d=document.documentElement;
   const pad=document.getElementById('touchpad'),buttons=pad?[...pad.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>{const r=b.getBoundingClientRect();return {id:b.dataset.pad,w:r.width,h:r.height,in:r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1};}):[];
   return {started:!document.getElementById('deck').classList.contains('hidden')?false:true,stageW:st.width,stageH:st.height,overflowX:d.scrollWidth>innerWidth+1,piece:!!g.piece,buttons};})()`);
  row.stage=[Math.round(play.stageW),Math.round(play.stageH)];row.pad=play.buttons.length;
  if(!play.started)row.failed.push('tap on Play did not start');
  if(play.overflowX)row.failed.push('play view scrolls sideways');
  if(play.stageH<Math.min(w,h)*0.5||play.stageW<Math.min(w,h)*0.6)row.failed.push('well too small '+row.stage);
  if(!process.argv.includes('--baseline')){
   if(play.buttons.length<8)row.failed.push('touch pad missing ('+play.buttons.length+' buttons)');
   for(const b of play.buttons){if(b.w<44||b.h<44)row.failed.push('pad '+b.id+' under 44px');if(!b.in)row.failed.push('pad '+b.id+' off screen');}
   // Each control through a real touch: the stone must answer.
   // Wall, column and shape only: the row changes by itself as the stone falls.
   const state=()=>js(`(()=>{const p=window.__WW.game.piece;return p?JSON.stringify([p.wall,p.col,p.cells.map(c=>[c.x,c.y])]):'none';})()`);
   for(const id of ['left','right','turn','hop']){const before=await state();if(!(await tap('#touchpad [data-pad="'+id+'"]')))continue;const after=await state();if(before===after&&id!=='hop')row.failed.push('pad '+id+' did nothing');}
   // B opens the shop drawer; no shop button may be clipped sideways.
   await tap('#touchpad [data-pad="build"]');
   const shop=await js(`(()=>{const bs=[...document.querySelectorAll('#build .buys button')];return {open:window.__WW&&document.body.classList.contains('side-open')||innerWidth>innerHeight,clipped:bs.filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.dataset.buy)};})()`);
   if(shop.clipped.length)row.failed.push('shop buttons clipped: '+shop.clipped.slice(0,4).join(','));
   await tap('#touchpad [data-pad="build"]');
   await tap('#touchpad [data-pad="pause"]');if(!(await js(`!document.getElementById('pause').classList.contains('hidden')`)))row.failed.push('pad pause did not open');
   await tap('#pause-resume');if(await js(`!document.getElementById('pause').classList.contains('hidden')`))row.failed.push('resume did not close pause');
   // One finger dragged across the well looks around; it must not also act as a tap.
   const cam=()=>js('JSON.stringify(window.__WW.view.camera.position.toArray().map(n=>n.toFixed(2)))');
   const well=await js(`(()=>{const b=document.getElementById('well').getBoundingClientRect();return {x:b.left+b.width*0.5,y:b.top+b.height*0.4};})()`);
   const camBefore=await cam(),pieceBefore=await state();
   await dbg.sendCommand('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:well.x,y:well.y}]});
   for(let k=1;k<=6;k++)await dbg.sendCommand('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:well.x+k*12,y:well.y+k*3}]});
   await dbg.sendCommand('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await new Promise(q=>setTimeout(q,80));
   if(await cam()===camBefore)row.failed.push('one-finger drag did not look around');
   if(await state()!==pieceBefore)row.failed.push('a drag also moved the stone');
   // The word choice: a real touch on Stake answers it.
   await js(`(async()=>{const {makeLetter}=await import('./thaw.js'),{scoreFloor}=await import('./well.js'),{createWagers}=await import('./word-wagers.js');const g=window.__WW.game;g.floor.forEach(r=>r.fill(null));g.wagers=createWagers();g.wagers.mode='ask';[...'ROT'].forEach((c,i)=>g.floor[7][5+i]=makeLetter(c));scoreFloor(g);window.__WW.updateWordChoices(performance.now());})()`);
   const dlg=await js(`(()=>{const b=document.querySelector('#word-choice-list button');if(!b)return null;const r=b.getBoundingClientRect();return r.height>=44&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1;})()`);
   if(!dlg)row.failed.push('word choice button missing, small or off screen');
   else{const at=await tap('#word-choice-list button');if(!(await js('window.__WW.game.wagers.live.length===1&&!window.__WW.game.wordChoiceActive')))row.failed.push('touch did not stake the word: '+(await js(`(()=>{const e=document.elementFromPoint(${at.x},${at.y});const g=window.__WW.game;return (e?e.id||e.tagName+'.'+e.className:'none')+' live='+g.wagers.live.length+' pending='+g.wagers.pending.length+' active='+g.wordChoiceActive+' paused='+!document.getElementById('pause').classList.contains('hidden');})()`)));}
   await tap('#touchpad [data-pad="rush"]');if(!(await js('window.__WW.game.rush||!window.__WW.game.piece')))row.failed.push('pad rush did nothing');
  }
  fs.writeFileSync(path.join(out,'mobile',name.replace(/\W+/g,'_')+'.png'),(await win.webContents.capturePage()).toPNG());
  row.failed.push(...faults);if(row.failed.length)failed.push(name+': '+row.failed.join('; '));rows.push(row);
 }
 finish(!failed.length,{summary:{cases:rows.length,failing:failed.length,first:failed.slice(0,8)},rows});
}).catch(e=>finish(false,{failed:[String(e.stack||e)]}));
