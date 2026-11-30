// The well. Stones fall down the walls, then onto the floor.
// A stone may hang across one corner. Each cell belongs to the wall it has
// entered. On the floor, each cell slides inward from its own wall, and the
// whole stone stops when any cell is blocked. Two cells on one square leave one.
// Spelling peels rime, cracks plugs, and feeds the shaft.
// Tip slides only loose letters. Seals, plugs and coffin pins stay.

import { FLOOR, WALL_H } from "./geom.js";
import { RULES } from "./rules.js";
import { SHAPES, rotateCells, pullShape } from "./pieces.js";
import { bindRound, letterFrom, noteTheme } from "./rounds.js";
import { slide, resolve, tickCoffin, layCoffin, intrude, makeLetter, makePlug, quarterTurn, resolveWall, turnWall, slideRect } from "./thaw.js";
import { clearNotice } from "./words.js";
import { createSpellingState, chooseWords } from './spelling.js';
import { JOBS } from './language-jobs.js';
import { enrichLetters, dryDrops, RELEASE_AFTER } from './fair-fill.js';
import { addChance, alternateBonus, noteReveals } from './multichance.js';
import {createWagers,wordDecision,wagerBonus,settleWagers} from './word-wagers.js';
import { cipherLetter, CIPHER_COUNT, CIPHER_LAYERS } from './cipher.js';

function spellingPolicy(g) {
  if (g.shortGrace === 0) return undefined; // Explicit classic fixtures and compatibility.
  const growth = g.growth === false ? null : { dict: g.dict, hold: g.shortHold !== false && !(g.fairFill !== false && dryDrops(g) >= RELEASE_AFTER), theme: g.theme ? g.theme.words : [], crowd: g.crowd,decide:(hit,grid,drops,grows)=>wordDecision(g,hit,grid,drops+ +(g.evaluatingDrop||false),grows) };
  return (hits, grid, lines) => chooseWords(hits, grid, lines, g.spelling, g.drops, g.shortGrace, growth);
}
import { rewardForWords, mergeBank, stepTomb, spawnHero, hexHeroes, createTomb } from "./tomb.js";
import { createMarks, noteTallies } from "./tallies.js";
import { createBoard, weigh, kindsUnder, keepsakeRelics, collectParcels, noteBoardClears } from "./bonuses.js";
import { noteClear } from "./deeds.js";
import { armMode, sticksOut, noteClearRim, honeySpan, devilsDue, devilMenace, devilScore, payOf, vesselPay, iceDue, ICE_CHANCE, wallDevils, thawWalls, thawPay, dryDevilChance, noteClearClock } from "./rim.js";

const KICKS = [
  { x: 0, y: 0 }, { x: -1, y: 0 }, { x: 1, y: 0 }, { x: 0, y: -1 },
  { x: -2, y: 0 }, { x: 2, y: 0 }, { x: -1, y: -1 },
];

const MAGIC = new Set([
  "STONE", "BONES", "GRAVE", "CRYPT", "SHADE", "BLOOD", "GHOST", "CURSE",
  "SKULL", "DEMON", "THRONE", "RELIC", "CROWN", "ABYSS", "WRAITH", "COFFIN",
]);

function rngOf(seed, allowZero = false) {
  let s = seed >>> 0;
  if (!s && !allowZero) s = 1;
  const draw = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  // A sampler branch owns its random stream; looking ahead must not consume the run's.
  draw.clone = () => rngOf(s, true);
  return draw;
}

export function createGame(dict, seed = 0x574f5244, opening = null, options = {}) {
  const rng = rngOf(seed);
  const g = {
    dict,
    spelling: createSpellingState(),
    shortGrace: 2,
    rng,
    bagSeed: seed >>> 0,
    fairFill: options.fairFill !== false,
    multichance: options.multichance !== false,
    lastWordDrop: 0,
    wagers:createWagers(),
    level: 1,
    score: 0,
    wordsCleared: 0,
    down: 2,
    wallDown: [2, 2, 2, 2],
    chosenWall: -1,
    doubleNext: false,
    walls: Array.from({ length: 4 }, () => Array.from({ length: WALL_H }, () => Array(FLOOR).fill(null))),
    floor: Array.from({ length: FLOOR }, () => Array(FLOOR).fill(null)),
    board: opening ? opening.board : createBoard(),
    wallLock: [0, 0, 0, 0],
    piece: null,
    next: null,
    drops: 0,
    over: null,
    message: "Spell beside the rime.",
    rev: 1,
    tomb: createTomb(),
    marks: createMarks(),
    tallies: {},
    aim: 0,
    buildFloor: 1,
    noLock: 0,
    rush: false,
    clock: 0,
  };
  armMode(g, "open");
  g.buildFloor = g.tomb.floors.length - 1;
  if(opening){
    const starting=[makeLetter('C',1),makeLetter('A',1),makeLetter('T',2),makeLetter('E',0),makePlug()];
    opening.stones.forEach(([x,z],i)=>{g.floor[z][x]=starting[i];});
    g.topicOrder=opening.topicOrder.slice();g.topicSeed=opening.topicSeed;g.openingOrdinal=opening.ordinal;
  }else{
    g.floor[12][2] = makeLetter("C", 1);
    g.floor[12][3] = makeLetter("A", 1);
    g.floor[14][7] = makePlug();
    g.floor[8][11] = makeLetter("T", 2);
    g.floor[4][4] = makeLetter("E", 0);
  }
  bindRound(g, false);
  g.next = makePiece(g, pullShape(rng));
  return g;
}

function takeLetter(g) {
  const stepped = letterFrom(g.bagSeed, g.level, g.themeBag || "");
  g.bagSeed = stepped.seed;
  return stepped.letter;
}

function bornRime(g) {
  if (g.level >= 6) return 2;
  if (g.level >= 3) return 1;
  return 0;
}

// Carved words. Now and then a long word of the range arrives in two stones: the stem
// carved along this stone's longest straight run, the rest on the stones after it, in
// reading order. Lay the rest at the open end of the stem and the long word spells.
export const CARVE_EVERY = 4;

// The longest straight run of a shape, as indices into its cells, in reading order.
export function carveRun(cells) {
  let best = [];
  for (const axis of ['x', 'y']) {
    const other = axis === 'x' ? 'y' : 'x';
    const lines = new Map();
    cells.forEach((c, i) => { const k = c[other]; if (!lines.has(k)) lines.set(k, []); lines.get(k).push(i); });
    for (const idx of lines.values()) {
      idx.sort((a, b) => cells[a][axis] - cells[b][axis]);
      let run = [idx[0]];
      for (let j = 1; j < idx.length; j++) {
        if (cells[idx[j]][axis] === cells[idx[j - 1]][axis] + 1) run.push(idx[j]);
        else run = [idx[j]];
        if (run.length > best.length) best = run.slice();
      }
      if (run.length > best.length) best = run.slice();
    }
  }
  return best;
}

// Writes the pending rest of a carved word, or starts a new one. True if this stone is carved.
export function carveStone(g, cells) {
  if (g.carves === false) return false;
  const run = carveRun(cells);
  if (run.length < 2) return false;
  let part = "";
  if (g.carve && g.carve.rest) {
    part = g.carve.rest.slice(0, run.length);
    g.carve.rest = g.carve.rest.slice(part.length);
  } else {
    const pool = ((g.theme && g.theme.words) || []).filter((w) => w.length >= 5);
    if (!pool.length || g.rng() >= 1 / (g.carveEvery || CARVE_EVERY)) return false;
    const word = pool[Math.floor(g.rng() * pool.length)];
    part = word.slice(0, JOBS.stem(word.length, run.length));
    g.carve = { word, rest: word.slice(part.length) };
    (g.carvedOpen ||= []).push(word);
    if (g.carvedOpen.length > 4) g.carvedOpen.shift();
  }
  for (let i = 0; i < part.length; i++) {
    const cell = cells[run[i]];
    cell.letter = part[i];
    cell.carved = g.carve.word;
  }
  if (!g.carve.rest) g.carve = null;
  return true;
}

function makePiece(g, name) {
  const cells = SHAPES[name].map((c, i, arr) => ({
    x: c.x,
    y: c.y,
    letter: takeLetter(g),
    rime: i === arr.length - 1 ? bornRime(g) : 0,
  }));
  if (g.fairFill !== false) enrichLetters(g, cells);
  if (!carveStone(g, cells) && g.rng() < 0.04) {
    cells[0].letter = "?";
    cells[0].rime = 0;
  }
  // A cipher stone: one in thirty from level two, its letter whatever its Malbolge program prints.
  if (g.ciphers !== false && g.level >= 2 && g.rng() < 1 / 30) {
    const host = cells.find((c) => c.letter !== "?" && !c.carved);
    if (host) {
      const p = Math.floor(g.rng() * CIPHER_COUNT);
      host.cipher = p + 1;
      host.letter = cipherLetter(p);
      host.rime = CIPHER_LAYERS;
    }
  }
  const ironChance = devilsDue(g) ? Math.min(0.9, 0.25 + 0.2 * devilMenace(g.floor)) : 0;
  const chance = Math.max(ironChance, dryDevilChance(g));
  if (chance > 0 && g.rng() < chance) {
    const host = cells.find((c) => c.letter !== "?") || cells[0];
    host.devil = true;
  }
  if (iceDue(g) && g.rng() < ICE_CHANCE) {
    const host = cells.find((c) => c.letter !== "?" && !c.devil);
    if (host) host.ice = true;
  }
  addChance(g,cells);
  return { name, wall: 0, col: 2, row: 0, cells };
}

// Column space is unwrapped across one corner. col+x past either end is the
// neighboring wall. A third wall in one stone does not place.
export function cellPlace(piece, c) {
  let wall = piece.wall | 0;
  let col = piece.col + c.x;
  const row = piece.row + c.y;
  if (col >= FLOOR) {
    wall = (wall + 1) % 4;
    col -= FLOOR;
  } else if (col < 0) {
    wall = (wall + 3) % 4;
    col += FLOOR;
  }
  if (col < 0 || col >= FLOOR) return null;
  return { wall, col, row };
}

// Once every cell has crossed a corner, the home wall follows so the stone
// can continue onto the third wall and the fourth.
function absorb(piece) {
  let min = Infinity;
  let max = -Infinity;
  for (const c of piece.cells) {
    const col = piece.col + c.x;
    if (col < min) min = col;
    if (col > max) max = col;
  }
  if (min >= FLOOR) {
    piece.wall = (piece.wall + 1) % 4;
    piece.col -= FLOOR;
  } else if (max < 0) {
    piece.wall = (piece.wall + 3) % 4;
    piece.col += FLOOR;
  }
}

export function onFloor(piece) {
  return piece.cells.some((c) => piece.row + c.y >= WALL_H);
}

export function fits(g, piece) {
  for (const c of piece.cells) {
    const place = cellPlace(piece, c);
    if (!place || place.row < 0) return false;
    if (place.row < WALL_H) {
      if (g.wallLock[place.wall] > 0) return false;
      if (g.walls[place.wall][place.row][place.col]) return false;
    } else {
      const fc = RULES.floorOf(place.wall, place.col, place.row - WALL_H);
      if (!fc || g.floor[fc.z][fc.x]) return false;
    }
  }
  return true;
}

export function spawn(g) {
  if (!g || g.over) return false;
  const piece = g.next || makePiece(g, pullShape(g.rng));
  g.next = makePiece(g, pullShape(g.rng));
  for (let w = 0; w < 4; w++) {
    piece.wall = w;
    for (const col of columnOrder(4)) {
      piece.col = col;
      piece.row = 0;
      if (fits(g, piece)) {
        g.piece = piece;
        g.rev++;
        return true;
      }
    }
  }
  g.piece = null;
  g.over = "well";
  g.rev++;
  return false;
}

// A stone moves and turns until it is rushed with Space, on the walls and on the floor alike.
// (Before 1.49 a stone with any part on the floor refused to translate.)
export function shift(g, dir) {
  const p = g.piece;
  if (!p || g.over || g.rush) return false;
  const saved = { wall: p.wall, col: p.col };
  p.col = saved.col + dir;
  absorb(p);
  if (fits(g, p)) { g.rev++; return true; }
  p.wall = saved.wall;
  p.col = saved.col;
  return false;
}

export function rotate(g, turns = 1) {
  const p = g.piece;
  if (!p || g.over || g.rush) return false;
  let cells = p.cells;
  const n = ((turns % 4) + 4) % 4;
  for (let i = 0; i < n; i++) cells = rotateCells(cells);
  const saved = { wall: p.wall, col: p.col, row: p.row, cells: p.cells };
  for (const k of KICKS) {
    p.cells = cells;
    p.wall = saved.wall;
    p.col = saved.col + k.x;
    p.row = saved.row + k.y;
    absorb(p);
    if (fits(g, p)) { g.rev++; return true; }
  }
  p.cells = saved.cells;
  p.wall = saved.wall;
  p.col = saved.col;
  p.row = saved.row;
  return false;
}

export function softDrop(g) {
  const p = g.piece;
  if (!p || g.over) return false;
  p.row++;
  if (fits(g, p)) { g.rev++; return true; }
  p.row--;
  return false;
}

export function commit(g) {
  lock(g);
}

// Space hurries the stone. The slide stays visible and will not take steering.
export function beginRush(g) {
  if (!g || !g.piece || g.over) return false;
  g.rush = true;
  return true;
}

export function hardDrop(g) {
  if (!g.piece || g.over) return;
  while (softDrop(g)) {}
  lock(g);
}

export function transfer(g, dir) {
  const p = g.piece;
  if (!p || g.over || g.rush) return false;
  const saved = { wall: p.wall, col: p.col };
  const nwall = (p.wall + (dir >= 0 ? 1 : 3)) % 4;
  p.wall = nwall;
  for (const col of columnOrder(saved.col)) {
    p.col = col;
    if (fits(g, p)) { g.rev++; return true; }
  }
  p.wall = saved.wall;
  p.col = saved.col;
  return false;
}

export function tip(g, dir) {
  if (g.over) return;
  g.down = (g.down + (dir >= 0 ? 1 : 3)) % 4;
  slide(g.floor, g.down);
  scoreFloor(g, { slid: true });
  g.rev++;
}

// One quarter of the floor. The cells turn with the vessel, then free stones
// slide toward the new low side. Words and full lines are both read after that.
// It refuses while no red square is on the floor.
export function quarter(g, dir = 1) {
  if (!g || g.over) return false;
  if (!devilMenace(g.floor)) return false;
  quarterTurn(g.floor, dir);
  g.down = (g.down + (dir >= 0 ? 1 : 3)) % 4;
  slide(g.floor, g.down);
  return scoreFloor(g, { slid: true, vessel: true });
}

function plainClearScore(g, result) {
  let s = 0;
  for (const w of result.words) {
    const weighed = weigh(w.raw || w.word, [], { value: RULES.letter, keystoneLive: false, elevated: !!w.elevated });
    const term=RULES.scale(RULES.score(weighed.sum, w.word.length, g.level, 1, 0), weighed.wordFactor);
    w.wagerBonus=wagerBonus(term,w);s += term + alternateBonus(term,w.reveals?.length||0)+w.wagerBonus;
  }
  s += RULES.score(0, 0, g.level, result.words.length, result.fullLines);
  s += devilScore(result);
  if (g.doubleNext) s *= 2;
  return Math.round(s * payOf(g));
}

function addWallScore(g, wall, result, vessel) {
  noteReveals(g,result,wall);
  if (noteBoardClears(g.board, result.chains)) g.toast = 'The floor turns its blessings. Fresh parcels await.';
  if (result.words.length || result.fullLines) noteClearClock(g);
  const part = Math.floor(plainClearScore(g, result) / 5);
  const wins=result.words.flatMap(w=>w.wagerWins||[]),factor=(g.doubleNext?2:1)*payOf(g);
  let base=part*5;const full=plainClearScore(g,result);base=full-wins.reduce((n,w)=>n+(w.bonus||0)*factor,0);let booked=Math.floor(base/5);
  for(const win of wins){base+=(win.bonus||0)*factor;win.paidBonus=Math.floor(base/5)-booked;booked+=win.paidBonus;}
  settleWagers(g,result);
  g.score += part;
  g.gained = (g.gained || 0) + part;
  g.gainWords = (g.gainWords || 0) + result.words.length;
  g.gainLines = (g.gainLines || 0) + result.fullLines;
  if (g.theme && g.theme.words) {
    const hits = result.words.filter((w) => g.theme.words.includes(w.word));
    if (hits.length) {
      const themeFull = Math.round(hits.reduce((n, w) => n + 100 * w.word.length, 0) * (g.pay || 1));
      g.themeBonus = (g.themeBonus || 0) + Math.floor(themeFull / 5);
      g.score += Math.floor(themeFull / 5);
      g.summon = g.theme.mascot || '';
    }
  }
  noteLengths(g, result.words);
  g.wordsCleared += result.words.length;
  g.level = levelOf(g);
  const notice = clearNotice(result.words, result.fullLines, (w) => (g.dict && g.dict.gloss ? g.dict.gloss(w) : ""));
  if (notice) g.message = notice;
  if (vessel) {
    g.vesselBonus = vesselPay(result);
    g.score += g.vesselBonus;
    g.gained = (g.gained || 0) + g.vesselBonus;
    if (result.removed && result.removed.length) {
      g.risen = result.removed.map((c) => ({ flight: "across", wall, col: c.x, row: c.z }));
    }
  }
}

export function scoreParkedWalls(g) {
  if (!g || !g.walls || !g.dict) return false;
  let any = false;
  for (let w = 0; w < 4; w++) {
    const down = g.wallDown ? g.wallDown[w] : 2;
    const result = resolveWall(g.walls[w], g.dict, down, spellingPolicy(g));
    if (!result.words.length && !result.fullLines) continue;
    addWallScore(g, w, result, false);
    any = true;
  }
  if (any) g.rev++;
  return any;
}

// One quarter of one wall. The cells turn, then free stones slide with the new
// pull. It refuses unless a red square sits on that wall. A turn that finds
// any frozen wall thaws every wall, and that thaw pays once.
export function quarterWall(g, wall, dir = 1) {
  if (!g || g.over || !(wall >= 0) || !g.walls[wall]) return false;
  if (!wallDevils(g.walls[wall])) return false;
  const overflow = turnWall(g.walls[wall], dir);
  if (!g.wallDown) g.wallDown = [2, 2, 2, 2];
  g.wallDown[wall] = (g.wallDown[wall] + (dir >= 0 ? 1 : 3)) % 4;
  slideRect(g.walls[wall], g.wallDown[wall]);
  for (const item of overflow) {
    if (sticksOut(g, item.row)) g.over = "well";
  }
  const thawed = thawWalls(g);
  const bonus = thawPay(g.round, thawed);
  let thawLine = "";
  if (bonus) {
    g.score += bonus;
    g.gained = (g.gained || 0) + bonus;
    thawLine = "The walls thaw.";
    g.toast = thawLine;
  }
  if (!g.over) {
    const result = resolveWall(g.walls[wall], g.dict, g.wallDown[wall], spellingPolicy(g));
    if (result.words.length || result.fullLines) addWallScore(g, wall, result, true);
  }
  if (thawLine) g.message = g.message && g.message !== thawLine ? thawLine + " " + g.message : thawLine;
  g.rev++;
  return true;
}

function columnOrder(prefer) {
  const out = [];
  const seen = new Set();
  const push = (c) => {
    if (c < 0 || c >= FLOOR || seen.has(c)) return;
    seen.add(c);
    out.push(c);
  };
  push(prefer);
  for (let d = 1; d < FLOOR; d++) {
    push(prefer - d);
    push(prefer + d);
  }
  return out;
}

// The length ladder: every cleared word by its length, and the longest this run.
export const LETTERS_PER_LEVEL = 28;

// The level follows letters cleared, so a long word moves it as far as its letters.
export function levelOf(g) {
  if (g.levelBy === 'words') return 1 + Math.floor((g.wordsCleared | 0) / 8);
  return JOBS.level(g.lettersCleared | 0, LETTERS_PER_LEVEL);
}

export function noteLengths(g, words) {
  if (!g.lengths) g.lengths = {};
  if (!g.lastWords) g.lastWords = [];
  for (const w of words || []) {
    g.lastWordDrop = g.drops;
    const word = w.word || w;
    const n = word.length;
    g.lengths[n] = (g.lengths[n] || 0) + 1;
    g.lettersCleared = (g.lettersCleared | 0) + n;
    g.lastWords.push(word);
    if (!g.longest || n > g.longest.length) g.longest = word;
  }
}

function floorHasLetter(floor) {
  for (const row of floor) {
    for (const c of row) if (c && c.letter && c.letter !== "?") return true;
  }
  return false;
}

function floorIsEmpty(floor) {
  for (const row of floor) for (const c of row) if (c) return false;
  return true;
}

// The floor has no lettered stone. Each wall steps one row toward the floor.
// The bottom row lands on that wall's edge when the square is empty.
// A blocked column stays where it is. Frozen walls step too.
function shiftWallsTowardFloor(g) {
  let moved = false;
  for (let wall = 0; wall < 4; wall++) {
    const grid = g.walls[wall];
    if (!grid || !grid.length) continue;
    const h = grid.length;
    const w = grid[0].length;
    for (let col = 0; col < w; col++) {
      const bottom = grid[h - 1][col];
      let dest = null;
      if (bottom) {
        dest = RULES.floorOf(wall, col, 0);
        if (!dest || g.floor[dest.z][dest.x]) continue;
      } else {
        let above = false;
        for (let row = 0; row < h - 1; row++) if (grid[row][col]) { above = true; break; }
        if (!above) continue;
      }
      if (bottom) g.floor[dest.z][dest.x] = bottom;
      for (let row = h - 1; row >= 1; row--) grid[row][col] = grid[row - 1][col];
      grid[0][col] = null;
      moved = true;
    }
  }
  return moved;
}

export function scoreFloor(g, opts, depth) {
  const depthN = depth | 0;
  const priorGain = depthN ? (g.gained || 0) : 0;
  const priorTheme = depthN ? (g.themeBonus || 0) : 0;
  const priorWords = depthN ? (g.gainWords || 0) : 0;
  const priorLines = depthN ? (g.gainLines || 0) : 0;
  const priorSummon = depthN ? (g.summon || "") : "";
  const result = resolve(g.floor, g.dict, g.down, RULES.peel, g.board, spellingPolicy(g));
  if (!result.words.length && !result.fullLines) {
    if (!depthN) {
      g.gained = 0;
      g.themeBonus = 0;
      g.summon = "";
    }
    return result;
  }
  noteClearClock(g);
  let s = 0;
  let keystoneGiven = false;
  const kinds = new Set();
  let hushPays = false;
  let twoMeasures = false;
  let stacked = false;
  let longTable = false;
  let rimewell = false;
  for (const w of result.words) {
    const under = kindsUnder(g.board, w.cells);
    const live = !!(g.board && !g.board.keystoneSpent && !keystoneGiven);
    const weighed = weigh(w.raw || w.word, under, { value: RULES.letter, keystoneLive: live, elevated: !!w.elevated });
    const term = RULES.scale(RULES.score(weighed.sum, w.word.length, g.level, 1, 0), weighed.wordFactor);
    w.wagerBonus=wagerBonus(term,w);s += term + alternateBonus(term,w.reveals?.length||0)+w.wagerBonus;
    for (const k of weighed.kinds) kinds.add(k);
    if (weighed.hush && term > 0) hushPays = true;
    if (weighed.letterWeight && weighed.wordWeight) twoMeasures = true;
    if (weighed.wordFactor >= 6) stacked = true;
    if (w.word.length >= FLOOR) longTable = true;
    if (under.includes("rimewell")) rimewell = true;
    if (weighed.usedKeystone) keystoneGiven = true;
  }
  s += RULES.score(0, 0, g.level, result.words.length, result.fullLines);
  s += RULES.high(result.high, g.level);
  if (!depthN && g.doubleNext) s *= 2;
  s += devilScore(result);
  s = Math.round(s * payOf(g));
  if (!depthN) {
    g.vesselBonus = 0;
    g.risen = null;
    if (opts && opts.vessel) {
      g.vesselBonus = vesselPay(result);
      s += g.vesselBonus;
      if (result.removed && result.removed.length) g.risen = result.removed;
    }
  }
  g.score += s;
  settleWagers(g,result,(g.doubleNext&&!depthN?2:1)*payOf(g));
  noteReveals(g,result);
  g.gained = priorGain + s;
  g.gainWords = priorWords + result.words.length;
  g.gainLines = priorLines + result.fullLines;
  if (keystoneGiven && g.board) g.board.keystoneSpent = true;
  const relics = keepsakeRelics(result.words, g.board);
  const reward = rewardForWords(result.words, {
    ladder: g.ladderPay !== false,
    touched: result.touched,
    overflow: result.overflow,
    fullLines: result.fullLines,
    extraRelics: relics,
    doubleNext: g.doubleNext,
  });
  mergeBank(g.tomb.bank, reward);
  const parcels = collectParcels(g.board, result.removed);
  result.parcels = parcels;
  mergeBank(g.tomb.bank, parcels);
  const parcelNote = Object.entries(parcels).filter(([, n]) => n).map(([k, n]) => '+' + n + ' ' + k).join(', ');
  if(parcelNote)(g.awards ||= []).push('Parcel ' + parcelNote);
  noteBoardClears(g.board, result.chains, false);
  // A carved word spelled whole pays its relics (Rust job) and leaves the open list.
  let carvedDone = "";
  for (const w of result.words) {
    const at = (g.carvedOpen || []).indexOf(w.word);
    if (at < 0) continue;
    g.carvedOpen.splice(at, 1);
    carvedDone = w.word;
    const relics = JOBS.carvePay(1, w.word.length);
    g.tomb.bank.relics += relics;
    (g.awards ||= []).push('Carved ' + w.word + ' +' + relics + ' relic' + (relics > 1 ? 's' : ''));
    g.carvedHeard = true;
  }
  const titles = noteClear({
    carved: !!carvedDone,
    seven: result.words.some((w) => w.word.length >= 7),
    kinds,
    hushPays,
    keepsake: relics > 0,
    rimewell,
    keystone: keystoneGiven,
    twoMeasures,
    stacked,
    longTable,
    cleared: result.emptied,
    score: g.score,
    slid: !!(opts && opts.slid),
  });
  if (titles.length) g.toast = titles.join(" · ");
  noteLengths(g, result.words);
  g.wordsCleared += result.words.length;
  g.level = levelOf(g);
  noteTheme(g, result);
  if (depthN) {
    g.themeBonus = priorTheme + (g.themeBonus || 0);
    if (!g.summon && priorSummon) g.summon = priorSummon;
  }
  if (result.words.length || result.fullLines) {
    const rimNote = noteClearRim(g, honeySpan(g.rng));
    if (rimNote === "open") g.toast = "The rim opens. A quiet holds.";
    else if (rimNote === "lift") g.toast = "The iron line lifts.";
  }
  const names = result.words.map((w) => w.word);
  const magic = names.find((w) => MAGIC.has(w));
  const notice = clearNotice(result.words, result.fullLines, (w) => (g.dict.gloss ? g.dict.gloss(w) : ""));
  let armDouble = false;
  if (magic) {
    for (let z = 0; z < FLOOR; z++) g.floor[z].fill(null);
    g.wallLock = [0, 0, 0, 0];
    hexHeroes(g.tomb, 4);
    armDouble = true;
    g.message = magic + " — the floor gives way";
  } else if (!names.length) {
    g.message = notice || "Cleared only on shape";
  } else {
    g.message = notice;
  }
  const bare = !floorHasLetter(g.floor);
  if (bare && depthN < 4 && shiftWallsTowardFloor(g)) {
    g.stepped = true;
    const outerMessage = g.message;
    const savedDouble = g.doubleNext;
    const follow = scoreFloor(g, null, depthN + 1);
    g.doubleNext = savedDouble;
    const followHit = !!(follow && (follow.words.length || follow.fullLines));
    if (followHit) g.message = outerMessage + " The walls step down. " + (g.message || "");
    else g.message = outerMessage + " The walls step down.";
  } else if (!magic && floorIsEmpty(g.floor)) {
    g.message = (notice || "A line") + " — the well is clear";
  }
  if (!depthN) g.doubleNext = armDouble || floorIsEmpty(g.floor);
  noteTallies(g, result.removed);
  if (parcelNote) g.message += ' Parcel: ' + parcelNote + '.';
  if (!depthN && noteBoardClears(g.board, 0)) g.toast = 'The floor turns its blessings. Fresh parcels await.';
  g.rev++;
  return result;
}

function lock(g) {
  const p = g.piece;
  if (!p) return;
  let out = false;
  for (const c of p.cells) {
    const place = cellPlace(p, c);
    if (place && sticksOut(g, place.row)) out = true;
  }
  if (out) {
    g.piece = null;
    g.rush = false;
    g.over = "well";
    g.rev++;
    return;
  }
  const stuck = new Set();
  const written = new Set();
  for (const c of p.cells) {
    const place = cellPlace(p, c);
    if (!place || place.row < 0) continue;
    const cell = { letter: c.letter, rime: c.rime | 0, plug: false, coffin: 0, devil: !!c.devil, ice: !!c.ice, ...(c.alternates?.length?{alternates:c.alternates.slice()}: {}) };
    if (c.carved) cell.carved = c.carved;
    if (c.cipher) cell.cipher = c.cipher;
    if (cell.devil) cell.devilAt = g.clock || 0;
    if (cell.ice) cell.iceAt = g.clock || 0;
    if (place.row < WALL_H) {
      g.walls[place.wall][place.row][place.col] = cell;
      stuck.add(place.wall);
    } else {
      const fc = RULES.floorOf(place.wall, place.col, place.row - WALL_H);
      if (!fc) continue;
      const key = fc.x + "," + fc.z;
      if (written.has(key) || g.floor[fc.z][fc.x]) continue;
      written.add(key);
      g.floor[fc.z][fc.x] = cell;
    }
  }
  g.piece = null;
  g.rush = false;
  g.lastWords = [];
  g.evaluatingDrop=true;
  if (stuck.size) g.noLock = 0;
  else g.noLock++;
  tickCoffin(g.floor);
  scoreFloor(g);
  scoreParkedWalls(g);
  g.evaluatingDrop=false;
  g.drops++;
  if (g.noLock >= 6) {
    g.tomb.ire = true;
    g.noLock = 0;
  }
  g.stairHeard = stepTomb(g.tomb) || [];
  if (g.drops % 8 === 0) {
    spawnHero(g.tomb);
    intrude(g.floor, g.rng, g.tomb.wave);
    if (g.tomb.wave > 0 && g.tomb.wave % 4 === 0) layCoffin(g.floor, 3, g.rng);
  }
  if (g.tomb.lost) g.over = "throne";
  if (!g.over) spawn(g);
  g.rev++;
}

export function dropInterval(level) {
  return Math.max(180, 1000 - (level - 1) * 70);
}

// Squares of short words the well is holding to grow, as "x,z" keys on the floor.
export function heldSquares(g) {
  const out = new Set();
  const held = g && g.spelling && g.spelling.heldBy ? g.spelling.heldBy.get(g.floor) : null;
  for (const hit of held || []) for (const c of hit.cells) out.add(c.x + "," + c.z);
  return out;
}

export function livingCells(g) {
  const out = [];
  for (let w = 0; w < 4; w++) {
    for (let row = 0; row < WALL_H; row++) {
      for (let col = 0; col < FLOOR; col++) {
        const c = g.walls[w][row][col];
        if (c) out.push({ where: "wall", wall: w, col, row, cell: c });
      }
    }
  }
  for (let z = 0; z < g.floor.length; z++) {
    for (let x = 0; x < g.floor[z].length; x++) {
      const c = g.floor[z][x];
      if (c) out.push({ where: "floor", x, z, cell: c });
    }
  }
  if (g.piece) {
    const seen = new Set();
    for (const c of g.piece.cells) {
      const place = cellPlace(g.piece, c);
      if (!place || place.row < 0) continue;
      const cell = { letter: c.letter, rime: c.rime | 0, plug: false, coffin: 0, live: true, devil: !!c.devil, ice: !!c.ice, ...(c.alternates?.length?{alternates:c.alternates.slice()}: {}) };
      if (c.carved) cell.carved = c.carved;
      if (c.cipher) cell.cipher = c.cipher;
      if (place.row < WALL_H) {
        const key = "w" + place.wall + ":" + place.col + ":" + place.row;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ where: "wall", wall: place.wall, col: place.col, row: place.row, cell });
      } else {
        const fc = RULES.floorOf(place.wall, place.col, place.row - WALL_H);
        if (!fc) continue;
        const key = "f" + fc.x + ":" + fc.z;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ where: "floor", x: fc.x, z: fc.z, cell });
      }
    }
  }
  return out;
}
