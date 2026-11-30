// Traps through the production stair step, not the trap module alone. Also used by smoke.
import { createTomb, stepTomb, buyDefender } from '../live/tomb.js';
import { buildTrap, CAGE_STEPS } from '../live/traps.js';
import { JOBS } from '../live/language-jobs.js';
export function selfCheck() {
  const failed = [], t = createTomb(); t.bank = { bones: 20, ichor: 20, relics: 20, shards: 20 };
  buyDefender(t, 3, 'skeleton'); const guard = t.floors[3].defenders[0]; guard.hp = guard.max = 50;
  if (!buildTrap(t, 3, 'cage')) failed.push('cage purchase');
  const hero = { archetype: 'squire', hp: 60, maxHp: 60, sanity: 60, floor: 3, progress: 0.3, step: 1 };
  t.heroes = [hero];
  for (let i = 0; i < CAGE_STEPS; i++) {
    const hp = hero.hp, life = guard.hp, at = hero.progress; stepTomb(t);
    if (hero.progress !== at || guard.hp !== life || hero.hp >= hp) failed.push('caged step ' + i + ' climbed, swung or went unhurt');
  }
  const life = guard.hp; stepTomb(t); if (guard.hp >= life) failed.push('released hero did not fight');
  const crowd = createTomb(); crowd.bank = { bones: 20, ichor: 20, relics: 20, shards: 20 };
  buildTrap(crowd, 2, 'blades'); buildTrap(crowd, 2, 'stone');
  const mk = hp => ({ archetype: 'thief', hp, maxHp: hp, sanity: 50, floor: 2, progress: 0, step: 0 });
  crowd.heroes = [mk(40), mk(20), mk(20)];
  const heard = stepTomb(crowd);
  if (crowd.heroes[0].hp !== 40 - JOBS.stoneFall(0) - 1 || crowd.heroes[1].hp !== 19 || !heard.includes('stone') || !heard.includes('blades')) failed.push('stone and blades in combat');
  return failed;
}
if (process.argv[1]?.endsWith('trap_check.mjs')) { const f = selfCheck(); console.log('TRAPS', JSON.stringify({ failed: f })); process.exitCode = f.length ? 1 : 0; }
