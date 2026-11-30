// Deck probe: every card fits the glass or scrolls, and X X wipes the twenty.
// One owner, one deadline, silent audio, isolated saves, always closes its window.
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'tools', '_perf'); fs.mkdirSync(out, { recursive: true });
const profile = path.join(app.getPath('temp'), 'ww-deck-probe');
fs.mkdirSync(profile, { recursive: true });
app.setPath('appData', profile); app.setPath('userData', profile);
app.commandLine.appendSwitch('mute-audio'); app.commandLine.appendSwitch('disable-audio-output');
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');
app.commandLine.appendSwitch('force-device-scale-factor', '1');
let win, server, ended = false;
function finish(ok, data) {
  if (ended) return; ended = true;
  console.log(ok ? 'PROBE-OK ' + JSON.stringify(data) : 'PROBE-FAIL ' + (typeof data === 'string' ? data : JSON.stringify(data)));
  fs.writeFileSync(path.join(out, 'deck.json'), JSON.stringify({ ok, data }, null, 2));
  if (win && !win.isDestroyed()) win.destroy();
  if (server) server.close();
  app.exit(ok ? 0 : 1);
}
setTimeout(() => finish(false, '50 second deadline'), 50000);
app.whenReady().then(async () => {
  const base = process.env.WW_WEB_ROOT || path.join(root, 'live');
  const mime = { '.js':'text/javascript', '.html':'text/html', '.css':'text/css', '.json':'application/json', '.png':'image/png', '.wasm':'application/wasm', '.wav':'audio/wav', '.ttf':'font/ttf' };
  server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const name = decodeURIComponent(url.pathname).replace(/^\//, '') || 'index.html';
    const file = path.resolve(base, name);
    if (!file.startsWith(path.resolve(base) + path.sep)) { res.writeHead(404); res.end(); return; }
    fs.readFile(file, (err, body) => { res.writeHead(err ? 404 : 200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' }); res.end(err ? '' : body); });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  win = new BrowserWindow({ width: 1024, height: 600, useContentSize: true, show: false, webPreferences: { backgroundThrottling: false, offscreen: true } });
  win.webContents.setAudioMuted(true);
  const faults = [];
  win.webContents.on('console-message', d => { if (d.level === 'error' && !/404|ERR_FILE_NOT_FOUND|Failed to load resource/.test(d.message)) faults.push(d.message); });
  await win.webContents.session.clearStorageData();
  await win.loadURL('http://127.0.0.1:' + server.address().port + '/?probe=1');
  const js = e => win.webContents.executeJavaScript(e);
  const end = Date.now() + 20000;
  while (!(await js('!!window.__WW')) && Date.now() < end) await new Promise(r => setTimeout(r, 100));
  if (!(await js('!!window.__WW'))) return finish(false, 'page never booted');
  const result = await js(`(async()=>{
    const failed=[], cards=[...document.querySelectorAll('.card')], rows=[];
    const key=(code)=>document.dispatchEvent(new KeyboardEvent('keydown',{code,key:code,bubbles:true,cancelable:true}));
    const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    for(let i=0;i<cards.length;i++){
      document.getElementById('prev').click();
      // walk to card i with the same buttons a player uses
      while(!cards[i].classList.contains('on')) document.getElementById('nextc').click();
      await frame();
      const c=cards[i], r=c.getBoundingClientRect(), st=getComputedStyle(c);
      const tall=c.scrollHeight>c.clientHeight+1;
      const row={i,title:(c.querySelector('h2')||{}).textContent||c.className,top:Math.round(r.top),bottom:Math.round(r.bottom),scrollH:c.scrollHeight,clientH:c.clientHeight,overflowY:st.overflowY};
      if(r.top<-1||r.bottom>innerHeight+1)failed.push('card '+i+' clipped by the glass');
      if(tall&&!/auto|scroll/.test(st.overflowY))failed.push('card '+i+' is tall with no scroll');
      if(tall){c.scrollTop=0;key('ArrowDown');await frame();row.arrowDown=c.scrollTop;if(c.scrollTop<=0)failed.push('card '+i+' ignores Down');key('End');await frame();if(c.scrollTop+c.clientHeight<c.scrollHeight-2)failed.push('card '+i+' End does not reach the foot');key('Home');}
      rows.push(row);
    }
    const how=rows.find(r=>r.title==='How to play');
    if(!how)failed.push('no How to play card');
    else if(!(how.scrollH>how.clientH&&how.arrowDown>0))failed.push('How to play does not scroll at 1024x600');
    // The twenty: seed a hall and a best, then X once (asks) and X twice (wipes).
    localStorage.setItem('wording-well-hall',JSON.stringify([{name:'AAA',score:900,seq:1},{name:'BBB',score:500,seq:2}]));
    localStorage.setItem('wording-well-best','900');
    document.getElementById('names').click();await frame();
    const hall=document.getElementById('hall-card');
    if(!hall.classList.contains('on'))failed.push('The twenty did not open');
    const {readHall}=await import('./deeds.js');
    key('KeyX');
    const asked=document.getElementById('hall-note').textContent;
    if(readHall().length!==2)failed.push('one X wiped the stone');
    if(!/again/.test(asked))failed.push('one X did not ask');
    key('KeyX');await frame();
    if(readHall().length!==0)failed.push('X X did not wipe the twenty');
    if(localStorage.getItem('wording-well-best')!=='0')failed.push('X X did not wipe the best');
    if(document.getElementById('best').textContent!=='0')failed.push('best on the glass not wiped');
    const empty=[...document.querySelectorAll('#hall-roll li')].every(li=>li.classList.contains('hall-empty'));
    if(!empty)failed.push('hall roll still carved');
    // X on another card must do nothing.
    localStorage.setItem('wording-well-hall',JSON.stringify([{name:'CCC',score:300,seq:1}]));
    document.getElementById('nextc').click();await frame();key('KeyX');key('KeyX');
    if(readHall().length!==1)failed.push('X wiped from a card that is not the twenty');
    // The button asks twice too.
    document.getElementById('names').click();await frame();
    document.getElementById('hall-wipe').click();document.getElementById('hall-wipe').click();
    if(readHall().length!==0)failed.push('the wipe button did not wipe');
    // Tutorial coverage (1.48): every concept added since the splash was last touched is taught.
    const deckText=[...document.querySelectorAll('#deck .card')].map(c=>c.textContent).join(' ').toLowerCase();
    for(const term of ['carved','cipher','veteran','remnant','parcel','task','everyday','four seconds','twenty-eight letters','x twice','longest','the fallen','words grow','graveplate','wickglass','six mana','each defender bears one binding','emberedge','saltglass','vigilant','reserve mana','ashcrown','studious','pips','flashes'])
      if(!deckText.includes(term))failed.push('deck never teaches: '+term);
    for(const id of ['grow','carve','cipher','parcel','fallen','bindings','training','chance']){
      const card=document.querySelector('.card.demo[data-demo="'+id+'"]');
      if(!card){failed.push('no demo card '+id);continue;}
      while(!card.classList.contains('on'))document.getElementById('nextc').click();
      await new Promise(r=>setTimeout(r,250));
      const c=card.querySelector('canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      let lit=0;for(let i=0;i<d.length;i+=16)if(d[i]+d[i+1]+d[i+2]>300)lit++;
      if(lit<50)failed.push('demo '+id+' paints nothing');
    }
    // Pause and end panels are capped to the glass.
    for(const id of ['pause','end']){const d=document.querySelector('#'+id+' > div');const s=getComputedStyle(d);if(!/auto|scroll/.test(s.overflowY))failed.push(id+' panel cannot scroll');}
    return {failed,rows,asked};
  })()`);
  const shot = await win.webContents.capturePage();
  fs.writeFileSync(path.join(out, 'deck_hall.png'), shot.toPNG());
  await js(`(()=>{const cards=[...document.querySelectorAll('.card')];const i=cards.findIndex(c=>(c.querySelector('h2')||{}).textContent==='How to play');while(!cards[i].classList.contains('on'))document.getElementById('nextc').click();})()`);
  await new Promise(r => setTimeout(r, 300));
  fs.writeFileSync(path.join(out, 'deck_howto.png'), (await win.webContents.capturePage()).toPNG());
  if (faults.length) result.failed.push(...faults.map(f => 'console: ' + f));
  finish(result.failed.length === 0, result);
}).catch(e => finish(false, e && e.stack || String(e)));
