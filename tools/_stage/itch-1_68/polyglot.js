// Fail-soft loader. A missing or disagreeing module leaves the JS twin in place.
import { RULES } from "./rules.js";
import { letterValue, wwScore, wwHighBonus, wwPeel, wwScale } from "./score.js";
import { FLOOR, floorCellPacked } from "./geom.js";
import { drawLetter } from "./pieces.js";
import { STAIR, wardenSoak, censerMend, bellPull, threatMark, humLow, humHigh, canHeal, manaSpend, boltDmg } from "./stair.js";

export const PG = { loaded: {} };

import { DETAIL, meter, pulse } from './detail.js';
async function loadDetail() {
  const x = await instantiate('./polyitch/pkg-clang/detail_kernel.wasm');
  for (let hp = -1; hp <= 24; hp++) for (let max = 0; max <= 24; max++) {
    if (x.ww_meter(hp, max, 12) !== meter(hp, max, 12)) throw new Error('meter twin');
  }
  for (let t = -10; t <= 300; t++) for (const p of [0, 2, 24, 60, 99]) {
    if (x.ww_pulse(t, p) !== pulse(t, p)) throw new Error('pulse twin');
  }
  DETAIL.meter = x.ww_meter; DETAIL.pulse = x.ww_pulse; DETAIL.who = 'C';
}

function same(cases, a, b) {
  for (const args of cases) {
    const x = a(...args);
    const y = b(...args);
    if (x !== y) return `f(${args.join(",")}) ${x} != ${y}`;
  }
  return null;
}

async function instantiate(rel) {
  const url = new URL(rel, import.meta.url);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const { instance } = await WebAssembly.instantiate(await res.arrayBuffer(), {});
  return instance.exports;
}

async function loadC() {
  const x = await instantiate("./polyitch/pkg-clang/ww_kernel.wasm");
  if (x.ww_kernel_version() !== 50) throw new Error("kernel version");
  const letters = [];
  for (let c = 32; c < 127; c++) letters.push([c]);
  const scores = [];
  for (const sum of [0, 1, 7, 40]) {
    for (const len of [0, 3, 8]) {
      for (const level of [1, 4]) {
        for (const words of [1, 2, 5]) {
          for (const lines of [0, 1, 2]) scores.push([sum, len, level, words, lines]);
        }
      }
    }
  }
  const peels = [];
  for (let layers = 0; layers <= 6; layers++) for (let n = 0; n <= 8; n++) peels.push([layers, n]);
  const highs = [];
  for (let h = 0; h <= 8; h++) for (const level of [1, 3, 9]) highs.push([h, level]);
  const scales = [];
  for (const s of [0, 18, 100]) for (const f of [-1, 0, 1, 2, 3, 6]) scales.push([s, f]);
  if (typeof x.ww_scale !== "function") throw new Error("scale export");
  const bad = same(letters, (c) => x.ww_letter_value(c), (c) => letterValue(String.fromCharCode(c)))
    || same(scores, (...a) => x.ww_score(...a), wwScore)
    || same(peels, (...a) => x.ww_peel(...a), wwPeel)
    || same(highs, (...a) => x.ww_high_bonus(...a), wwHighBonus)
    || same(scales, (...a) => x.ww_scale(...a), wwScale);
  if (bad) throw new Error("mismatch: " + bad);
  RULES.letter = (ch) => x.ww_letter_value(String(ch).toUpperCase().charCodeAt(0) || 0);
  RULES.score = (...a) => x.ww_score(...a);
  RULES.scale = (...a) => x.ww_scale(...a);
  RULES.peel = (...a) => x.ww_peel(...a);
  RULES.high = (...a) => x.ww_high_bonus(...a);
  RULES.who.letter = RULES.who.score = RULES.who.peel = RULES.who.high = "C";
}

async function loadWat() {
  const x = await instantiate("./polyitch/pkg-wat/floor_cell.wasm");
  const cases = [];
  for (let w = -1; w <= 4; w++) {
    for (let c = -1; c <= FLOOR; c++) {
      for (let i = -1; i <= FLOOR; i++) cases.push([w, c, i]);
    }
  }
  const bad = same(cases, (...a) => x.floor_cell(...a), floorCellPacked);
  if (bad) throw new Error("mismatch: " + bad);
  RULES.floorOf = (wall, col, inward) => {
    const p = x.floor_cell(wall, col, inward);
    if (p < 0) return null;
    return { x: p & 255, z: (p >> 8) & 255 };
  };
  RULES.who.floor = "WAT";
}

async function loadZig() {
  const x = await instantiate("./polyitch/pkg-zig/letterbag.wasm");
  const cases = [];
  for (const seed of [1, 99, 0x574f5244]) {
    for (const level of [1, 5, 8]) {
      for (const n of [0, 1, 4, 12]) cases.push([seed, level, n]);
    }
  }
  const js = (seed, level, n) => drawLetter(seed, level, n).letter.charCodeAt(0);
  const bad = same(cases, (...a) => x.ww_draw_letter(...a), js);
  if (bad) throw new Error("mismatch: " + bad);
  RULES.draw = (...a) => x.ww_draw_letter(...a);
  RULES.who.draw = "Zig";
}

async function loadStair() {
  const x = await instantiate("./polyitch/pkg-clang/stair.wasm");
  const soaks = [[0], [1], [2], [4], [9]];
  const mends = [[0, 6], [5, 8], [8, 8], [3, 0]];
  const heals = [[0, 6, 4], [5, 8, 4], [8, 8, 4], [3, 0, 4], [2, 10, 0]];
  const spends = [[0], [1], [4]];
  const bolts = [[0, 0], [0, 1], [4, 0], [4, 1]];
  const bad = same(soaks, (n) => x.ww_warden_soak(n), wardenSoak)
    || same(mends, (hp, max) => x.ww_censer_mend(hp, max), censerMend)
    || same(heals, (hp, max, dose) => x.ww_can_heal(hp, max, dose), canHeal)
    || same(spends, (n) => x.ww_mana_spend(n), manaSpend)
    || same(bolts, (mana, ire) => x.ww_bolt_dmg(mana, ire), boltDmg);
  if (bad) throw new Error("mismatch: " + bad);
  STAIR.soak = (n) => x.ww_warden_soak(n);
  STAIR.mend = (hp, max) => x.ww_censer_mend(hp, max);
  STAIR.canHeal = (hp, max, dose) => x.ww_can_heal(hp, max, dose);
  STAIR.manaSpend = (n) => x.ww_mana_spend(n);
  STAIR.boltDmg = (mana, ire) => x.ww_bolt_dmg(mana, ire);
  STAIR.who.soak = "C";
  STAIR.who.can = "C";
}

async function loadBell() {
  const x = await instantiate("./polyitch/pkg-wat/bell.wasm");
  const pulls = [[0], [200], [350], [351], [800], [1000]];
  const bad = same(pulls, (n) => x.bell_pull(n), bellPull);
  if (bad) throw new Error("mismatch: " + bad);
  STAIR.pull = (n) => x.bell_pull(n);
  STAIR.who.pull = "WAT";
}

async function loadThreat() {
  const x = await instantiate("./polyitch/pkg-zig/threat.wasm");
  const marks = [[0, 0, 0], [1, 0, 0], [2, 3, 0], [2, 3, 4], [0, 1, 1]];
  const bad = same(marks, (d, s, c) => x.ww_threat(d, s, c), threatMark);
  if (bad) throw new Error("mismatch: " + bad);
  STAIR.threat = (d, s, c) => x.ww_threat(d, s, c);
  STAIR.who.threat = "Zig";
}

async function loadHum() {
  const x = await instantiate("./polyitch/pkg-wat/hum.wasm");
  const rows = [[0, 7], [6, 7], [3, 7], [0, 1], [-1, 4], [9, 4]];
  const bad = same(rows, (n, s) => x.hum_low(n, s), humLow)
    || same(rows, (n, s) => x.hum_high(n, s), humHigh);
  if (bad) throw new Error("mismatch: " + bad);
  STAIR.humLow = (n, s) => x.hum_low(n, s);
  STAIR.humHigh = (n, s) => x.hum_high(n, s);
  STAIR.who.hum = "WAT";
}

async function attempt(lang, fn) {
  try {
    await fn();
    PG.loaded[lang] = "ok";
  } catch (e) {
    const m = String(e && e.message || e);
    PG.loaded[lang] = /HTTP 404|Failed to fetch|NetworkError/.test(m) ? "absent" : m;
  }
}

export async function loadAll() {
  if (typeof WebAssembly === "undefined") {
    PG.loaded = { C: "no wasm", WAT: "no wasm", Zig: "no wasm", stair: "no wasm", bell: "no wasm", threat: "no wasm", hum: "no wasm" };
    return PG;
  }
  await Promise.all([
    attempt("C", loadC), attempt("WAT", loadWat), attempt("Zig", loadZig),
    attempt("stair", loadStair), attempt("bell", loadBell), attempt("threat", loadThreat),
    attempt("hum", loadHum),
    attempt("detail", loadDetail),
  ]);
  return PG;
}

export function jobsLine() {
  const w = RULES.who;
  const s = STAIR.who;
  return `C scores · WAT places a stone · Zig draws a letter · ${s.soak} soaks a blow · ${s.pull} pulls a bell · ${s.threat} weighs a landing · ${s.hum} hums the stair · ${s.can} closes a wound · running ${w.score}/${w.floor}/${w.draw}`;
}
