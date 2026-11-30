import { loadDict } from '../balance_sampler.mjs';
import { createGame, spawn, softDrop, commit } from '../../live/well.js';
const dict = loadDict();
for (const seed of [1009, 8928, 77]) {
  const g = createGame(dict, seed);
  let stems = 0, n = 0, pairs = [];
  let prev = null;
  for (let i = 0; i < 2000; i++) { const r = g.rng(); if (prev != null) pairs.push([prev, r]); prev = r; }
  // correlation of successive draws under 1/6
  let both = 0, first = 0;
  for (const [a, b] of pairs) { if (a < 0.5) { first++; if (b < 1/6) both++; } }
  console.log('seed', seed, 'P(b<1/6 | a<0.5)=', (both/first).toFixed(3));
}
