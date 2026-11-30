// 1.36 probe: word growth on the glass, carved and held stones, the red square's art,
// remnants and veterans on the stair, the new voices, and the length ladder.
//   npx electron tools/deepening_probe.cjs [--bake] [--fallback]
// One owner, one deadline, silent audio, isolated saves, always closes its window.
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'tools', '_perf'); fs.mkdirSync(out, { recursive: true });
const profile = path.join(app.getPath('temp'), 'ww-deepening-probe');
fs.mkdirSync(profile, { recursive: true });
app.setPath('appData', profile); app.setPath('userData', profile);
app.commandLine.appendSwitch('mute-audio'); app.commandLine.appendSwitch('disable-audio-output');
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');
app.commandLine.appendSwitch('force-device-scale-factor', '1');
const missing = process.argv.includes('--fallback');
const corruptQoi=process.argv.includes('--corrupt-qoi');
const corruptGld=process.argv.includes('--corrupt-gld');
const corruptBrag=process.argv.includes('--corrupt-brag');
const cascadePng=process.argv.includes('--cascade-png');
let win, server, ended = false;
function finish(ok, data) {
  if (ended) return; ended = true;
  console.log(ok ? 'PROBE-OK ' + JSON.stringify(data) : 'PROBE-FAIL ' + (typeof data === 'string' ? data : JSON.stringify(data)));
  fs.writeFileSync(path.join(out, missing ? 'deepening_fallback.json' : 'deepening.json'), JSON.stringify({ ok, data }, null, 2));
  if (win && !win.isDestroyed()) win.destroy();
  if (server) server.close();
  app.exit(ok ? 0 : 1);
}
setTimeout(() => finish(false, '70 second deadline'), 70000);
app.whenReady().then(async () => {
  const base = process.env.WW_WEB_ROOT || path.join(root, 'live');
  const mime = { '.js':'text/javascript', '.html':'text/html', '.css':'text/css', '.json':'application/json', '.png':'image/png', '.wasm':'application/wasm', '.wav':'audio/wav', '.ttf':'font/ttf' };
  server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const name = decodeURIComponent(url.pathname).replace(/^\//, '') || 'index.html';
    const file = path.resolve(base, name);
    if (!file.startsWith(path.resolve(base) + path.sep) || (missing && /^(polyasset|polyitch)\//.test(name))) { res.writeHead(404); res.end(); return; }
    fs.readFile(file, (err, body) => { res.writeHead(err ? 404 : 200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });if(!err&&corruptQoi&&name==='polyasset/stills/stair-bindings.qoi'){body=Buffer.from(body);body[body.length-1]=0;}if(!err&&corruptGld&&name==='polyasset/sound/ember.gld'){body=Buffer.from(body);body[4]=2;}if(!err&&(corruptBrag||cascadePng)&&['polyasset/stills/stair-ledger.sld','polyasset/stills/throne-flame.tld','polyasset/sound/study.gld'].includes(name)){body=Buffer.from(body);body[4]=2;}if(!err&&cascadePng&&['polyasset/stills/stair-bindings.qoi','polyasset/stills/stair-flashes.qoi','polyasset/stills/throne-flame.qoi'].includes(name)){body=Buffer.from(body);body[body.length-1]=0;}if(!err&&cascadePng&&name==='polyasset/sound/study.doa'){body=Buffer.from(body);body[0]=0;}res.end(err ? '' : body); });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  win = new BrowserWindow({ width: 1280, height: 860, show: false, webPreferences: { backgroundThrottling: false, offscreen: true } });
  win.webContents.setAudioMuted(true);
  const faults = [];
  win.webContents.on('console-message', d => { if (d.level === 'error' && !/404|ERR_FILE_NOT_FOUND|Failed to load resource/.test(d.message)) faults.push(d.message); });
  await win.webContents.session.clearStorageData();
  await win.loadURL('http://127.0.0.1:' + server.address().port + '/?probe=1');
  const js = e => win.webContents.executeJavaScript(e);
  const until = Date.now() + 25000;
  while (!(await js('!!window.__WW')) && Date.now() < until) await new Promise(r => setTimeout(r, 100));
  if (!(await js('!!window.__WW'))) return finish(false, 'page never booted: '+faults.join(' | '));
  if (process.argv.includes('--bake')) {
    const png = await js(`(async()=>{const {paintRemnant}=await import('./shaft.js');const c=document.createElement('canvas');c.width=96;c.height=8;const x=c.getContext('2d');
      const cells=[['hero','squire'],['hero','knight'],['hero','cleric'],['hero','thief'],['hero','mage'],['hero','ranger'],['defender','skeleton'],['defender','knight']];
      cells.forEach(([k,t],i)=>paintRemnant(x,i*12,8,k,t,1));return c.toDataURL('image/png').split(',')[1];})()`);
    const dir = path.join(root, 'live', 'assets', 'stair'); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'stair-remnants.png'), Buffer.from(png, 'base64'));
    const bindings = await js(`(async()=>{const {paintBinding,RECIPES}=await import('./crafting.js');const {paintDiscipline,DISCIPLINES}=await import('./training.js');const c=document.createElement('canvas');c.width=(Object.keys(RECIPES).length+Object.keys(DISCIPLINES).length)*12;c.height=12;const x=c.getContext('2d');Object.keys(RECIPES).forEach((id,i)=>paintBinding(x,id,i*12,0));Object.keys(DISCIPLINES).forEach((id,i)=>paintDiscipline(x,id,(Object.keys(RECIPES).length+i)*12,0));return c.toDataURL('image/png').split(',')[1];})()`);
    fs.writeFileSync(path.join(dir, 'stair-bindings.png'), Buffer.from(bindings, 'base64'));
    for(const [name,width,height]of [['stair-flashes',64,0],['throne-flame',64,16]]){
      const png=await js(`(async()=>{const {EFFECTS,paintFlash,paintTorch}=await import('./stair-effects.js');const c=document.createElement('canvas');c.width=${width};c.height=${height}||EFFECTS.length*16;const x=c.getContext('2d');if('${name}'==='stair-flashes')EFFECTS.forEach((id,row)=>{for(let frame=0;frame<4;frame++)paintFlash(x,id,frame,frame*16,row*16);});else for(let frame=0;frame<4;frame++)paintTorch(x,frame,frame*16,0);return c.toDataURL('image/png').split(',')[1];})()`);
      fs.writeFileSync(path.join(dir,name+'.png'),Buffer.from(png,'base64'));
    }
    return finish(true,{baked:['stair-remnants.png','stair-bindings.png','stair-flashes.png','throne-flame.png']});
  }
  // Let the optional art and voices settle.
  await new Promise(r => setTimeout(r, 1500));
  await js(`document.getElementById('mute').click(); document.querySelector('#play').click();`);
  await new Promise(r => setTimeout(r, 400));
  const result = await js(`(async()=>{
    const api=window.__WW, g=api.game, failed=api.runSelfCheck();
    const { artReceipt } = await import('./house-art.js');
    const { voiceReceipt, preloadHouseVoices,voices,setVoices } = await import('./arcade.js');
    await preloadHouseVoices();
    const { makeLetter } = await import('./thaw.js');
    const { scoreFloor, heldSquares } = await import('./well.js');
    const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    // Explicit bounded-growth compatibility fixture; player Ask mode is probed separately.
    g.wagers.mode='grow';
    for (const row of g.floor) row.fill(null);
    g.theme = { ...g.theme, words: ['CAT'] };
    'DOG'.split('').forEach((ch,i)=>g.floor[5][4+i]=makeLetter(ch,0));
    g.floor[9][9]=Object.assign(makeLetter('K',0),{carved:'KITTEN'});
    g.floor[11][3]=Object.assign(makeLetter('R',0),{devil:true,devilAt:0});
    scoreFloor(g); g.drops+=1; scoreFloor(g); g.rev++;
    await frame(); api.redraw(performance.now()); await frame();
    for(const w of ['HWAET','MIDDANGEARD','FORSOOTH','FIE'])if(!g.dict.has(w))failed.push('page dictionary lacks '+w);
    if(g.dict.has('CPU'))failed.push('page dictionary took an acronym');
    const held=heldSquares(g);
    if(!held.has('4,5')||!held.has('6,5'))failed.push('held squares missing on the glass');
    const tiles=[...api.view.floorGroup.children].filter(t=>t.userData.tile);
    if(tiles.length<5)failed.push('floor tiles not drawn: '+tiles.length);
    // Remnants and a veteran on the stair, painted by the real shaft.
    const fl=g.tomb.floors[2];
    fl.defenders.push({type:'ghoul',hp:10,max:10,pace:0.4,dir:1,vet:1,scars:2});
    fl.remnants=[{kind:'hero',type:'mage',age:1,slot:1},{kind:'defender',type:'rat',age:0,slot:3}];
    g.buildFloor=2; g.aim=0; api.landings();
    api.drawShaft(performance.now(),16);
    const line=document.getElementById('landingline').textContent;
    if(!/veteran/.test(line))failed.push('landing line does not name the veteran: '+line);
    // Equip and bind through actual shop clicks; inspect combat stats and drawn badge.
    g.tallies={...g.tallies,rivet:1,edge:1,phial:1,lamp:1,wick:1,salt:1,crown:1};
    g.tomb.bank={bones:30,ichor:30,relics:30,shards:30};
    const click=id=>{api.hud();const button=document.querySelector('[data-buy="'+id+'"]');if(!button)throw Error('missing shop button '+id);button.click();};
    click('mail');click('whet');
    const d=fl.defenders[0], hp=d.hp;
    api.hud();
    if(document.querySelector('[data-buy="graveplate"]').disabled)failed.push('graveplate button refused equipped target');
    api.drawShaft(performance.now(),0);
    const unbound=document.getElementById('shaft').toDataURL();
    click('graveplate');api.hud();api.drawShaft(performance.now(),16);
    if(d.binding!=='graveplate'||d.hp!==hp+2||d.edge!==2)failed.push('shop did not bind graveplate');
    if(!document.querySelector('[data-buy="graveplate"]').disabled)failed.push('binding did not disable repeat');
    if(!/Graveplate/.test(document.getElementById('landingline').textContent))failed.push('binding not named on landing');
    if(unbound===document.getElementById('shaft').toDataURL())failed.push('binding did not change painted stair');
    g.buildFloor=3;g.aim=0;click('hexer');click('lamp');click('wickglass');
    const h=g.tomb.floors[3].defenders[0];
    if(h.binding!=='wickglass'||h.maxMana!==6||h.mana!==6)failed.push('shop did not bind wickglass');
    h.mana=0;click('phial');if(h.mana!==6)failed.push('shop phial ignored bound capacity');
    g.buildFloor=4;g.aim=0;click('skeleton');click('mail');click('salt');click('saltplate');
    const ward=g.tomb.floors[4].defenders[0];
    if(ward.binding!=='saltplate'||ward.ward!==3)failed.push('shop saltplate');
    api.hud();if(!document.querySelector('[data-buy="steadfast"]').disabled)failed.push('unearned veteran choice enabled');
    const {scarLanding,stepTomb}=await import('./tomb.js');scarLanding(g.tomb.floors[4]);scarLanding(g.tomb.floors[4]);
    const veteranHP=ward.hp;click('steadfast');api.hud();
    if(ward.discipline!=='steadfast'||ward.hp!==veteranHP+2||!document.querySelector('[data-buy="fervent"]').disabled)failed.push('exclusive veteran choice');
    g.buildFloor=5;g.aim=0;click('banshee');click('crown');click('lamp');click('mournglass');
    const mourner=g.tomb.floors[5].defenders[0];
    if(mourner.binding!=='mournglass'||mourner.cries!==3)failed.push('shop mournglass');
    scarLanding(g.tomb.floors[5]);scarLanding(g.tomb.floors[5]);click('fervent');
    g.tomb.heroes=[{archetype:'squire',hp:50,maxHp:50,sanity:20,floor:4,progress:0,step:1},{archetype:'squire',hp:50,maxHp:50,sanity:20,floor:5,progress:0,step:1}];
    const guardHP=ward.hp;stepTomb(g.tomb);api.hud();
    if(ward.hp!==guardHP-1||ward.ward!==2||mourner.cries!==2||g.tomb.heroes.find(a=>a.floor===5)?.sanity!==15)failed.push('charged production combat');
    if(!/cries 2/.test(document.getElementById('landingline').textContent))failed.push('remaining cries not named');
    g.buildFloor=6;g.aim=0;click('skeleton');click('mail');click('lamp');click('lampmail');
    const patient=g.tomb.floors[6].defenders[0];if(patient.binding!=='lampmail'||patient.lamp!==4)failed.push('shop lampmail');
    scarLanding(g.tomb.floors[6]);scarLanding(g.tomb.floors[6]);click('patient');
    g.tomb.heroes=[];patient.hp-=2;const hurt=patient.hp;for(let i=0;i<3;i++)stepTomb(g.tomb);api.hud();
    if(patient.hp!==hurt||!/mend in 1 step/.test(document.getElementById('landingline').textContent))failed.push('patient step countdown');
    stepTomb(g.tomb);api.hud();if(patient.hp!==hurt+1||patient.discipline!=='patient')failed.push('patient production mend');
    g.buildFloor=2;g.aim=1;click('skeleton');click('mail');click('whet');click('lamp');click('emberedge');
    const ember=g.tomb.floors[2].defenders[1];
    if(ember.binding!=='emberedge'||ember.embers!==3)failed.push('shop emberedge');
    scarLanding(g.tomb.floors[2]);scarLanding(g.tomb.floors[2]);click('vigilant');api.hud();
    if(ember.discipline!=='vigilant'||ember.watchWard!==1||!document.querySelector('[data-buy="patient"]').disabled)failed.push('shop vigilant choice');
    // Keep the original bound defender for its badge; give the new fighter its own second opponent.
    const heroA={archetype:'squire',hp:100,maxHp:100,sanity:100,floor:2,progress:0,step:0};
    const heroB={...heroA};g.tomb.heroes=[heroA,heroB];const hitHP=heroB.hp;
    const chargeHeard=stepTomb(g.tomb);api.hud();
    if(hitHP-heroB.hp!==5||ember.embers!==2||ember.watchWard!==0||!chargeHeard.includes('ember'))failed.push('emberedge production effect');
    if(!/embers 2/.test(document.getElementById('landingline').textContent)||!document.getElementById('landingline').textContent.includes('ward 0 / next in 3 steps'))failed.push('ember/vigilant counters not named');
    g.buildFloor=3;g.aim=1;click('hexer');click('salt');click('saltglass');
    const reserve=g.tomb.floors[3].defenders[1];reserve.mana=1;
    g.tomb.heroes=[{archetype:'squire',hp:100,maxHp:100,sanity:100,floor:3,progress:0,step:0}];
    const manaHeard=stepTomb(g.tomb);api.hud();
    if(reserve.binding!=='saltglass'||reserve.mana!==1||reserve.reserve!==1||!manaHeard.includes('reserve'))failed.push('saltglass production effect');
    if(!/reserve 1/.test(document.getElementById('landingline').textContent))failed.push('reserve counter not named');
    g.buildFloor=4;g.aim=1;click('skeleton');click('crown');click('salt');click('ashcrown');
    const ash=g.tomb.floors[4].defenders[1];ash.hp=1;
    g.tomb.heroes=[{archetype:'squire',hp:100,maxHp:100,sanity:100,floor:4,progress:0,step:0},{archetype:'squire',hp:100,maxHp:100,sanity:100,floor:4,progress:0,step:0}];
    const ashHeard=stepTomb(g.tomb);api.hud();if(ash.binding!=='ashcrown'||ash.hp!==2||ash.lastStand!==1||!ashHeard.includes('ash'))failed.push('shop ashcrown effect');
    if(!document.getElementById('landingline').textContent.includes('shadow lives 1'))failed.push('shadow-life counter');
    g.buildFloor=3;g.aim=2;click('hexer');scarLanding(g.tomb.floors[3]);scarLanding(g.tomb.floors[3]);click('studious');
    const scholar=g.tomb.floors[3].defenders[2];scholar.mana=0;g.tomb.heroes=[];
    for(let i=0;i<3;i++)stepTomb(g.tomb);api.hud();if(scholar.mana!==0||!document.getElementById('landingline').textContent.includes('mana in 1 step'))failed.push('studious early recovery/countdown');
    const studyHeard=stepTomb(g.tomb);api.hud();if(scholar.mana!==1||scholar.discipline!=='studious'||!studyHeard.includes('study'))failed.push('studious production recovery');
    // 2.40: Thornsalt, Keening, veteran rank II and the three new traps, through the real shop.
    g.tomb.bank={bones:30,ichor:30,relics:30,shards:30};
    g.buildFloor=1;click('skeleton');g.aim=g.tomb.floors[1].defenders.length-1;click('whet');click('salt');click('thornsalt');
    const thorny=g.tomb.floors[1].defenders[g.aim];if(thorny.binding!=='thornsalt'||thorny.thorns!==3)failed.push('shop thornsalt');
    g.buildFloor=6;click('banshee');g.aim=g.tomb.floors[6].defenders.length-1;scarLanding(g.tomb.floors[6]);scarLanding(g.tomb.floors[6]);click('keening');
    const singer=g.tomb.floors[6].defenders[g.aim];if(singer.discipline!=='keening'||singer.keen!==1)failed.push('shop keening');
    g.aim=0;api.hud();if(!/veteran II · 4 scars, III at 7/.test(document.getElementById('landingline').textContent))failed.push('rank II not named: '+document.getElementById('landingline').textContent);
    g.tomb.heroes=[{archetype:'squire',hp:100,maxHp:100,sanity:100,floor:1,progress:0,step:0},{archetype:'squire',hp:100,maxHp:100,sanity:100,floor:6,progress:0,step:0}];
    const branchHeard=stepTomb(g.tomb);if(!branchHeard.includes('thorn')||!branchHeard.includes('keen')||thorny.thorns!==2||singer.keen!==0)failed.push('thornsalt/keening production combat');
    g.tomb.heroes=[];g.buildFloor=5;g.aim=0;click('cage');click('stone');click('blades');api.hud();
    const trapLine=document.getElementById('landingline').textContent;
    if(!/cage set/.test(trapLine)||!/stone hung/.test(trapLine)||!/blades 4/.test(trapLine))failed.push('traps not set or named: '+trapLine);
    if(!document.querySelector('[data-buy="cage"]').disabled)failed.push('second cage offered');
    const {EFFECTS,flare}=await import('./stair-effects.js');
    const sources=[ember,reserve,ash,scholar,thorny,singer];
    if(EFFECTS.some(id=>!sources.some(d=>(d.flares||[]).some(e=>e.kind===id))))failed.push('production flash signal missing');
    // Reemit the same production signal to inspect every atlas row on one frame.
    for(const id of EFFECTS)flare(id==='study'?scholar:id==='ash'?ash:id==='reserve'?reserve:id==='thorn'?thorny:id==='keen'?singer:ember,id);
    const {RECIPES}=await import('./crafting.js'),{DISCIPLINES}=await import('./training.js'),badgeCount=Object.keys(RECIPES).length+Object.keys(DISCIPLINES).length;
    const shaft=document.getElementById('shaft'),ctx=shaft.getContext('2d'),draw=ctx.drawImage;
    const badgeCells=[],flashRows=[],flashFrames=[],torchFrames=[];
    try {
      ctx.drawImage=function(img,...args){if(img.width===badgeCount*12&&img.height===12)badgeCells.push(args[0]);if(img.width===64&&img.height===EFFECTS.length*16){flashFrames.push(args[0]);flashRows.push(args[1]);}if(img.width===64&&img.height===16)torchFrames.push(args[0]);return draw.call(this,img,...args);};
      for(let frame=0;frame<4;frame++){api.drawShaft(performance.now(),16);g.clock+=0.205;}
    } finally { ctx.drawImage=draw; }
    for(const cell of Array.from({length:badgeCount},(_,i)=>i*12))if(!badgeCells.includes(cell))failed.push('craftwork badge not drawn '+cell);
    for(const row of EFFECTS.map((_,i)=>i*16))if(!flashRows.includes(row))failed.push('flash row not drawn '+row);
    for(const frame of [0,16,32,48])if(!flashFrames.includes(frame))failed.push('flash animation frame not drawn '+frame);
    if(new Set(torchFrames).size<2)failed.push('throne flames did not animate');
    // Length ladder in the HUD.
    g.lengths={3:2,4:3,6:1}; g.longest='KITTEN'; api.hud();
    const ladder=document.getElementById('ladder').textContent;
    if(!/KITTEN/.test(ladder)||!/4 of 6/.test(ladder))failed.push('ladder line: '+ladder);
    const wantArt=${missing ? "{'devil-menace':'PNG','stair-remnants':'PNG','stair-bindings':'PNG','stair-flashes':'PNG','throne-flame':'PNG'}" : cascadePng?"{'devil-menace':'DOI','stair-remnants':'QOI','stair-bindings':'PNG','stair-flashes':'PNG','throne-flame':'PNG'}":corruptBrag?"{'devil-menace':'DOI','stair-remnants':'QOI','stair-bindings':'QOI','stair-flashes':'QOI','throne-flame':'QOI'}":"{'devil-menace':'DOI','stair-remnants':'QOI','stair-bindings':'SLD','stair-flashes':'SLD','throne-flame':'TLD'}"};
    for(const [name,want] of Object.entries(wantArt))if(artReceipt[name]!==want)failed.push('art '+name+': '+artReceipt[name]+' want '+want);
    const wantVoice=${missing ? "'WAV/tone'" : "'DOA'"};
    for(const name of ['treasure','task','dive','fall','salvage','veteran'])if(voiceReceipt[name]!==wantVoice)failed.push('voice '+name+': '+voiceReceipt[name]+' want '+wantVoice);
    if(voiceReceipt.reserve!==wantVoice)failed.push('reserve voice '+voiceReceipt.reserve);
    for(const name of ['ward','ash'])if(voiceReceipt[name]!==wantVoice)failed.push('new voice '+name);
    if(voiceReceipt.study!==${missing||cascadePng?"'WAV/tone'":corruptBrag?"'DOA'":"'GLD'"})failed.push('study voice '+voiceReceipt.study);
    if(voiceReceipt.ember!==${missing||corruptGld?"'WAV/tone'":"'GLD'"})failed.push('ember voice '+voiceReceipt.ember);
    // Exercise actual decoded-buffer and WAV playback routes; the Electron output stays muted.
    const playback={buffers:[],wavs:[]},bufferSource=AudioContext.prototype.createBufferSource,audioPlay=HTMLMediaElement.prototype.play;
    try{
      AudioContext.prototype.createBufferSource=function(){const src=bufferSource.call(this),start=src.start;src.start=function(...args){playback.buffers.push({frames:src.buffer.length,rate:src.buffer.sampleRate});return start.apply(src,args);};return src;};
      HTMLMediaElement.prototype.play=function(){playback.wavs.push(this.src);return Promise.resolve();};
      setVoices(false);voices.ember();voices.reserve();voices.ward();voices.ash();voices.study();
    }finally{setVoices(true);AudioContext.prototype.createBufferSource=bufferSource;HTMLMediaElement.prototype.play=audioPlay;}
    if(${missing||corruptGld}?!playback.wavs.some(s=>s.endsWith('/ember.wav')):!playback.buffers.some(b=>b.frames===3520&&b.rate===22050))failed.push('ember playback route');
    if(${missing}?!playback.wavs.some(s=>s.endsWith('/reserve.wav')):!playback.buffers.some(b=>b.frames===6615&&b.rate===22050))failed.push('reserve playback route');
    for(const [name,frames]of [['ward',4410],['ash',6615],['study',5292]])if(${missing}||(name==='study'&&${cascadePng})?!playback.wavs.some(s=>s.endsWith('/'+name+'.wav')):!playback.buffers.some(b=>b.frames===frames&&b.rate===22050))failed.push(name+' playback route');
    const { CIPHER_STATUS, glyphAt } = await import('./cipher.js');
    if (CIPHER_STATUS.vm !== ${missing ? "'absent'" : "'ok'"}) failed.push('cipher vm: ' + CIPHER_STATUS.vm);
    const faces = [0,1,2].map(k => glyphAt(4, k)).join('');
    // A sealed cipher stone on the real floor, drawn by the real renderer.
    g.floor[13][7] = Object.assign(makeLetter('?',0), { cipher: 5, letter: (await import('./cipher-table.js')).CIPHER_OUT[4], rime: 2 });
    g.rev++; api.redraw(performance.now());
    return {failed, cipher: CIPHER_STATUS.vm, faces, art:{...artReceipt}, voices:{...voiceReceipt},playback, ladder, line,
      bindings: {graveplate:{hp:d.hp,edge:d.edge,binding:d.binding},wickglass:{mana:h.mana,maxMana:h.maxMana,binding:h.binding},emberedge:{damage:hitHP-heroB.hp,embers:ember.embers,discipline:ember.discipline},saltglass:{mana:reserve.mana,reserve:reserve.reserve},ashcrown:{hp:ash.hp,lives:ash.lastStand},studious:{mana:scholar.mana},badgeCells},flashRows:[...new Set(flashRows)],flashFrames:[...new Set(flashFrames)],torchFrames:[...new Set(torchFrames)]};
  })()`);
  fs.writeFileSync(path.join(out, missing ? 'deepening_fallback.png' : 'deepening.png'), (await win.webContents.capturePage()).toPNG());
  const stairPNG=await js(`document.getElementById('shaft').toDataURL('image/png').split(',')[1]`);
  fs.writeFileSync(path.join(out,missing?'crafting-stair-fallback.png':'crafting-stair.png'),Buffer.from(stairPNG,'base64'));
  // Close look at the red squares: one row of devils, menace stepping with dryness, from straight above.
  await js(`(async()=>{const api=window.__WW,g=api.game;const {makeLetter}=await import('./thaw.js');
    for(const row of g.floor)row.fill(null);
    'WORDS'.split('').forEach((ch,i)=>g.floor[7][5+i]=Object.assign(makeLetter(ch,0),{devil:true,devilAt:0}));
    'GROW'.split('').forEach((ch,i)=>g.floor[9][5+i]=makeLetter(ch,0));
    g.rev++; const cam=api.view.camera; cam.position.set(0,13,3); cam.lookAt(0,0,0); cam.fov=40; cam.updateProjectionMatrix();
    api.redraw(performance.now());})()`);
  await new Promise(r => setTimeout(r, 400));
  fs.writeFileSync(path.join(out, missing ? 'deepening_devils_fallback.png' : 'deepening_devils.png'), (await win.webContents.capturePage({ x: 260, y: 220, width: 460, height: 360 })).toPNG());
  if (faults.length) result.failed.push(...faults.map(f => 'console: ' + f));
  finish(result.failed.length === 0, result);
}).catch(e => finish(false, e && e.stack || String(e)));

