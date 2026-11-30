// Bind two already-equipped parts. Existing gear and shop prices keep their effects.
import { canAfford, pay, createTomb, buyDefender, buyWare, stepTomb } from './tomb.js';
import { gateOpen } from './tallies.js';
import { JOBS } from './language-jobs.js';

export const RECIPES = {
  graveplate: { name: 'Graveplate', parts: ['mail', 'whet'], cost: { bones: 2, relics: 1 }, kind: 0,
    hint: 'Mail and whetstone on one defender; bind for two life and one harder blow.' },
  wickglass: { name: 'Wickglass', parts: ['phial', 'lamp'], cost: { ichor: 1, shards: 1 }, kind: 1,
    hint: 'A hexer with a lit lamp; bind its phial for two more mana, filled once.' },
};

// One quote owns both the button state and the purchase refusal. No wallet changes here.
export function craftQuote(tomb, floor, id, aim, tallies) {
  const recipe = RECIPES[id];
  if (!recipe) return { ok: false, why: 'No such binding.' };
  if (!Number.isInteger(floor) || floor <= 0 || !tomb.floors[floor]) return { ok: false, why: 'Pick a landing above the throne.' };
  const d = Number.isInteger(aim) && tomb.floors[floor].defenders[aim];
  if (!d || d.hp <= 0) return { ok: false, why: 'Aim a living defender.' };
  if (d.binding) return { ok: false, why: 'That one already bears a binding.' };
  if (!recipe.parts.every(p => gateOpen(tallies, p))) return { ok: false, why: 'Score both parts\' floor marks first.' };
  if (id === 'graveplate' && (!d.mail || !d.edge || d.type === 'hexer' || d.type === 'banshee'))
    return { ok: false, why: 'Aim a striking defender wearing mail and a whetstone.' };
  if (id === 'wickglass' && (d.type !== 'hexer' || !d.maxMana || !(d.lamp > 0)))
    return { ok: false, why: 'Aim a hexer with a lit lamp.' };
  if (!canAfford(tomb.bank, recipe.cost)) return { ok: false, why: 'The purse will not cover the binding.' };
  return { ok: true, recipe, defender: d };
}

export function craft(tomb, floor, id, aim, tallies) {
  const q = craftQuote(tomb, floor, id, aim, tallies);
  if (!q.ok || !pay(tomb.bank, q.recipe.cost)) return false;
  const d = q.defender;
  const gain = JOBS.bindGain(q.recipe.kind);
  if (id === 'graveplate') { d.max += gain; d.hp += gain; d.edge += 1; }
  else { d.maxMana += gain; d.mana = d.maxMana; }
  d.binding = id;
  tomb.bindings = (tomb.bindings | 0) + 1;
  return true;
}

export function paintBinding(ctx, id, x, y, size = 12) {
  const s = size / 12;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = id === 'graveplate' ? '#bdd1d4' : '#ad8bcc';
  if (id === 'graveplate') {
    ctx.fillRect(2, 2, 8, 7); ctx.fillRect(4, 9, 4, 2);
    ctx.fillStyle = '#e8b84a'; ctx.fillRect(5, 1, 2, 9);
    ctx.fillStyle = '#342820'; ctx.fillRect(1, 5, 10, 1);
  } else {
    ctx.fillRect(4, 1, 4, 2); ctx.fillRect(3, 3, 6, 7);
    ctx.fillStyle = '#342820'; ctx.fillRect(4, 3, 4, 4);
    ctx.fillStyle = '#f3e2a4'; ctx.fillRect(5, 4, 2, 5); ctx.fillRect(4, 8, 4, 2);
  }
  ctx.restore();
}

export function selfCheck() {
  const failed = [], tallies = { rivet: 1, edge: 1, phial: 1, lamp: 1, wick: 1 };
  const t = createTomb(); t.bank = { bones: 20, ichor: 20, shards: 20, relics: 20 };
  buyDefender(t, 2, 'skeleton', tallies);
  const d = t.floors[2].defenders[0], untouched = JSON.stringify(t);
  if (craft(t, 2, 'graveplate', 0, tallies) || JSON.stringify(t) !== untouched) failed.push('missing parts spent resources');
  buyWare(t, 2, 'mail', 0, tallies); buyWare(t, 2, 'whet', 0, tallies);
  const hp = d.hp, bones = t.bank.bones, relics = t.bank.relics;
  if (!craft(t, 2, 'graveplate', 0, tallies) || d.hp !== hp + 2 || d.edge !== 2 || t.bank.bones !== bones - 2 || t.bank.relics !== relics - 1) failed.push('graveplate effect or cost');
  const once = JSON.stringify(t);
  if (craft(t, 2, 'graveplate', 0, tallies) || craft(t, 0, 'wickglass', 0, tallies) || craft(t, 2, 'wickglass', -1, tallies) || JSON.stringify(t) !== once) failed.push('binding repeat or invalid aim');
  t.heroes.push({ archetype: 'squire', hp: 30, sanity: 4, floor: 2, progress: 0, step: 1 });
  stepTomb(t);
  if (t.heroes[0]?.hp !== 26) failed.push('graveplate did not strengthen production combat');
  buyDefender(t, 3, 'hexer', tallies); buyWare(t, 3, 'lamp', 0, tallies);
  const h = t.floors[3].defenders[0]; h.mana = 1;
  const before = JSON.stringify(t);
  if (craft(t, 3, 'wickglass', 0, {}) || JSON.stringify(t) !== before) failed.push('closed marks spent resources');
  if (!craft(t, 3, 'wickglass', 0, tallies) || h.maxMana !== 6 || h.mana !== 6) failed.push('wickglass capacity');
  h.mana = 0; buyWare(t, 3, 'phial', 0, tallies);
  if (h.mana !== 6) failed.push('ordinary phial ignored bound capacity');
  buyDefender(t, 4, 'hexer', tallies); buyWare(t, 4, 'lamp', 0, tallies);
  t.bank.shards = 0; const poor = JSON.stringify(t);
  if (craft(t, 4, 'wickglass', 0, tallies) || JSON.stringify(t) !== poor) failed.push('unaffordable binding spent resources');
  return failed;
}
