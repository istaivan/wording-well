import { createGame, spawn, softDrop, commit } from '../live/well.js';
import { cloneGame, choose, carvedProgress,compileCarvings } from './balance_sampler.mjs';

export function selfCheck() {
  const failed = [], dict = { has: w => ['CAT','CATS','DOG','DOGS','CART','CARTS'].includes(w), gloss: () => '' };
  const g = createGame(dict, 911); spawn(g);
  const before = structuredClone({ ...g, rng: null, dict: null, spelling: null });
  const expectedRandom = g.rng.clone();
  const pick = choose(g, 'planner', () => 0);
  if(!choose(g,'planner',()=>0,{beam:8,unique:true}))failed.push('wider unique planner found no placement');
  for(const beam of [0,9,1.5,NaN]){let refused=false;try{choose(g,'planner',()=>0,{beam});}catch{refused=true;}if(!refused)failed.push('unbounded beam accepted');}
  if (!pick) failed.push('planner found no placement');
  const after = structuredClone({ ...g, rng: null, dict: null, spelling: null });
  if (JSON.stringify(before) !== JSON.stringify(after)) failed.push('planning mutated the live game');
  if (g.rng() !== expectedRandom()) failed.push('planning consumed the live random stream');
  const a = cloneGame(g), b = cloneGame(g);
  for (const c of [a, b]) { while (softDrop(c)) {} commit(c); }
  if (JSON.stringify(a.floor) !== JSON.stringify(b.floor) || JSON.stringify(a.next) !== JSON.stringify(b.next)) failed.push('branches did not reproduce production placement');
  const old = g.floor[4][4]; g.spelling.ids.set(old, 17); g.spelling.grids.set(g.floor, new Map([['17:E', 3]]));
  const c = cloneGame(g);
  if (c.spelling.ids.get(c.floor[4][4]) !== 17 || c.spelling.grids.get(c.floor).get('17:E') !== 3) failed.push('branch forgot short-word patience');
  const cg=createGame(dict,175);for(const row of cg.floor)row.fill(null);
  cg.floor[7][5]={letter:'C',carved:'CARTS',rime:0};cg.floor[7][6]={letter:'A',carved:'CARTS',rime:0};
  const tail=[{x:7,z:7,letter:'R'},{x:8,z:7,letter:'T'}],saved=JSON.stringify(cg.floor);
  if(carvedProgress(cg,tail)<=carvedProgress(cg,[{x:7,z:7,letter:'X'}]))failed.push('carved continuation not favored');
  if(carvedProgress(cg,[...tail,{x:9,z:7,letter:'S'}])<=carvedProgress(cg,tail))failed.push('carved completion not favored');
  if(JSON.stringify(cg.floor)!==saved)failed.push('carve hint mutated floor');
  const compiled=compileCarvings(cg),signature=JSON.stringify([...compiled]);
  for(const placement of [tail,[...tail,{x:9,z:7,letter:'S'}],[{x:7,z:7,letter:'X'}],[{x:7,z:7,letter:'?',rime:1}]])if(carvedProgress(cg,placement,compiled)!==carvedProgress(cg,placement))failed.push('compiled carving differs');
  if(carvedProgress(cg,tail,compiled)!==4*4*12||carvedProgress(cg,[...tail,{x:9,z:7,letter:'S'}],compiled)!==5*5*12+450)failed.push('carve score changed');
  if(carvedProgress(cg,[...tail,{x:7,z:7,letter:'X'}],compiled)!==carvedProgress(cg,tail,compiled))failed.push('carve projection overwrote first letter');
  if(JSON.stringify([...compiled])!==signature)failed.push('shared carving spans mutated');
  const fresh=createGame(dict,190);for(const row of fresh.floor)row.fill(null);
  if(carvedProgress(fresh,[{x:4,z:4,letter:'L',carved:'LETTER'},{x:5,z:4,letter:'E'},{x:6,z:4,letter:'T'}])!==3*3*12)failed.push('newly landed carving ignored');
  cg.floor[7][8]={plug:true};if(carvedProgress(cg,[{x:7,z:7,letter:'R'}]))failed.push('carve hint crossed plug');
  return failed;
}
if (process.argv[1]?.endsWith('planner_check.mjs')) { const failed = selfCheck(); console.log('PLANNER', JSON.stringify({ failed })); process.exitCode = failed.length ? 1 : 0; }
