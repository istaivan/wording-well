import fs from 'node:fs';
import { createGame, scoreFloor, scoreParkedWalls } from '../live/well.js';
import { makeLetter } from '../live/thaw.js';
import { findWords } from '../live/words.js';
import { playableWord, selfCheckWordPolicy } from '../live/word-policy.js';
import { selfCheckParcels, boardCells, PARCELS, turnBoard } from '../live/bonuses.js';
import { MARKS } from '../live/tallies.js';
import { buyDefender } from '../live/tomb.js';

export function checkEconomy() {
  const failed = [...selfCheckParcels(), ...selfCheckWordPolicy()];
  const raw = new Set(fs.readFileSync(new URL('../live/assets/lexicon/words.js', import.meta.url), 'utf8').split(/\r?\n/).map(w => w.toUpperCase()));
  const dict = { has: w => raw.has(w) && playableWord(w) };
  const g = createGame(dict, 913);
  for (const row of g.floor) row.fill(null);
  // Deliberately earn supplies through the production scorer, never seed a bank.
  const initial = { ...g.tomb.bank };
  for (const c of boardCells(g.board).filter(c => PARCELS[c.kind])) {
    for (let i = 0; i < 3; i++) g.floor[c.z][c.x + i] = makeLetter('CAT'[i], 0);
  }
  // Unlock the hexer by clearing its real wick mark in this same wave.
  for (let i = 0; i < 3; i++) g.floor[14][i] = makeLetter('CAT'[i], 0);
  scoreFloor(g); // First sighting reserves the short words for extension.
  g.drops += 2;
  const result = scoreFloor(g);
  const earned = Object.fromEntries(Object.keys(initial).map(k => [k, g.tomb.bank[k] - initial[k]]));
  for (const k of ['ichor', 'relics', 'shards']) if (earned[k] < 2) failed.push('cannot earn ' + k + ' from short words');
  if (g.board.clearWaves !== result.chains) failed.push('crossing clears counted more than once');
  for (const [type, floor] of [['knight',1], ['banshee',2], ['hexer',3]]) {
    if (!buyDefender(g.tomb, floor, type, g.tallies)) failed.push('earned bank cannot purchase ' + type);
  }
  for (let n = g.board.clearWaves; n < 8; n++) {
    // Full lines without spellings count too, on the walls as well as the floor.
    g.walls[0][0] = Array.from({ length: 15 }, () => makeLetter('V', 0));
    scoreParkedWalls(g);
  }
  if (g.board.shifts !== 1 || g.board.clearWaves !== 0 || g.board.spentParcels.size) failed.push('wall shape clear did not refill parcels');
  for (let n = 0; n < 4; n++) {
    const turned = turnBoard(g.board, n);
    if (MARKS.some(m => turned.cells.has(m.x + ',' + m.z))) failed.push('rotated bonus hides shop mark');
  }
  const line = word => [word.split('').map(c => makeLetter(c, 0))];
  for (const w of ['CPU','FBI','USB','AFK']) if (findWords(line(w),dict).some(h=>h.word===w)) failed.push('acronym clears: ' + w);
  for (const w of ['CAT','KIT','KITTEN','QUARTZ']) if (!findWords(line(w),dict).some(hit => hit.word === w)) failed.push('word lost: ' + w);
  const shape = createGame(dict, 17);
  for (const row of shape.floor) row.fill(null);
  shape.floor[3] = Array.from({ length: 15 }, () => makeLetter('V',0));
  const shapeResult = scoreFloor(shape);
  if (shapeResult.words.length || shapeResult.fullLines !== 1 || shape.board.clearWaves !== 1 || shape.tomb.bank.shards !== 1 || shape.tomb.bank.relics < 2) failed.push('floor shape did not award parcels');
  return { failed, earned, purchased: g.tomb.floors.flatMap(f => f.defenders.map(d => d.type)), acceptedThreeLetter: [...raw].filter(w => w.length === 3 && playableWord(w)).length };
}
