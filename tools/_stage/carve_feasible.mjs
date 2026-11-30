import { loadDict } from '../balance_sampler.mjs';
import { createGame, fits, softDrop, rotate, cellPlace } from '../../live/well.js';
import { makeLetter } from '../../live/thaw.js';
import { findWords } from '../../live/words.js';
import { RULES } from '../../live/rules.js';
import { WALL_H } from '../../live/geom.js';
const dict = loadDict();
let ok = 0, tried = 0;
for (const [sx, sz, horiz] of [[3,7,1],[5,4,1],[7,10,0],[2,2,0],[6,7,1]]) {
  const g = createGame(dict, 5);
  for (const row of g.floor) row.fill(null);
  'FELI'.split('').forEach((ch, i) => { const x = horiz ? sx + i : sx, z = horiz ? sz : sz + i; g.floor[z][x] = makeLetter(ch, 0); });
  // tail N E on an I piece (run of 4) and on an O piece.
  for (const shape of ['I', 'O', 'L', 'T']) {
    const base = { I: [[0,0],[1,0],[2,0],[3,0]], O: [[0,0],[1,0],[0,1],[1,1]], L: [[0,0],[0,1],[0,2],[1,2]], T: [[0,0],[1,0],[2,0],[1,1]] }[shape];
    const letters = shape === 'L' ? ['N','E','X','Q'] : ['N','E','X','Q'];
    let found = false;
    let cells = base.map(([x,y], i) => ({ x, y, letter: letters[i], rime: 0 }));
    g.piece = { name: shape, wall: 0, col: 2, row: 0, cells };
    for (let turn = 0; turn < 4 && !found; turn++) {
      for (let wall = 0; wall < 4 && !found; wall++) for (let col = -3; col < 15 && !found; col++) {
        g.piece.wall = wall; g.piece.col = col; g.piece.row = 0;
        if (!fits(g, g.piece)) continue;
        while (softDrop(g)) {}
        const floor = g.floor.map(r => r.slice());
        for (const c of g.piece.cells) { const p = cellPlace(g.piece, c); if (p && p.row >= WALL_H) { const fc = RULES.floorOf(p.wall, p.col, p.row - WALL_H); if (fc && !floor[fc.z][fc.x]) floor[fc.z][fc.x] = makeLetter(c.letter, 0); } }
        if (findWords(floor, dict).some(h => h.word === 'FELINE')) found = true;
      }
      g.piece.wall = 0; g.piece.col = 2; g.piece.row = 0; rotate(g, 1);
    }
    tried++; if (found) ok++;
    console.log('stem at', sx, sz, horiz ? 'row' : 'col', 'tail on', shape, found ? 'CAN complete' : 'cannot');
  }
}
console.log('feasible', ok, '/', tried);
