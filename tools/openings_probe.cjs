const {app,BrowserWindow}=require('electron'),fs=require('fs');
app.setPath('appData',process.env.WW_OPENING_PROFILE);app.setPath('userData',process.env.WW_OPENING_PROFILE);
app.commandLine.appendSwitch('mute-audio');app.commandLine.appendSwitch('disable-audio-output');
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');
let win,ended=false;
async function finish(ok,data){
  if(ended)return;ended=true;
  if(win)await win.webContents.session.flushStorageData();
  fs.writeFileSync(process.env.WW_OPENING_REPORT,JSON.stringify({ok,...data},null,2));
  console.log(ok?'OPENING-PHASE-OK':'OPENING-PHASE-FAIL',JSON.stringify(ok?{runs:data.runs.length}:data));
  if(win&&!win.isDestroyed())win.destroy();app.exit(ok?0:1);
}
setTimeout(()=>finish(false,{failed:['50 second deadline']}),50000);
app.whenReady().then(async()=>{
  win=new BrowserWindow({width:1280,height:800,show:false,webPreferences:{offscreen:true,backgroundThrottling:false}});
  win.webContents.setAudioMuted(true);
  win.webContents.setFrameRate(60);
  win.webContents.on('console-message',details=>{if(/^OPENING-STEP/.test(details.message))console.log(details.message);});
  await win.loadURL('about:blank');
  if(process.env.WW_OPENING_RESET==='1')await win.webContents.session.clearStorageData();
  win.webContents.debugger.attach('1.3');
  await win.webContents.debugger.sendCommand('Page.enable');
  await win.webContents.debugger.sendCommand('Page.addScriptToEvaluateOnNewDocument',{source:`Object.defineProperty(Crypto.prototype,'getRandomValues',{value:function(a){a.fill(0x12345678);return a;}});`});
  await win.loadURL(process.env.WW_OPENING_URL);
  const js=s=>win.webContents.executeJavaScript(s),wait=async expression=>{
    const end=Date.now()+20000;
    while(Date.now()<end){if(await js(expression))return;await new Promise(r=>setTimeout(r,60));}
    throw Error('condition timed out: '+expression);
  };
  await wait('!!window.__WW');
  console.log('OPENING-READY');
  const data=await js(`(async()=>{
    const api=window.__WW,failed=api.runSelfCheck(),runs=[];
    const frame=()=>new Promise(r=>setTimeout(r,75));
    const key=code=>document.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true}));
    const {bindRound,THEMES}=await import('./rounds.js');
    const {worldOfFloor}=await import('./geom.js');
    const take=()=>{const g=api.game;return {ordinal:g.openingOrdinal,floor:g.floor.flatMap((row,z)=>row.flatMap((c,x)=>c?[[x,z,c.letter,c.rime,!!c.plug]]:[])),board:[...g.board.cells].sort(),topics:g.topicOrder.slice(),first:g.theme.id};};
    for(let i=0;i<13;i++){
      console.log('OPENING-STEP '+i);
      const g=api.game;await frame();runs.push(take());
      for(const [k,kind]of g.board.cells){const [x,z]=k.split(',').map(Number),mark=api.view.blessingTiles.find(m=>m.x===x&&m.z===z),p=worldOfFloor(x,z);
        if(!mark||mark.kind!==kind||!mark.tile.visible||mark.tile.position.x!==p.x||mark.tile.position.z!==p.z)failed.push('opening floor mesh '+k);
      }
      if(g.floor.flat().filter(Boolean).length!==5||g.board.cells.size!==69)failed.push('opening inventory changed');
      if(i===0){
        const sequence=[];
        for(let n=0;n<108;n++){g.level=1+n*5;bindRound(g,false);sequence.push(g.theme.id);if(g.theme.words.length<8)failed.push('empty topic '+g.theme.id);}
        for(let cycle=0;cycle<3;cycle++)if(new Set(sequence.slice(cycle*36,cycle*36+36)).size!==THEMES.length)failed.push('topic cycle omitted a group');
        if(sequence[35]===sequence[36]||sequence[71]===sequence[72])failed.push('topic repeated across cycle');
        if(sequence.slice(0,36).join()!==g.topicOrder.map(t=>THEMES[t].id).join())failed.push('native topic indexing lost order');
        if(sequence.slice(0,36).join()===sequence.slice(36,72).join())failed.push('later cycle repeated');
        g.level=1;bindRound(g,false);
      }
      if(i===0){document.getElementById('play').click();key('Escape');}
      if(i===12)break;
      const previous=g.openingOrdinal;
      document.getElementById('pause-again').click();
      const deadline=performance.now()+4000;
      while(api.game.openingOrdinal===previous&&performance.now()<deadline)await frame();
      if(api.game.openingOrdinal===previous)throw Error('Replay did not allocate');
      if(!document.getElementById('deck').classList.contains('hidden'))failed.push('replay did not enter');
      key('Escape');
    }
    const prior=api.game.openingOrdinal;
    document.getElementById('pause-leave').click();
    const deadline=performance.now()+4000;
    while(api.game.openingOrdinal===prior&&performance.now()<deadline)await frame();
    if(api.game.openingOrdinal===prior)throw Error('Leave did not allocate');
    await frame();runs.push(take());
    if(document.getElementById('deck').classList.contains('hidden'))failed.push('leave did not return to title');
    const {OPENING_KEY,GUARD_KEY}=await import('./openings.js');
    const before=[localStorage.getItem(OPENING_KEY),localStorage.getItem(GUARD_KEY)];
    document.getElementById('names').click();key('KeyX');key('KeyX');
    if(JSON.stringify(before)!==JSON.stringify([localStorage.getItem(OPENING_KEY),localStorage.getItem(GUARD_KEY)]))failed.push('score wipe erased run history');
    return {failed,runs,historySalt:JSON.parse(localStorage.getItem(OPENING_KEY)).salt};
  })()`);
  await finish(data.failed.length===0,data);
}).catch(e=>finish(false,{failed:[e.stack||String(e)]}));
