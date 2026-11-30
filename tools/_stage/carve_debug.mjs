import { loadDict } from '../balance_sampler.mjs';
import { createGame, spawn, softDrop, commit } from '../../live/well.js';
const dict = loadDict();
const g = createGame(dict, 1009);
spawn(g);
let stems = 0, tails = 0;
for (let i = 0; i < 60 && !g.over; i++) {
  const carved = g.piece.cells.filter(c => c.carved);
  if (carved.length) {
    console.log('drop', i, 'piece', g.piece.name, 'carved', carved.map(c => c.letter).join(''), 'of', carved[0].carved, 'pending', JSON.stringify(g.carve), 'cells', JSON.stringify(g.piece.cells.map(c=>[c.x,c.y,c.letter])));
  }
  while (softDrop(g)) {}
  commit(g);
}
console.log('theme', g.theme.id, g.theme.words.join(' '));
