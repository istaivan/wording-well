// Stair rules. The JS answers if a wasm module is missing or disagrees.
// progress for a bell is in thousandths. A landing's hold is a small whole number.

export function wardenSoak(dmg) {
  const n = dmg | 0;
  if (n <= 0) return 0;
  return n > 1 ? n - 1 : 1;
}

export function censerMend(hp, max) {
  const h = hp | 0;
  const m = max | 0;
  if (h <= 0 || m <= 0) return h;
  return h >= m ? m : h + 1;
}

export function bellPull(milli) {
  const n = milli | 0;
  return n > 350 ? n - 350 : 0;
}

export function threatMark(defenders, spike, censer) {
  const d = defenders | 0;
  let t = d * 2;
  const s = spike | 0;
  if (s > 0) t += s;
  if ((censer | 0) > 0) t += 1;
  return t;
}

function humFloors(span) {
  const floors = span | 0;
  return floors < 1 ? 1 : floors;
}

function humNear(near, floors) {
  let n = near | 0;
  if (n < 0) n = 0;
  if (n >= floors) n = floors - 1;
  return n;
}

// Centihertz. 116.00 Hz when a hero stands on the throne, lower as they stand higher.
export function humLow(near, span) {
  const floors = humFloors(span);
  const n = humNear(near, floors);
  return 11600 - Math.floor((1800 * n) / floors);
}

export function humHigh(near, span) {
  const floors = humFloors(span);
  const n = humNear(near, floors);
  return 16900 - Math.floor((2200 * n) / floors);
}

export function canHeal(hp, max, dose) {
  const h = hp | 0;
  const m = max | 0;
  const d = dose | 0;
  if (h <= 0 || m <= 0 || d <= 0) return h;
  const n = h + d;
  return n >= m ? m : n;
}

export function manaSpend(mana) {
  const n = mana | 0;
  return n > 0 ? n - 1 : 0;
}

export function boltDmg(mana, ire) {
  if ((mana | 0) <= 0) return 0;
  return (ire | 0) ? 6 : 3;
}

export const STAIR = {
  soak: wardenSoak,
  mend: censerMend,
  pull: bellPull,
  threat: threatMark,
  humLow,
  humHigh,
  canHeal,
  manaSpend,
  boltDmg,
  who: { soak: "JS", pull: "JS", threat: "JS", hum: "JS", can: "JS" },
};
