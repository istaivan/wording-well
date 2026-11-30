import { loadDict } from '../balance_sampler.mjs';
import { createGame, spawn, softDrop, commit } from '../../live/well.js';
const dict = loadDict();
for (const seed of [1009, 8928, 77, 4242]) {
  const g = createGame(dict, seed);
  spawn(g);
  let stems = 0, pieces = 0, noPool = 0;
  for (let i = 0; i < 300 && !g.over; i++) {
    pieces++;
    const c = g.piece.cells.filter(c => c.carved);
    if (c.length && c[0].letter === c[0].carved[0]) stems++;
    while (softDrop(g)) {}
    commit(g);
  }
  console.log('seed', seed, 'pieces', pieces, 'stems', stems, 'over', g.over, 'theme', g.theme.id);
}
