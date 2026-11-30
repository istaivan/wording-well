// The rim. Stones may sit on the walls. The run ends the first time a stone
// sticks out past the fatal line of any wall. The open rim's line is the top.
// The iron rim starts lower, pays double, and lifts one row on a clear.
// When the line reaches the top, a quiet holds. Then red squares come.
// One that sits on the floor too long brings the iron line back.
// The double pay stays. A later sitting may lock one wall for a different mistake.

import { WALL_H } from "./geom.js";

export const IRON_ROWS = 4;
export const EASY_PAY = 1;
export const IRON_PAY = 2;
export const HONEY_LO = 18;
export const HONEY_HI = 42;
export const DEVIL_HOLD = 16;
export const DEVIL_PAY = 800;
export const DEVIL_COMBO = 4;
export const VESSEL_WORD = 4000;
export const VESSEL_LINE = 6000;
export const VESSEL_DEVIL = 8000;

export function vesselPay(result) {
  if (!result) return 0;
  const words = result.words ? result.words.length : 0;
  const lines = result.fullLines | 0;
  const devils = result.devils | 0;
  if (!words && !lines) return 0;
  return words * VESSEL_WORD + lines * VESSEL_LINE + devils * VESSEL_DEVIL;
}

export function armMode(g, mode) {
  const iron = mode === "iron";
  g.mode = iron ? "iron" : "open";
  g.pay = iron ? IRON_PAY : EASY_PAY;
  g.rim = iron ? IRON_ROWS : 0;
  g.ironPay = iron;
  g.honey = 0;
  g.opened = false;
  g.clock = g.clock || 0;
}

export function payOf(g) {
  return g && g.ironPay ? IRON_PAY : EASY_PAY;
}

export function sticksOut(g, row) {
  if (row < 0) return true;
  return (g.rim | 0) > 0 && row < g.rim;
}

export function noteClearRim(g, honeySeconds) {
  if (!g.ironPay || g.rim <= 0) return "";
  g.rim -= 1;
  if (g.rim > 0) return "lift";
  g.opened = true;
  g.mode = "open";
  g.honey = honeySeconds;
  const now = g.clock || 0;
  restampDevils(g, now);
  return "open";
}

export function honeySpan(rng) {
  const roll = typeof rng === "function" ? rng() : 0;
  return HONEY_LO + Math.floor(roll * (HONEY_HI - HONEY_LO + 1));
}

export function devilsDue(g) {
  return !!(g && g.ironPay && g.opened && g.rim === 0 && g.honey <= 0);
}

// A stretch with no word and no full line. Red squares come more often after this.
export const DRY_AFTER = 18;

export function noteClearClock(g) {
  if (g) g.clearAt = g.clock || 0;
}

export function drySeconds(g) {
  if (!g || g.honey > 0) return 0;
  return Math.max(0, (g.clock || 0) - (g.clearAt || 0));
}

export function dryDevilChance(g) {
  const dry = drySeconds(g);
  if (dry < DRY_AFTER) return 0;
  return Math.min(0.85, 0.18 + ((dry - DRY_AFTER) / 22) * 0.45);
}

export const ICE_HOLD = 12;
export const ICE_CHANCE = 0.07;
export const THAW_PAY = 10000;
export const WALL_NAME = ["north", "east", "south", "west"];

export function iceDue(g) {
  return !!(g && (g.drops | 0) >= 4);
}

export function wallDevils(grid) {
  let n = 0;
  if (!grid) return 0;
  for (const row of grid) for (const c of row) if (c && c.devil) n++;
  return n;
}

export function freezeWall(g) {
  const open = [];
  for (let w = 0; w < 4; w++) if (!(g.wallLock[w] > 0)) open.push(w);
  if (!open.length) return -1;
  const roll = g.rng ? g.rng() : 0;
  const w = open[Math.min(open.length - 1, Math.floor(roll * open.length))];
  g.wallLock[w] = 1;
  return w;
}

export function thawWalls(g) {
  let n = 0;
  if (!g || !g.wallLock) return 0;
  for (let w = 0; w < 4; w++) {
    if (g.wallLock[w] > 0) {
      g.wallLock[w] = 0;
      n++;
    }
  }
  return n;
}

export function thawPay(round, thawed) {
  if (!thawed) return 0;
  const n = round > 0 ? round : 1;
  return THAW_PAY * n;
}

export function advanceIce(g) {
  if (!g || g.over) return [];
  const now = g.clock || 0;
  const froze = [];
  const scan = (cell) => {
    if (!cell || !cell.ice || cell.iceAt == null) return;
    if (now - cell.iceAt < ICE_HOLD) return;
    cell.ice = false;
    const w = freezeWall(g);
    if (w >= 0) froze.push(w);
  };
  if (g.floor) for (const row of g.floor) for (const c of row) scan(c);
  if (g.walls) for (const wall of g.walls) for (const row of wall) for (const c of row) scan(c);
  return froze;
}

export function devilMenace(floor) {
  let n = 0;
  if (!floor) return 0;
  for (const row of floor) for (const c of row) if (c && c.devil) n++;
  return n;
}

export function devilScore(result) {
  const n = result && result.devils ? result.devils : 0;
  const combo = result && result.devilCombo ? result.devilCombo : 0;
  return (n - combo) * DEVIL_PAY + combo * DEVIL_PAY * DEVIL_COMBO;
}

function restampDevils(g, now) {
  for (const row of g.floor) {
    for (const c of row) if (c && c.devil) c.devilAt = now;
  }
}

export function advanceRim(g, seconds) {
  if (!g || g.over) return "";
  g.clock = (g.clock || 0) + seconds;
  if (g.honey > 0) {
    g.honey -= seconds;
    if (g.honey > 0) return "";
    g.honey = 0;
    restampDevils(g, g.clock);
    g.clearAt = g.clock;
    return "quiet-end";
  }
  if (!g.ironPay || g.rim !== 0) return "";
  const now = g.clock;
  let late = false;
  for (const row of g.floor) {
    for (const c of row) {
      if (c && c.devil && now - (c.devilAt ?? now) >= DEVIL_HOLD) late = true;
    }
  }
  if (!late) return "";
  g.rim = Math.min(WALL_H - 2, IRON_ROWS);
  g.mode = "iron";
  return "iron-back";
}
