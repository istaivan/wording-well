// One owner, one deadline, silent audio, isolated saves, always closes its window.
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'tools', '_perf'); fs.mkdirSync(out, { recursive: true });
const profile = path.join(app.getPath('temp'), 'ww-presentation-probe');
fs.mkdirSync(profile, { recursive: true });
app.setPath('appData', profile); app.setPath('userData', profile);
app.commandLine.appendSwitch('mute-audio'); app.commandLine.appendSwitch('disable-audio-output');
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');
app.commandLine.appendSwitch('force-device-scale-factor', '1');
let win, server, ended = false;
function finish(ok, data) {
  if (ended) return; ended = true;
  console.log(ok ? 'PROBE-OK ' + JSON.stringify(data) : 'PROBE-FAIL ' + String(data));
  fs.writeFileSync(path.join(out, 'presentation.json'), JSON.stringify({ ok, data }, null, 2));
  if (win && !win.isDestroyed()) win.destroy();
  if (server) server.close();
  app.exit(ok ? 0 : 1);
}
setTimeout(() => finish(false, '55 second deadline'), 55000);
app.whenReady().then(async () => {
  const base = process.env.WW_WEB_ROOT || path.join(root, 'live');
  const missing = process.argv.includes('--fallback');
  const mime = { '.js':'text/javascript', '.html':'text/html', '.css':'text/css', '.json':'application/json', '.png':'image/png', '.wasm':'application/wasm', '.wav':'audio/wav' };
  server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const name = decodeURIComponent(url.pathname).replace(/^\//, '') || 'index.html';
    const file = path.resolve(base, name);
    if (!file.startsWith(path.resolve(base) + path.sep) || (missing && /^(polyasset|polyitch)\//.test(name))) { res.writeHead(404); res.end(); return; }
    fs.readFile(file, (err, body) => { res.writeHead(err ? 404 : 200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' }); res.end(err ? '' : body); });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  win = new BrowserWindow({ width: 1280, height: 900, show: false, webPreferences: { backgroundThrottling: false, offscreen: true } });
  win.webContents.setAudioMuted(true);
  const faults = [];
  win.webContents.on('console-message', details => { if (details.level === 'error' && !/404|ERR_FILE_NOT_FOUND|Failed to load resource/.test(details.message)) faults.push(details.message); });
  await win.webContents.session.clearStorageData();
  await win.loadURL('http://127.0.0.1:' + server.address().port + '/?probe=1');
  const wait = async expression => {
    const end = Date.now() + 18000;
    do { if (await win.webContents.executeJavaScript(expression)) return; await new Promise(r => setTimeout(r, 100)); } while (Date.now() < end);
    throw new Error('condition timed out: ' + expression);
  };
  await wait('!!window.__WW');
  // Bake the actual runtime painter, ensuring the PNG fallback is the same art.
  const png = await win.webContents.executeJavaScript(`(async()=>{const {paintRangeStrip}=await import('./range-art.js'); const c=document.createElement('canvas'); c.width=320;c.height=64;paintRangeStrip(c.getContext('2d'));return c.toDataURL('image/png').split(',')[1];})()`);
  if (process.argv.includes('--bake')) {
    const target = path.join(root, 'live/assets/ranges'); fs.mkdirSync(target, { recursive: true });
    fs.writeFileSync(path.join(target, 'range-stone.png'), Buffer.from(png, 'base64'));
  }
  await win.webContents.executeJavaScript(`document.getElementById('mute').click(); document.querySelector('#play').click();`);
  const checks = await win.webContents.executeJavaScript(`(async()=>{
    const api=window.__WW, g=api.game, failed=api.runSelfCheck();
    if (!document.getElementById('deck').classList.contains('hidden')) failed.push('play did not enter');
    if(g.dict.has('CPU') || !g.dict.has('CAT'))failed.push('live dictionary short-word policy');
    const {boardCells,PARCELS,collectParcels,noteBoardClears}=await import('./bonuses.js');
    const {worldOfFloor}=await import('./geom.js');
    const parcel=boardCells(g.board).find(c=>PARCELS[c.kind]);
    collectParcels(g.board,[parcel]);g.rev++;
    await new Promise(r=>setTimeout(r,100));
    if(api.view.blessingTiles.find(m=>m.x===parcel.x&&m.z===parcel.z)?.tile.visible!==false)failed.push('spent parcel still visible');
    noteBoardClears(g.board,8);g.rev++;
    await new Promise(r=>setTimeout(r,100));
    for(const c of boardCells(g.board)){
      const mark=api.view.blessingTiles.find(m=>m.x===c.x&&m.z===c.z),p=worldOfFloor(c.x,c.z);
      if(!mark || mark.kind!==c.kind || !mark.tile.visible || mark.tile.position.x!==p.x || mark.tile.position.z!==p.z)failed.push('shuffled tile not rendered');
    }
    const {bindRound,noteTheme}=await import('./rounds.js');
    const {THEMES}=await import('./rounds.js');
    const {LANGUAGE_STATUS,JOB_MODULES}=await import('./language-jobs.js');
    if(!${missing}) for(const [lang] of JOB_MODULES)if(LANGUAGE_STATUS[lang]!=='ok')failed.push('native job '+lang+': '+LANGUAGE_STATUS[lang]);
    if(!${missing} && LANGUAGE_STATUS.Malbolge!=='ok')failed.push('Malbolge inscription');
    for(let i=0;i<36;i++){g.level=1+i*5;bindRound(g,false);api.ambience.dress(g.theme.id);if(g.theme.words.length<8||g.theme.id!==THEMES[g.topicOrder[i]].id)failed.push('topic '+i);}
    const {RANGES}=await import('./detail.js');
    const palettes=[];
    for(let i=0;i<5;i++){g.level=1+g.topicOrder.indexOf(i)*5;bindRound(g,false);api.ambience.dress(g.theme.id);palettes.push(api.view.stoneMats[0].color.getHex());
      const word=g.theme.words[0];noteTheme(g,{words:[{word}],fullLines:0});
      if(g.summon!==RANGES[i].visitor)failed.push('visitor '+g.theme.id);
      if(i>0){api.ambience.summon(g.summon,100);api.ambience.update(1100);}
    }
    if(new Set(palettes).size!==5)failed.push('range wall palettes repeat');
    g.level=1+g.topicOrder.indexOf(3)*5;bindRound(g,false);api.ambience.dress('sea');
    g.tomb.floors[6].defenders=[{type:'hexer',hp:5,max:7,mana:2,maxMana:4,pace:0.4,dir:1,mail:1,lamp:2,salt:1},{type:'warden',hp:9,max:12,pace:0.7,dir:-1,crown:1,edge:1}];
    g.tomb.heroes=[{archetype:'ranger',hp:8,maxHp:8,floor:6,progress:0.6}];g.buildFloor=6;g.aim=0;api.landings();
    api.drawShaft(1000,16);
    const ctx=document.getElementById('shaft').getContext('2d'), text=[], original=ctx.fillText;
    ctx.fillText=function(value,...rest){text.push(String(value));return original.call(this,value,...rest);};
    g.tomb.floors[6].defenders[0].hp-=2;g.tomb.floors[6].defenders[0].mana--;
    g.tomb.floors[6].defenders[1].hp++;
    api.drawShaft(1000,16);ctx.fillText=original;
    for(const value of ['-2','-1m','+1'])if(!text.includes(value))failed.push('combat ink not rendered '+value);
    g.ironPay=true;g.rim=0;g.honey=3;api.hud();
    if(!document.getElementById('rimstat').textContent.includes('3s'))failed.push('quiet countdown missing');
    await new Promise(r=>setTimeout(r,150));
    if((await import('./topic-art.js')).TOPIC_ART.shader!=='GLSL')failed.push('quiet shader not loaded');
    g.honey=0;g.floor[0][0]={letter:'V',devil:true,devilAt:g.clock-14};g.rev++;api.hud();
    if(!document.getElementById('hazardstat').textContent.includes('2s to iron'))failed.push('red deadline missing');
    g.floor[0][0]=null;g.rim=4;g.rev++;api.redraw(performance.now());
    const bands=api.view.walls.children.filter(m=>m.userData.rim&&m.geometry.parameters.height===0.26);
    if(bands.length!==4 || bands.some(m=>!m.material.map))failed.push('iron bands not rendered');
    api.mascot.summon(1000);api.mascot.update(1600);
    const joint=api.mascot.root.getObjectByName('CatPawJoint'), pose=joint.rotation.x;
    api.mascot.update(1750);
    let legs=0;api.mascot.root.traverse(m=>{if(m.name==='CatLeg')legs++;});
    if(joint.rotation.x===pose || legs!==4)failed.push('cat detail/animation');
    api.mascot.update(3700);if(api.mascot.root.visible)failed.push('cat did not leave');
    g.score=12345;document.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',bubbles:true}));
    if(document.getElementById('pause').classList.contains('hidden'))failed.push('pause did not open');
    if(document.getElementById('carve').classList.contains('hidden'))failed.push('qualifying score cannot carve');
    return {failed,palettes,version:document.getElementById('ver').textContent,pg:api.pg.loaded};
  })()`);
  await new Promise(r => setTimeout(r, 400));
  await win.webContents.executeJavaScript(`document.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',bubbles:true}));window.__WW.mascot.summon(performance.now()-600);window.__WW.hud();window.__WW.drawShaft(performance.now(),16);window.__WW.view.renderer.render(window.__WW.view.scene,window.__WW.view.camera);`);
  win.webContents.invalidate();
  await new Promise(r => setTimeout(r, 250));
  fs.writeFileSync(path.join(out, missing ? 'fallback.png' : 'presentation.png'), (await win.webContents.capturePage()).toPNG());
  const receipt = await win.webContents.executeJavaScript(`import('./house-art.js').then(m=>m.artReceipt)`);
  const sound = await win.webContents.executeJavaScript(`import('./arcade.js').then(async m=>{await m.preloadHouseVoices();return m.voiceReceipt;})`);
  checks.sound = sound;
  if (!missing && (receipt['topic-seals'] !== 'DOI' || receipt['range-stone'] !== 'TLD' || receipt['fang-rise'] !== 'DOI' || receipt['stair-cast'] !== 'DOI')) checks.failed.push('house art did not reach renderer');
  if (!missing && (sound.spike !== 'DOA' || sound.censer !== 'DOA' || sound.bell !== 'DOA' || sound.warden !== 'WAV')) checks.failed.push('house voices did not load');
  checks.art = receipt; checks.faults = faults;
  if (checks.failed.length || faults.length) throw new Error(JSON.stringify(checks));
  finish(true, checks);
}).catch(e => finish(false, e.stack || e.message));
