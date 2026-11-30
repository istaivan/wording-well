import { createGame, scoreFloor, scoreParkedWalls } from './well.js';
import { makeLetter } from './thaw.js';
export function selfCheckSpelling() {
  const failed = [], dict = { has: w => ['CAT','CATS','CAR','CART','CARTS','ART','ARTS'].includes(w) };
  const make = () => { const g=createGame(dict,19);g.floor.forEach(r=>r.fill(null));return g; };
  const write = (grid,word) => {for(let x=0;x<word.length;x++)grid[4][x+3]=makeLetter(word[x],0);};
  for(const [short,long] of [['CAT','CATS'],['CAR','CARTS']]) {
    const g=make();write(g.floor,short);
    if(scoreFloor(g).words.length || scoreFloor(g).words.length)failed.push('short word cleared on first sight/rescan');
    g.drops++;
    for(let x=short.length;x<long.length;x++)g.floor[4][x+3]=makeLetter(long[x],0);
    const words=scoreFloor(g).words.map(w=>w.word);
    if(words.length!==1 || words[0]!==long)failed.push('longer spelling lost or substring paid: '+long);
  }
  const g=make();write(g.floor,'CAT');scoreFloor(g);g.drops=1;
  if(scoreFloor(g).words.length)failed.push('grace ended after one lock');
  g.drops=2;if(scoreFloor(g).words[0]?.word!=='CAT')failed.push('short word never matures');
  const wall=make();write(wall.walls[0],'CAT');
  if(scoreParkedWalls(wall))failed.push('wall short cleared early');
  wall.drops=1;wall.walls[0][4][6]=makeLetter('S',0);
  if(!scoreParkedWalls(wall) || wall.walls[0][4][3])failed.push('wall extension did not clear');
  const replacement=make();write(replacement.floor,'CAT');scoreFloor(replacement);replacement.drops=2;write(replacement.floor,'CAT');
  if(scoreFloor(replacement).words.length)failed.push('new stones inherited old grace');
  return failed;
}
