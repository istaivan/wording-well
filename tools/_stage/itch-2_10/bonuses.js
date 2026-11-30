// Blessing squares on the 15×15 floor. One kind per cell.
// Letter weights add into that cell. Word weights on the cells a word covers
// multiply together. The layout is original: see docs/BLESSINGS.md.
// The published premium-square map is not used.

import { FLOOR, LAST } from "./geom.js";
import { letterValue } from "./score.js";
import { MARKS } from "./tallies.js";

export const PARCELS = { boneparcel: 'bones', ichorparcel: 'ichor', relicparcel: 'relics', shardparcel: 'shards' };
export const SHIFT_CLEARS = 8;

export const KINDS = {
  boneparcel: { mark: '+B', edge: '#fff2d5', fill: 'rgba(159,137,104,0.7)' },
  ichorparcel: { mark: '+I', edge: '#ff9cae', fill: 'rgba(112,25,52,0.7)' },
  relicparcel: { mark: '+R', edge: '#ffe28a', fill: 'rgba(120,83,15,0.7)' },
  shardparcel: { mark: '+S', edge: '#b3e8ff', fill: 'rgba(30,82,124,0.7)' },
  gleam:    { mark: "·", edge: "#f3e2a4", fill: "rgba(243,226,164,0.38)" },
  flare:    { mark: "✶", edge: "#e8b84a", fill: "rgba(232,184,74,0.42)" },
  cinder:   { mark: "+", edge: "#c4784a", fill: "rgba(196,120,74,0.40)" },
  oath:     { mark: "⌒", edge: "#c4b49a", fill: "rgba(196,180,154,0.30)" },
  vow:      { mark: "⌂", edge: "#6a3a52", fill: "rgba(106,58,82,0.50)" },
  hush:     { mark: "–", edge: "#1a1218", fill: "rgba(26,18,24,0.55)" },
  keepsake: { mark: "◇", edge: "#6e8f72", fill: "rgba(110,143,114,0.42)" },
  rimewell: { mark: "❄", edge: "#bad6de", fill: "rgba(186,214,222,0.45)" },
  keystone: { mark: "▣", edge: "#f3e2a4", fill: "rgba(243,226,164,0.62)" },
};

function ring(dx, dy) {
  const c = (FLOOR - 1) / 2;
  const pts = [];
  for (const sx of [1, -1]) {
    for (const sy of [1, -1]) {
      pts.push([c + sx * dx, c + sy * dy]);
      if (dx !== dy) pts.push([c + sx * dy, c + sy * dx]);
    }
  }
  return pts;
}

function fold(x, z) {
  const L = LAST;
  return [[x, z], [z, x], [L - x, z], [L - z, x], [x, L - z], [z, L - x], [L - x, L - z], [L - z, L - x]];
}

function place(map, kind, cells) {
  for (const [x, z] of cells) {
    if (x < 0 || z < 0 || x >= FLOOR || z >= FLOOR || x !== (x | 0) || z !== (z | 0)) {
      throw new Error("blessing off the floor " + kind + " " + x + "," + z);
    }
    const key = x + "," + z;
    if (map.has(key)) throw new Error("blessing overlap " + map.get(key) + " and " + kind + " at " + key);
    map.set(key, kind);
  }
}

export function createBoard() {
  const cells = new Map();
  place(cells, "gleam", ring(1, 2));
  place(cells, "flare", ring(2, 4));
  place(cells, "cinder", fold(1, 4));
  place(cells, "oath", ring(3, 5));
  place(cells, "vow", ring(5, 6));
  place(cells, "hush", ring(4, 1));
  place(cells, "keepsake", [[0, 5], [0, 9], [14, 5], [14, 9], [5, 0], [9, 0], [5, 14], [9, 14]]);
  place(cells, "rimewell", [[4, 8], [8, 4], [6, 10], [10, 6]]);
  place(cells, "keystone", [[7, 7]]);
  place(cells, 'boneparcel', [[3, 3], [11, 11]]);
  place(cells, 'ichorparcel', [[3, 7], [11, 7]]);
  place(cells, 'relicparcel', [[7, 3], [7, 11]]);
  place(cells, 'shardparcel', [[3, 11], [11, 3]]);
  return { cells, keystoneSpent: false, spentParcels: new Set(), clearWaves: 0, shifts: 0, shuffleSeed: 0x57454c4c };
}

// Parcels pay once per layout, even when several crossing words remove a cell.
// These small supplies are independent of score multipliers and deep-rime penalties.
export function collectParcels(board, removed) {
  const reward = { bones: 0, ichor: 0, relics: 0, shards: 0 };
  if (!board) return reward;
  board.spentParcels ||= new Set();
  for (const c of removed || []) {
    const key = c.x + ',' + c.z, resource = PARCELS[board.cells.get(key)];
    if (resource && !board.spentParcels.has(key)) {
      board.spentParcels.add(key);
      reward[resource]++;
    }
  }
  return reward;
}

// Defer floor shuffles until recursive wall-to-floor clears have all settled.
export function noteBoardClears(board, waves, settle = true) {
  board.clearWaves = (board.clearWaves || 0) + Math.max(0, waves | 0);
  if (!settle) return false;
  let changed = false;
  while (board.clearWaves >= SHIFT_CLEARS) {
    board.clearWaves -= SHIFT_CLEARS;
    const reserved = new Set(MARKS.map(m => m.x + ',' + m.z));
    // Round changes quarter-turn blessings; reserve every rotated shop mark too.
    for (const mark of MARKS) {
      let { x, z } = mark;
      for (let n = 0; n < 4; n++) { reserved.add(x + ',' + z); [x, z] = [z, LAST - x]; }
    }
    reserved.add('7,7');
    const spots = [];
    for (let z = 0; z < FLOOR; z++) for (let x = 0; x < FLOOR; x++) {
      const key = x + ',' + z;
      if (!reserved.has(key)) spots.push(key);
    }
    let seed = board.shuffleSeed >>> 0;
    for (let i = spots.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = Math.floor(seed / 4294967296 * (i + 1));
      [spots[i], spots[j]] = [spots[j], spots[i]];
    }
    const cells = new Map([['7,7', 'keystone']]);
    let i = 0;
    for (const kind of board.cells.values()) if (kind !== 'keystone') cells.set(spots[i++], kind);
    board.cells = cells;
    board.spentParcels = new Set();
    board.shuffleSeed = seed;
    board.shifts = (board.shifts || 0) + 1;
    changed = true;
  }
  return changed;
}

export function selfCheckParcels() {
  const failed = [], board = createBoard();
  const removed = boardCells(board).filter(c => PARCELS[c.kind]);
  const first = collectParcels(board, [...removed, ...removed]);
  if (Object.values(first).some(v => v !== 2)) failed.push('varied parcel awards');
  if (Object.values(collectParcels(board, removed)).some(Boolean)) failed.push('spent parcels paid again');
  const turned = turnBoard(board, 1);
  if (Object.values(collectParcels(turned, boardCells(turned))).some(Boolean)) failed.push('turn restored spent parcels');
  board.keystoneSpent = true;
  const before = JSON.stringify([...board.cells]);
  noteBoardClears(board, 7);
  if (before !== JSON.stringify([...board.cells])) failed.push('early shuffle');
  noteBoardClears(board, 1);
  if (before === JSON.stringify([...board.cells]) || board.spentParcels.size || !board.keystoneSpent) failed.push('shuffle/refill/keystone');
  for (let n = 0; n < 100; n++) {
    noteBoardClears(board, 8);
    if (board.cells.size !== 69 || board.cells.get('7,7') !== 'keystone') failed.push('layout conservation');
    if (MARKS.some(m => board.cells.has(m.x + ',' + m.z))) failed.push('shop mark covered');
    const count = {};
    for (const k of board.cells.values()) count[k] = (count[k] || 0) + 1;
    if (Object.keys(PARCELS).some(k => count[k] !== 2)) failed.push('resource lost');
  }
  return failed;
}

export function turnBoard(board, turns) {
  const n = ((turns % 4) + 4) % 4;
  if (!board || !board.cells || !n) return board;
  const cells = new Map();
  const spentParcels = new Set();
  const c = (FLOOR - 1) / 2;
  for (const [key, kind] of board.cells) {
    let x = Number(key.split(",")[0]);
    let z = Number(key.split(",")[1]);
    for (let i = 0; i < n; i++) {
      const nx = c + (z - c);
      const nz = c - (x - c);
      x = nx;
      z = nz;
    }
    const target = Math.round(x) + "," + Math.round(z);
    cells.set(target, kind);
    if (board.spentParcels?.has(key)) spentParcels.add(target);
  }
  return { ...board, cells, spentParcels, keystoneSpent: !!board.keystoneSpent };
}

export function kindAt(board, x, z) {
  if (!board || !board.cells) return null;
  return board.cells.get(x + "," + z) || null;
}

export function boardCells(board) {
  const out = [];
  if (!board) return out;
  for (const [key, kind] of board.cells) {
    const [x, z] = key.split(",").map(Number);
    out.push({ x, z, kind });
  }
  return out;
}

// A spelling that is also a full line doubles each letter before any square weighs it.
export const ELEVATED = 2;

// raw is the letters on the cells, not the expanded spelling.
// kinds[i] is the blessing under that letter, or null.
// A hush contributes 0. A blank stays 0 under gleam, flare and cinder.
// Keystone multiplies only while keystoneLive is set.
// opts.elevated doubles the base before gleam, flare, cinder, and hush.
export function weigh(raw, kinds, opts = {}) {
  const value = opts.value || letterValue;
  const keystoneLive = !!opts.keystoneLive;
  const chars = String(raw || "");
  let sum = 0;
  let wordFactor = 1;
  let hush = false;
  let letterWeight = false;
  let wordWeight = false;
  let usedKeystone = false;
  const seen = new Set();
  for (let i = 0; i < chars.length; i++) {
    const kind = (kinds && kinds[i]) || null;
    let base = value(chars[i]) | 0;
    if (opts.elevated) base *= ELEVATED;
    if (kind) seen.add(kind);
    if (kind === "hush") {
      hush = true;
      continue;
    }
    let factor = 1;
    let add = 0;
    if (kind === "gleam") { factor = 2; letterWeight = true; }
    else if (kind === "flare") { factor = 3; letterWeight = true; }
    else if (kind === "cinder") { add = base; letterWeight = true; }
    sum += base * factor + add;
    if (kind === "oath") { wordFactor *= 2; wordWeight = true; }
    else if (kind === "vow") { wordFactor *= 3; wordWeight = true; }
    else if (kind === "keystone" && keystoneLive) {
      wordFactor *= 2;
      wordWeight = true;
      usedKeystone = true;
    }
  }
  return { sum, wordFactor, hush, letterWeight, wordWeight, usedKeystone, kinds: seen };
}

export function kindsUnder(board, cells) {
  return (cells || []).map((c) => kindAt(board, c.x, c.z));
}

// Once per keepsake cell per clear, and only for a word of six or more.
export function keepsakeRelics(words, board) {
  const seen = new Set();
  for (const w of words || []) {
    if (!w || String(w.word || "").length < 6) continue;
    for (const c of w.cells || []) {
      if (kindAt(board, c.x, c.z) === "keepsake") seen.add(c.x + "," + c.z);
    }
  }
  return seen.size;
}

export function paintMark(ctx, kind, x, y, size) {
  const spec = KINDS[kind];
  if (!spec) return;
  ctx.fillStyle = spec.fill;
  ctx.fillRect(x, y, size, size);
  if (kind === "hush") {
    ctx.strokeStyle = "rgba(26,18,24,0.85)";
    ctx.lineWidth = Math.max(1, size / 16);
    ctx.beginPath();
    ctx.moveTo(x + 2, y + 2);
    ctx.lineTo(x + size - 2, y + size - 2);
    ctx.moveTo(x + size - 2, y + 2);
    ctx.lineTo(x + 2, y + size - 2);
    ctx.stroke();
  }
  ctx.strokeStyle = spec.edge;
  ctx.lineWidth = Math.max(2, size / 14);
  const inset = Math.max(2, size * 0.08);
  ctx.strokeRect(x + inset, y + inset, size - inset * 2, size - inset * 2);
  ctx.fillStyle = spec.edge;
  ctx.font = "bold " + Math.max(10, Math.floor(size * 0.42)) + "px Georgia";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(spec.mark, x + size / 2, y + size / 2);
}
