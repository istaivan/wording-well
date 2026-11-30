// Long-session balance sampler. Plays the production well.js headless, through the
// same move functions the page calls, and reports what a long run actually clears.
//   node tools/balance_sampler.mjs [--runs 6] [--drops 400] [--bot speller|monkey] [--json out.json]
//        [--grace 0|2] [--no-growth] [--no-carves]
// The speller looks one stone ahead: every wall, column and turn, dropped, then read
// for the words it would make. It is a floor for a human who aims, not a ceiling.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createGame, spawn, rotate, softDrop, commit, cellPlace, fits, scoreFloor, scoreParkedWalls } from '../live/well.js';
import { pendingWagers, chooseWager } from '../live/word-wagers.js';
import { findWords } from '../live/words.js';
import { playableWord } from '../live/word-policy.js';
import { RULES } from '../live/rules.js';
import { WALL_H } from '../live/geom.js';
import { buyDefender, buyTrap } from '../live/tomb.js';
import { JOBS } from '../live/language-jobs.js';
import { createSpellingState } from '../live/spelling.js';
import { createChoiceMatcher } from '../live/multichance.js';

const arg = (name, fallback) => {
  const i = process.argv.indexOf('--' + name);
  return i > 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : fallback;
};
const flag = name => process.argv.includes('--' + name);

export function loadDict(policy = playableWord) {
  const raw = new Set(fs.readFileSync(new URL('../live/assets/lexicon/words.js', import.meta.url), 'utf8')
    .split(/\r?\n/).map(w => w.trim().toUpperCase()).filter(w => policy(w)));
  // The Old English supplement the page also merges (1.52).
  for (const line of fs.readFileSync(new URL('../live/assets/lexicon/old-english.js', import.meta.url), 'utf8').split(/\r?\n/)) {
    const w = line.trim().toUpperCase();
    if (w && !w.startsWith('//') && policy(w)) raw.add(w);
  }
  return { has: w => raw.has(String(w).toUpperCase()), matchChoices:createChoiceMatcher(()=>raw), gloss: () => '', size: raw.size, total: raw.size };
}

function rngOf(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; };
}

// Where each cell of the piece would rest after it falls from this spot.
function landing(g, piece) {
  const saved = { row: piece.row };
  const probe = { ...g, piece };
  while (softDrop(probe)) { /* falls until blocked */ }
  const cells = [];
  for (const c of piece.cells) {
    const place = cellPlace(piece, c);
    if (!place || place.row < 0) continue;
    if (place.row < WALL_H) cells.push({ wall: place.wall, col: place.col, row: place.row, letter: c.letter, rime:c.rime|0,devil:!!c.devil,ice:!!c.ice });
    else {
      const fc = RULES.floorOf(place.wall, place.col, place.row - WALL_H);
      if (fc) cells.push({ x: fc.x, z: fc.z, letter: c.letter, carved: c.carved || '',rime:c.rime|0,devil:!!c.devil,ice:!!c.ice });
    }
  }
  piece.row = saved.row;
  return cells;
}

// Words the floor would show with these letters set down, longest weighed most.
function worth(g, cells) {
  const floor = g.floor.map(row => row.slice());
  let onFloor = 0, near = 0, wallRows = 0;
  for (const c of cells) {
    if (c.x == null) { wallRows += WALL_H - c.row; continue; }
    if (floor[c.z][c.x]) continue;
    floor[c.z][c.x] = { letter: c.letter, rime: 0 };
    onFloor++;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = g.floor[c.z + dz] && g.floor[c.z + dz][c.x + dx];
      if (n && n.letter) near++;
    }
  }
  let value = 0;
  // A carved stem read in order with its rest's squares open: what a player aims for.
  const stem = cells.filter(c => c.carved && c.x != null);
  const carvedWord = stem.length ? stem[0].carved : '';
  if (stem.length >= 2 && carvedWord) {
    for (const [dx, dz] of [[1, 0], [0, 1]]) {
      const line = stem.slice().sort((a, b) => (a.x - b.x) * dx + (a.z - b.z) * dz);
      const straight = line.every((c, i) => !i || (c.x === line[i - 1].x + dx && c.z === line[i - 1].z + dz));
      const reads = line.map(c => c.letter).join('') === carvedWord.slice(0, line.length);
      if (!straight || !reads) continue;
      const end = line[line.length - 1];
      let open = true;
      for (let k = 1; k <= carvedWord.length - line.length; k++) {
        const x = end.x + dx * k, z = end.z + dz * k;
        if (!floor[z] || x < 0 || x >= floor.length || floor[z][x]) { open = false; break; }
      }
      if (open) { value += 400; if (process.env.CARVE_DEBUG) worth.openStem = true; }
    }
  }
  // 2.40: only the rows and columns of the new stones can hold a hit through them.
  const placed = cells.filter(c => c.x != null);
  const only = { rows: new Set(placed.map(c => c.z)), cols: new Set(placed.map(c => c.x)) };
  for (const h of findWords(floor, g.dict, 2, worth.fullScan ? null : only)) {
    if (!h.cells.some(k => cells.some(c => c.x === k.x && c.z === k.z))) continue;
    value += h.word.length * h.word.length * 10;
  }
  return value + near * 2 + onFloor - wallRows * 3;
}

export function cloneGame(g) {
  const { dict, rng, spelling, ...data } = g;
  const copy = structuredClone(data);
  copy.dict = dict; copy.rng = rng.clone(); copy.spelling = createSpellingState();
  copy.spelling.serial = spelling.serial;
  // Preserve locks waited and cell identities across every cloned grid.
  for (const [old, grid] of [[g.floor, copy.floor], ...g.walls.map((w, i) => [w, copy.walls[i]])]) {
    const seen = spelling.grids.get(old);
    if (seen) copy.spelling.grids.set(grid, new Map(seen));
    const held = spelling.heldBy.get(old);
    if (held) copy.spelling.heldBy.set(grid, structuredClone(held));
    old.forEach((row, z) => row.forEach((cell, x) => {
      if (cell && spelling.ids.has(cell)) copy.spelling.ids.set(grid[z][x], spelling.ids.get(cell));
    }));
  }
  return copy;
}

// Reward a new letter that advances an already carved word along an unblocked
// straight span. This is an optional bot hint; the production resolver decides clears.
function addCarvedSpans(spans,floor,x,z,anchor){
  const word=anchor?.carved;
  if(!word||word.length<5||anchor.rime||anchor.coffin||anchor.plug)return;
  for(let at=0;at<word.length;at++)if(word[at]===anchor.letter)for(const [dx,dz]of [[1,0],[0,1]]){
    const sx=x-at*dx,sz=z-at*dz,key=JSON.stringify([word,sx,sz,dx,dz]);
    if(spans.has(key))continue;
    let matches=0,open=true;const empty=[];
    for(let k=0;k<word.length;k++){
      const px=sx+k*dx,pz=sz+k*dz;
      if(!floor[pz]||px<0||px>=floor[pz].length){open=false;break;}
      const c=floor[pz][px];
      if(!c){empty.push([px+','+pz,word[k]]);continue;}
      if(c.rime||c.coffin||c.plug||(c.letter!==word[k]&&c.letter!=='?')){open=false;break;}
      matches++;
    }
    if(open)spans.set(key,{length:word.length,matches,empty});
  }
}
// Compile the stationary floor once per search, deduplicating shared word spans.
export function compileCarvings(g){
  const spans=new Map();
  g.floor.forEach((row,z)=>row.forEach((c,x)=>{if(c?.carved)addCarvedSpans(spans,g.floor,x,z,c);}));
  return spans;
}
export function carvedProgress(g,cells,known=compileCarvings(g)){
  const placed=new Map(),spans=new Map(known);
  for(const c of cells)if(c.x!=null&&!g.floor[c.z][c.x]&&!placed.has(c.x+','+c.z)){
    const cell={letter:c.letter,carved:c.carved||'',rime:c.rime|0};placed.set(c.x+','+c.z,cell);
    if(cell.carved)addCarvedSpans(spans,g.floor,c.x,c.z,cell);
  }
  let best=0;
  for(const span of spans.values()){
    let added=0,open=true;
    for(const [key,ch]of span.empty){const c=placed.get(key);if(!c)continue;if(c.rime||(c.letter!==ch&&c.letter!=='?')){open=false;break;}added++;}
    const matches=span.matches+added;
    if(open&&added&&matches>=2)best=Math.max(best,matches*matches*12+(matches===span.length?450:0));
  }
  return best;
}

export function choose(g, bot, rng, opts={}) {
  const beam=opts.beam??4;
  if(!Number.isInteger(beam)||beam<1||beam>8)throw Error('Planner beam must be an integer from 1 to 8');
  const piece = g.piece;
  const revision = g.rev;
  const start = { wall: piece.wall, col: piece.col, row: piece.row, cells: piece.cells };
  let best = null;
  const options = [];
  for (let turn = 0; turn < 4; turn++) {
    for (let wall = 0; wall < 4; wall++) {
      for (let col = -3; col < 15; col++) {
        piece.wall = wall; piece.col = col; piece.row = 0;
        if (!fits(g, piece)) continue;
        options.push({ turn, wall, col, cells: piece.cells });
      }
    }
    piece.wall = start.wall; piece.col = start.col; piece.row = start.row;
    if (!rotate(g, 1)) break;
  }
  piece.cells = start.cells; piece.wall = start.wall; piece.col = start.col; piece.row = start.row;
  g.rev = revision;
  if (!options.length) return null;
  if (bot === 'monkey') return options[Math.floor(rng() * options.length)];
  let completes = 0;
  const ranked = [];
  const target = piece.cells.find(c => c.carved);
  const carvings=opts.carveAware?compileCarvings(g):null;
  for (const o of options) {
    piece.cells = o.cells; piece.wall = o.wall; piece.col = o.col; piece.row = 0;
    const land = landing(g, piece);
    const v = worth(g, land) + (opts.carveAware?carvedProgress(g,land,carvings):0) + rng() * 0.5;
    if (process.env.CARVE_DEBUG && target) {
      const floor = g.floor.map(r => r.slice());
      for (const c of land) if (c.x != null && !floor[c.z][c.x]) floor[c.z][c.x] = { letter: c.letter };
      if (findWords(floor, g.dict).some(h => h.word === target.carved)) completes++;
    }
    if (!best || v > best.v) best = { ...o, v };
    if (bot === 'planner') ranked.push({ ...o, v, landingKey:JSON.stringify(land.map(c=>JSON.stringify(c)).sort()) });
  }
  piece.cells = start.cells; piece.wall = start.wall; piece.col = start.col; piece.row = start.row;
  g.rev = revision;
  if (bot === 'planner') {
    // A bounded beam: resolve four plausible placements using production commit,
    // then aim the visible next stone on the resulting board. Never read a third stone.
    best = null;
    const seen=new Set();
    const candidates=ranked.sort((a,b)=>b.v-a.v).filter(o=>{if(!opts.unique)return true;if(seen.has(o.landingKey))return false;seen.add(o.landingKey);return true;}).slice(0,beam);
    for (const o of candidates) {
      const trial = cloneGame(g);
      Object.assign(trial.piece, { cells: structuredClone(o.cells), wall: o.wall, col: o.col, row: 0 });
      while (softDrop(trial)) {}
      commit(trial);
      const cleared = (trial.lastWords || []).reduce((n, w) => n + w.length * w.length * 10, 0);
      const next = !trial.over && trial.piece ? choose(trial, 'speller', () => 0,opts) : null;
      const v = cleared + o.v * 0.15 + (next ? next.v * 0.8 : -100000);
      if (!best || v > best.v) best = { ...o, v };
    }
  }
  if (process.env.CARVE_DEBUG && target) console.log('   options', options.length, 'completing', completes, 'best', best && best.v.toFixed(0));
  return best;
}

// The shopkeeper: spend what the well paid on the thinnest landing, strongest first.
function keepStair(g) {
  const order = ['knight', 'warden', 'ghoul', 'wight', 'skeleton', 'hound', 'rat'];
  let bought = 0;
  for (let guard = 0; guard < 12; guard++) {
    const floors = g.tomb.floors.map((fl, i) => ({ fl, i })).filter(f => f.i > 0 && f.fl.defenders.length < (f.fl.cap || 3));
    if (!floors.length) break;
    floors.sort((a, b) => a.fl.defenders.length - b.fl.defenders.length || a.i - b.i);
    const at = floors[0].i;
    const type = order.find(k => buyDefender(g.tomb, at, k, g.tallies));
    if (!type) { if (!buyTrap(g.tomb, at)) break; }
    bought++;
  }
  return bought;
}

export function setFullScan(on) { worth.fullScan = !!on; }

export function sampleRun(dict, seed, opts = {}) {
  const g = createGame(dict, seed, null, { fairFill: opts.fairFill, multichance:opts.multichance });
  if(opts.wagerMode)g.wagers.mode=opts.wagerMode;
  if(opts.askMin)g.wagers.askMin=opts.askMin;
  if(opts.reachRank===false)g.reachRank=false;
  if (opts.grace != null) g.shortGrace = opts.grace;
  if (opts.growth === false) g.growth = false;
  if (opts.carves === false) g.carves = false;
  if (opts.hold === false) g.shortHold = false;
  if (opts.ladder === false) g.ladderPay = false;
  if (opts.levelBy) g.levelBy = opts.levelBy;
  if (opts.crowd != null) g.crowd = opts.crowd;
  if (opts.carveEvery) g.carveEvery = opts.carveEvery;
  const rng = rngOf(seed ^ 0x9e3779b9);
  const lengths = {};
  let lines = 0, words = 0, drops = 0, carvedHits = 0, dry = 0, maxDry = 0; const prompts = { batches: 0, words: 0, byLength: {} }; const words3 = [], wordsLong = [], clearDrops = [], droughts = [];
  spawn(g);
  const maxDrops = opts.drops || 400;
  while (!g.over && drops < maxDrops && g.piece) {
    worth.openStem = false;
    const carvedNow = g.piece.cells.filter(c => c.carved).map(c => c.letter).join('');
    const pick = choose(g, opts.bot || 'speller', rng,opts);
    if (process.env.CARVE_DEBUG && carvedNow) console.log('drop', drops, 'carved', carvedNow, 'of', g.piece.cells.find(c=>c.carved).carved, 'rest', g.carve && g.carve.rest, 'bestV', pick && pick.v && pick.v.toFixed(0));
    if (!pick) break;
    g.piece.cells = pick.cells; g.piece.wall = pick.wall; g.piece.col = pick.col; g.piece.row = 0;
    while (softDrop(g)) { /* the stone falls */ }
    const before = g.wordsCleared, beforeMsg = g.message;
    const scoreBefore = g.score;
    commit(g);
    drops++;
    // Ask mode: count each four-second dialog, then answer it as the clock would (collect).
    const asked = pendingWagers(g);
    if (asked.length) {
      prompts.batches++; prompts.words += asked.length;
      for (const r of asked) { prompts.byLength[r.word.length] = (prompts.byLength[r.word.length] || 0) + 1; chooseWager(g, r.id, false); }
      g.wagers.settling = true; try { scoreFloor(g); scoreParkedWalls(g); } finally { g.wagers.settling = false; }
    }
    if (opts.progress && drops % 25 === 0) opts.progress({ seed, drops, words: g.wordsCleared });
    if (opts.shop !== false) keepStair(g);
    if (process.env.CARVE_DEBUG && (g.lastWords||[]).length) console.log('   cleared', g.lastWords.join(','));
    for (const w of (g.lastWords || [])) { lengths[w.length] = (lengths[w.length] || 0) + 1; if (w.length >= 5 && g.theme && g.theme.words.includes(w)) carvedHits++; if (w.length === 3) words3.push(w); else wordsLong.push(w); }
    words += g.wordsCleared - before;
    if (g.wordsCleared > before) { clearDrops.push(drops); droughts.push(dry); dry = 0; } else { dry++; maxDry = Math.max(maxDry, dry); }
    lines += g.gainLines || 0;
    g.gainLines = 0;
    void beforeMsg; void scoreBefore;
  }
  return {
    seed, drops, over: g.over || 'cap', level: g.level, score: g.score, words, lines, lengths, maxDry, finalDry: dry, clearDrops, droughts,
    bank: { ...g.tomb.bank }, heroes: g.tomb.wave, salvaged: g.tomb.salvaged | 0,
    veterans: g.tomb.floors.reduce((n, fl) => n + fl.defenders.filter(d => d.vet).length, 0), longest: g.longest || '', longTheme: carvedHits, words3, wordsLong, prompts,
  };
}

export function summarize(runs) {
  const lengths = {};
  let words = 0;
  for (const r of runs) for (const [k, n] of Object.entries(r.lengths)) { lengths[k] = (lengths[k] || 0) + n; words += n; }
  const share = Object.fromEntries(Object.entries(lengths).map(([k, n]) => [k, +(n / Math.max(1, words)).toFixed(3)]));
  const mean = Object.entries(lengths).reduce((s, [k, n]) => s + k * n, 0) / Math.max(1, words);
  const avg = key => +(runs.reduce((s, r) => s + r[key], 0) / Math.max(1, runs.length)).toFixed(1);
  return {
    runs: runs.length, words, meanLength: +mean.toFixed(2), share,
    twoShare:share[2]||0,threeShare: share[3] || 0, fourPlusShare: +Object.entries(lengths).filter(([n])=>+n>=4).reduce((total,[,count])=>total+count/Math.max(1,words),0).toFixed(3),
    longTheme: avg('longTheme'), salvaged: avg('salvaged'), veterans: avg('veterans'), drops: avg('drops'), level: avg('level'), score: avg('score'), lines: avg('lines'),
    ended: runs.reduce((m, r) => (m[r.over] = (m[r.over] || 0) + 1, m), {}),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // --policy tools/word-policy-1_23.js samples an older word list under the same harness.
  const policy = arg('policy') ? (await import(pathToFileURL(arg('policy')).href)).playableWord : playableWord;
  const dict = loadDict(policy);
  const runs = [];
  // --patience n3,g3,g4: locks a non-growing three, a growing three and a growing four wait.
  if (arg('patience')) {
    const [n3, g3, g4] = arg('patience').split(',').map(Number);
    JOBS.patience = (length, waited, full, grows) => +(full !== 0 || length >= 5 ||
      (length === 4 ? (!grows || waited >= g4) : waited >= (grows ? g3 : n3)));
  }
  const n = +arg('runs', 6), drops = +arg('drops', 400), bot = arg('bot', 'speller');
  const beam=+arg('beam',4),unique=flag('unique'),carveAware=flag('carve-aware');
  if (!['speller', 'monkey', 'planner'].includes(bot)) throw Error('Unknown bot: ' + bot);
  const grace = arg('grace', null);
  const t0 = Date.now();
  const status = new URL('./_perf/SWEEP_STATUS.txt', import.meta.url);
  for (let i = 0; i < n; i++) {
    runs.push(sampleRun(dict, 1009 + i * 7919, {
      drops, bot, beam, unique, carveAware, grace: grace == null ? null : +grace, growth: !flag('no-growth'), carves: !flag('no-carves'),
      hold: !flag('no-hold'), ladder: !flag('no-ladder'), levelBy: flag('level-words') ? 'words' : null,
      progress: p => fs.writeFileSync(status, new Date().toISOString() + ' BALANCE ' + bot + ' run ' + (i + 1) + '/' + n + ' ' + JSON.stringify(p)),
    }));
    // Each completed run survives a later process loss.
    if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify({ bot, beam, unique, carveAware, complete: false, runs }, null, 2));
  }
  const out = { bot, beam, unique, carveAware, complete: true, drops, grace, growth: !flag('no-growth'), carves: !flag('no-carves'), summary: summarize(runs), runs, seconds: (Date.now() - t0) / 1000 };
  if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify(out, null, 2));
  console.log('BALANCE ' + JSON.stringify(out.summary) + ' in ' + out.seconds + 's');
  fs.writeFileSync(status, 'BALANCE-OK ' + bot + ' ' + out.seconds + 's');
}
