// Landing traps beyond the spikes. Each is an optional field on the landing; any may stand
// together with the others and with spikes. (Fortress-builder traps are the inspiration;
// see docs/INFLUENCE.md. Nothing here is copied.)
//   cage    one catch: the first hero to reach the landing is held three steps. It neither
//           climbs nor swings while held; the defenders still strike it.
//   stone   one fall: the strongest hero on the landing takes a heavy blow, leaving rubble.
//   blades  four turns: every hero on the landing is cut once a step while it turns.
import { pay } from './tomb.js';
import { JOBS } from './language-jobs.js';

export const TRAPS = {
  cage: { name: 'Cage', cost: { bones: 1, relics: 1 }, field: 'cage', arm: 1, hint: 'Catches the first hero to reach this landing and holds it three steps: no climbing, no blows back.' },
  stone: { name: 'Stonefall', cost: { bones: 3, ichor: 1 }, field: 'stone', arm: 1, hint: 'Falls once on the strongest hero here: six, and more in later waves.' },
  blades: { name: 'Blade wheel', cost: { bones: 2, shards: 1 }, field: 'blades', arm: 4, hint: 'Turns four steps, cutting every hero on the landing once a step.' },
};
export const CAGE_STEPS = 3, RUBBLE_STEPS = 4;

export function trapQuote(tomb, floor, kind) {
  const t = TRAPS[kind], fl = tomb.floors[floor];
  if (!t) return { ok: false, why: 'No such trap.' };
  if (!fl || floor <= 0) return { ok: false, why: 'Not on the throne.' };
  if ((fl[t.field] | 0) > 0) return { ok: false, why: 'That ' + t.name.toLowerCase() + ' is already set.' };
  return { ok: true, trap: t, landing: fl };
}
export function buildTrap(tomb, floor, kind) {
  const q = trapQuote(tomb, floor, kind);
  if (!q.ok || !pay(tomb.bank, q.trap.cost)) return false;
  q.landing[q.trap.field] = q.trap.arm;
  return true;
}

// One stair step of the traps, before the fighting. Returns nothing; pushes what was heard.
export function stepTraps(tomb, heard) {
  for (const h of tomb.heroes) if ((h.caged | 0) > 0) h.caged -= 1;
  for (const fl of tomb.floors) if ((fl.rubble | 0) > 0) fl.rubble -= 1;
  tomb.floors.forEach((fl, i) => {
    if (i <= 0) return;
    const here = tomb.heroes.filter(h => h.floor === i && h.hp > 0 && h.sanity > 0);
    if (!here.length) return;
    if ((fl.cage | 0) > 0) {
      const prey = here.find(h => h.cagedOn !== i && !(h.caged > 0));
      if (prey) { prey.caged = CAGE_STEPS; prey.cagedOn = i; fl.cage = 0; heard.push('cage'); }
    }
    if ((fl.stone | 0) > 0) {
      let target = here[0];
      for (const h of here) if (h.hp > target.hp) target = h;
      target.hp -= JOBS.stoneFall(tomb.wave | 0);
      fl.stone = 0; fl.rubble = RUBBLE_STEPS; heard.push('stone');
    }
    if ((fl.blades | 0) > 0) {
      for (const h of here) h.hp -= 1;
      fl.blades -= 1; fl.spin = (fl.spin | 0) + 1; heard.push('blades');
    }
  });
}
export const held = h => (h?.caged | 0) > 0;

// --- drawing. (x, y) is the platform point the trap stands on or hangs over. ---
export function paintCage(ctx, x, y, size = 14) {
  ctx.fillStyle = '#5a463c'; ctx.fillRect(x + size / 2 - 1, y - size - 6, 2, 6);
  ctx.fillStyle = '#9aa0a8';
  ctx.fillRect(x, y - size, size, 2); ctx.fillRect(x, y - 2, size, 2);
  for (let b = 0; b <= size - 2; b += 4) ctx.fillRect(x + b, y - size, 2, size);
}
export function paintCagedBars(ctx, x, y) {
  ctx.fillStyle = 'rgba(154,160,168,0.9)';
  ctx.fillRect(x - 3, y - 19, 18, 2); ctx.fillRect(x - 3, y - 1, 18, 2);
  for (let b = -3; b <= 13; b += 4) ctx.fillRect(x + b, y - 19, 2, 20);
}
export function paintStone(ctx, x, top) {
  ctx.fillStyle = '#5a463c'; ctx.fillRect(x + 5, top, 1, 8);
  ctx.fillStyle = '#7a7068'; ctx.fillRect(x, top + 8, 12, 8);
  ctx.fillStyle = '#9a9088'; ctx.fillRect(x + 1, top + 9, 5, 2); ctx.fillRect(x + 7, top + 12, 3, 2);
}
export function paintRubble(ctx, x, y, left) {
  ctx.save(); ctx.globalAlpha = Math.max(0.2, left / RUBBLE_STEPS);
  ctx.fillStyle = '#7a7068'; ctx.fillRect(x, y - 3, 5, 3); ctx.fillRect(x + 6, y - 2, 4, 2); ctx.fillRect(x + 3, y - 5, 3, 2);
  ctx.restore();
}
export function paintBlades(ctx, x, y, uses, turn) {
  const r = 5, cx = x + 6, cy = y - 6;
  ctx.fillStyle = '#5a463c'; ctx.fillRect(cx - 1, cy, 2, 6);
  ctx.fillStyle = uses > 1 ? '#c8d2d8' : '#8a8f94';
  ctx.fillRect(cx - 2, cy - 2, 4, 4);
  for (let k = 0; k < 4; k++) {
    const a = (turn + k * 2) * Math.PI / 4;
    ctx.fillRect(Math.round(cx + Math.cos(a) * r) - 1, Math.round(cy + Math.sin(a) * r) - 1, 3, 3);
  }
  ctx.fillStyle = '#e8b84a'; for (let i = 0; i < uses; i++) ctx.fillRect(x + i * 3, y + 1, 2, 1);
}

export function selfCheck() {
  const failed = [];
  const tomb = () => ({ floors: Array.from({ length: 4 }, () => ({ defenders: [] })), heroes: [], bank: { bones: 9, ichor: 9, relics: 9, shards: 9 }, wave: 0 });
  const t = tomb();
  if (buildTrap(t, 0, 'cage')) failed.push('trap on the throne');
  if (!buildTrap(t, 2, 'cage') || !buildTrap(t, 2, 'stone') || !buildTrap(t, 2, 'blades')) failed.push('traps do not stack');
  if (buildTrap(t, 2, 'cage') || t.bank.bones !== 3) failed.push('second cage or wrong price');
  const a = { hp: 20, sanity: 9, floor: 2 }, b = { hp: 30, sanity: 9, floor: 2 };
  t.heroes = [a, b];
  const heard = []; stepTraps(t, heard);
  if (!held(a) || held(b) || t.floors[2].cage !== 0) failed.push('cage catch');
  if (b.hp !== 30 - JOBS.stoneFall(0) - 1 || a.hp !== 19 || t.floors[2].stone !== 0 || t.floors[2].rubble !== RUBBLE_STEPS) failed.push('stone hit the strongest');
  if (t.floors[2].blades !== 3 || !['cage', 'stone', 'blades'].every(k => heard.includes(k))) failed.push('blade turn');
  for (let i = 0; i < 3; i++) stepTraps(t, []);
  if (t.floors[2].blades !== 0 || held(a) || a.hp !== 16) failed.push('blade wear or cage length ' + a.hp + ' ' + a.caged);
  stepTraps(t, []); if (a.hp !== 16) failed.push('spent blades still cut');
  const e = tomb(); buildTrap(e, 1, 'stone'); stepTraps(e, []); if (e.floors[1].stone !== 1) failed.push('stone fell on an empty landing');
  if (JOBS.stoneFall(0) !== 6 || JOBS.stoneFall(8) !== 8 || JOBS.stoneFall(1000) !== 12) failed.push('stone weight');
  return failed;
}
