// Self-check for the 1.36 word-growth rules. Runs on isolated fixture games.
import { createGame, scoreFloor, carveStone, carveRun, levelOf, noteLengths, heldSquares, LETTERS_PER_LEVEL } from './well.js';
import { makeLetter } from './thaw.js';
import { rewardForWords } from './tomb.js';
import { growthOf, crowdOf, CROWD } from './spelling.js';
import { SHAPES } from './pieces.js';

export function selfCheckGrowth() {
  const failed = [];
  const words = ['CAT', 'CATS', 'DOG', 'DOGS', 'CART', 'CARTS', 'BONE', 'TIGER', 'KITTEN'];
  const dict = { has: w => words.includes(String(w).toUpperCase()), gloss: () => '' };
  const make = () => { const g = createGame(dict, 23); g.floor.forEach(r => r.fill(null)); return g; };
  const write = (grid, word, z = 4, x0 = 3) => { for (let x = 0; x < word.length; x++) grid[z][x + x0] = makeLetter(word[x], 0); };

  // A three-letter word outside the theme is held as material, however long it waits.
  const held = make();
  write(held.floor, 'DOG');
  scoreFloor(held); held.drops += 9;
  if (scoreFloor(held).words.length) failed.push('held short word left alone');
  if (!heldSquares(held).has('3,4')) failed.push('held squares not reported to the glass');
  held.floor[4][6] = makeLetter('S', 0);
  const grown = scoreFloor(held).words.map(w => w.word);
  if (grown.join() !== 'DOGS') failed.push('held word did not leave when grown: ' + grown.join());

  // A theme word of three letters still leaves on the usual patience.
  const theme = make();
  write(theme.floor, 'CAT'); scoreFloor(theme); theme.drops = 2;
  if (scoreFloor(theme).words[0]?.word !== 'CAT') failed.push('theme short word stopped clearing');

  // Past the crowd line, a held word takes the usual patience and leaves.
  const crowd = make();
  write(crowd.floor, 'DOG');
  scoreFloor(crowd); crowd.drops += 2;
  let filled = 3;
  for (let z = 6; z < 15 && filled / 225 < CROWD; z++) for (let x = 0; x < 15 && filled / 225 < CROWD; x += 1) { crowd.floor[z][x] = { plug: true, hp: 9, letter: '' }; filled++; }
  if (crowdOf(crowd.floor) < CROWD) failed.push('crowd fixture under the line');
  if (scoreFloor(crowd).words[0]?.word !== 'DOG') failed.push('crowded floor kept its held word');

  // A four-letter word that can grow waits one lock; one that cannot leaves now.
  const four = make();
  write(four.floor, 'CART');
  if (scoreFloor(four).words.length) failed.push('growable four left on first sight');
  four.drops += 1;
  if (scoreFloor(four).words[0]?.word !== 'CART') failed.push('growable four never left');
  const bone = make();
  write(bone.floor, 'BONE');
  if (scoreFloor(bone).words[0]?.word !== 'BONE') failed.push('a four that cannot grow waited');
  const g = growthOf({ word: 'CART', cells: [0, 1, 2, 3].map(i => ({ x: 3 + i, z: 4 })) }, four.floor, dict);
  if (g.after !== 'S' || g.before) failed.push('growth letters: ' + JSON.stringify(g));

  // Carved words: the stem on one stone, the rest on the next, in reading order.
  const carve = make();
  carve.theme = { words: ['KITTEN'] };
  carve.carveEvery = 1;
  const first = SHAPES.I.map(c => ({ ...c, letter: 'E' }));
  const second = SHAPES.T.map(c => ({ ...c, letter: 'E' }));
  if (!carveStone(carve, first) || !carveStone(carve, second)) failed.push('carving refused');
  const read = cells => carveRun(cells).map(i => cells[i]).filter(c => c.carved).map(c => c.letter).join('');
  if (read(first) + read(second) !== 'KITTEN') failed.push('carved word does not read: ' + read(first) + '+' + read(second));
  if (carve.carve) failed.push('carving left a rest pending');

  // A carved word spelled whole pays its relic once (1.43).
  const whole = make();
  whole.carvedOpen = ['KITTEN'];
  write(whole.floor, 'KITTEN');
  const relics = whole.tomb.bank.relics;
  scoreFloor(whole);
  if (whole.tomb.bank.relics < relics + 1 || whole.carvedOpen.length || !(whole.awards || []).some(a => /^Carved KITTEN/.test(a))) failed.push('carved word did not pay');

  // The length ladder pays by letters, and the level follows letters.
  const pay = n => rewardForWords([{ word: 'X'.repeat(n) }], { ladder: true });
  if (pay(3).bones !== 1 || pay(4).bones !== 2 || pay(5).bones !== 1 || pay(5).ichor !== 1 || pay(6).bones !== 2) failed.push('ladder pay');
  const lvl = make();
  noteLengths(lvl, [{ word: 'KITTEN' }]);
  if (levelOf(lvl) !== 1 || lvl.longest !== 'KITTEN') failed.push('ladder note');
  lvl.lettersCleared = LETTERS_PER_LEVEL;
  if (levelOf(lvl) !== 2) failed.push('level by letters');
  return failed;
}
