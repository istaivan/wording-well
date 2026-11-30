import { createGame, scoreFloor } from '../live/well.js';
import { makeLetter } from '../live/thaw.js';
import { buyDefender, buyWare } from '../live/tomb.js';
import { craft } from '../live/crafting.js';
import {train} from '../live/training.js';
import {scarLanding} from '../live/tomb.js';

export function selfCheck() {
  const failed = [], g = createGame({ has: w => w === 'QUARTZES', gloss: () => '' }, 160);
  for (const row of g.floor) row.fill(null);
  const clear = (x, z) => {
    for (let i = 0; i < 8; i++) g.floor[z][x + i] = makeLetter('QUARTZES'[i]);
    scoreFloor(g);
  };
  // Score each required floor mark through a real eight-letter clear, and keep
  // only resources the production well awards. No fixture wallet or unlock grant.
  clear(0, 0); clear(0, 7); clear(0, 14); clear(7, 7); clear(7, 0);
  clear(0,12);clear(7,12);
  clear(3,10);
  clear(0,4); // 2.40: a ninth real clear funds Thornsalt's salt (ichor is the measured bottleneck).
  const earned = { ...g.tomb.bank }, marks = { ...g.tallies };
  if (!buyDefender(g.tomb, 2, 'skeleton', marks) || !buyWare(g.tomb, 2, 'mail', 0, marks) ||
      !buyWare(g.tomb, 2, 'whet', 0, marks) || !craft(g.tomb, 2, 'graveplate', 0, marks)) failed.push('earned supplies could not bind graveplate');
  if (!buyDefender(g.tomb, 3, 'hexer', marks) || !buyWare(g.tomb, 3, 'lamp', 0, marks) ||
      !craft(g.tomb, 3, 'wickglass', 0, marks)) failed.push('earned supplies could not bind wickglass');
  if(!buyDefender(g.tomb,4,'skeleton',marks)||!buyWare(g.tomb,4,'mail',0,marks)||!buyWare(g.tomb,4,'salt',0,marks)||!craft(g.tomb,4,'saltplate',0,marks))failed.push('earned supplies could not bind saltplate');
  if(!buyDefender(g.tomb,5,'banshee',marks)||!buyWare(g.tomb,5,'crown',0,marks)||!buyWare(g.tomb,5,'lamp',0,marks)||!craft(g.tomb,5,'mournglass',0,marks))failed.push('earned supplies could not bind mournglass');
  scarLanding(g.tomb.floors[4]);scarLanding(g.tomb.floors[4]);
  if(!train(g.tomb,4,'steadfast',0))failed.push('earned relic could not train a bound veteran');
  if(!buyDefender(g.tomb,6,'skeleton',marks)||!buyWare(g.tomb,6,'mail',0,marks)||!buyWare(g.tomb,6,'lamp',0,marks)||!craft(g.tomb,6,'lampmail',0,marks))failed.push('earned supplies could not bind lampmail');
  scarLanding(g.tomb.floors[6]);scarLanding(g.tomb.floors[6]);if(!train(g.tomb,6,'patient',0))failed.push('earned relic could not buy Patient');
  if(!buyDefender(g.tomb,2,'skeleton',marks)||!buyWare(g.tomb,2,'whet',1,marks)||!buyWare(g.tomb,2,'lamp',1,marks)||!craft(g.tomb,2,'emberedge',1,marks))failed.push('earned supplies could not bind emberedge');
  scarLanding(g.tomb.floors[2]);scarLanding(g.tomb.floors[2]);if(!train(g.tomb,2,'vigilant',1))failed.push('earned relic could not buy Vigilant');
  if(!buyDefender(g.tomb,1,'hexer',marks)||!buyWare(g.tomb,1,'salt',0,marks)||!craft(g.tomb,1,'saltglass',0,marks))failed.push('earned supplies could not bind saltglass');
  if(!buyDefender(g.tomb,3,'skeleton',marks)||!buyWare(g.tomb,3,'crown',1,marks)||!buyWare(g.tomb,3,'salt',1,marks)||!craft(g.tomb,3,'ashcrown',1,marks))failed.push('earned supplies could not bind ashcrown');
  scarLanding(g.tomb.floors[1]);scarLanding(g.tomb.floors[1]);if(!train(g.tomb,1,'studious',0))failed.push('earned relic could not buy Studious');
  // 2.40: Thornsalt beside the mournglass banshee, then that banshee keens as a veteran.
  const steps=[()=>buyDefender(g.tomb,5,'skeleton',marks),()=>buyWare(g.tomb,5,'whet',1,marks),()=>buyWare(g.tomb,5,'salt',1,marks),()=>craft(g.tomb,5,'thornsalt',1,marks)];
  const stuck=steps.findIndex(f=>!f());if(stuck>=0)failed.push('earned supplies could not bind thornsalt at step '+stuck+' '+JSON.stringify(g.tomb.bank));
  scarLanding(g.tomb.floors[5]);scarLanding(g.tomb.floors[5]);if(!train(g.tomb,5,'keening',0))failed.push('earned relic could not buy Keening');
  const ts=g.tomb.floors[5].defenders[1],ks=g.tomb.floors[5].defenders[0];
  if(ts?.thorns!==3||ks?.keen!==1)failed.push('earned branches did not arm');
  return { failed, earned, marks, bindings: g.tomb.bindings | 0 };
}
if (process.argv[1]?.endsWith('crafting_economy_check.mjs')) { const r = selfCheck(); console.log('CRAFT-ECONOMY', JSON.stringify(r)); process.exitCode = r.failed.length ? 1 : 0; }
