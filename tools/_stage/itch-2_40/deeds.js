// Local deeds. The ids are stable so a later Steam list can use the same names.
// Nothing here talks to Steam. The glass shows the title only.

export const DEED_KEY = "wording-well-deeds";
export const BEST_KEY = "wording-well-best";
export const HALL_KEY = "wording-well-hall";
export const HALL_LEN = 20;
// The short-word policy (Ask, Collect, Stake) the player last chose. Kept across runs and launches.
export const WAGER_KEY = "wording-well-wager-mode";
const WAGER_CHOICES = ["ask", "collect", "stake"];

export const DEEDS = [
  ["first-gleam", "Gleam"],
  ["first-flare", "Flare"],
  ["first-oath", "Oath"],
  ["first-vow", "Vow"],
  ["hush-still-pays", "Through the hush"],
  ["keepsake", "Keepsake"],
  ["rimewell", "Rimewell"],
  ["keystone", "Keystone"],
  ["two-measures", "Two measures"],
  ["stacked", "Stacked"],
  ["long-table", "The long table"],
  ["three-kinds", "Three kinds"],
  ["clear-well", "The well is clear"],
  ["score-1000", "A thousand"],
  ["score-5000", "Five thousand"],
  ["slid", "Tipped"],
  ["seven-letters", "Seven letters"],
  ["carved-whole", "Carved whole"],
  ["veteran", "A veteran"],
  ["the-stair-keeps", "The stair keeps its dead"],
];

const TITLE = new Map(DEEDS);

export function unlockedBy(ev) {
  const ids = [];
  const kinds = (ev && ev.kinds) || new Set();
  if (kinds.has("gleam")) ids.push("first-gleam");
  if (kinds.has("flare")) ids.push("first-flare");
  if (kinds.has("oath")) ids.push("first-oath");
  if (kinds.has("vow")) ids.push("first-vow");
  if (ev && ev.hushPays) ids.push("hush-still-pays");
  if (ev && ev.keepsake) ids.push("keepsake");
  if (ev && ev.rimewell) ids.push("rimewell");
  if (ev && ev.keystone) ids.push("keystone");
  if (ev && ev.twoMeasures) ids.push("two-measures");
  if (ev && ev.stacked) ids.push("stacked");
  if (ev && ev.longTable) ids.push("long-table");
  if (kinds.size >= 3) ids.push("three-kinds");
  if (ev && ev.cleared) ids.push("clear-well");
  if (ev && (ev.score | 0) >= 1000) ids.push("score-1000");
  if (ev && (ev.score | 0) >= 5000) ids.push("score-5000");
  if (ev && ev.slid) ids.push("slid");
  if (ev && ev.seven) ids.push("seven-letters");
  if (ev && ev.carved) ids.push("carved-whole");
  if (ev && ev.veteran) ids.push("veteran");
  if (ev && ev.salvage) ids.push("the-stair-keeps");
  return ids;
}

function storage() {
  try {
    if (typeof window === "undefined" || typeof localStorage === "undefined") return null;
    return localStorage;
  } catch {
    return null;
  }
}

function desktop() {
  try {
    if (typeof window === "undefined" || !window.dpsDesktop) return null;
    return window.dpsDesktop;
  } catch {
    return null;
  }
}

function readIds() {
  const store = storage();
  if (!store) return new Set();
  try {
    const raw = store.getItem(DEED_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function writeIds(set) {
  const json = JSON.stringify([...set]);
  const store = storage();
  if (store) {
    try { store.setItem(DEED_KEY, json); } catch { /* private mode */ }
  }
  const desk = desktop();
  if (desk && desk.save) desk.save(DEED_KEY, json);
}

export function noteClear(ev) {
  const have = readIds();
  const titles = [];
  for (const id of unlockedBy(ev)) {
    if (have.has(id)) continue;
    have.add(id);
    titles.push(TITLE.get(id) || id);
  }
  if (titles.length) writeIds(have);
  return titles;
}

export function rememberBest(score) {
  const store = storage();
  const prev = store ? Number(store.getItem(BEST_KEY) || 0) : 0;
  const next = Math.max(prev, score | 0);
  if (store && next !== prev) {
    try { store.setItem(BEST_KEY, String(next)); } catch { /* private mode */ }
  }
  if (next !== prev) {
    const desk = desktop();
    if (desk && desk.save) desk.save(BEST_KEY, String(next));
  }
  return Math.max(next, score | 0);
}

export function carveLetters(raw) {
  const letters = String(raw || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3);
  return (letters + "···").slice(0, 3);
}

function cleanHall(rows) {
  if (!Array.isArray(rows)) return [];
  const seen = new Set();
  const out = [];
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const score = row.score | 0;
    if (score <= 0) continue;
    const name = carveLetters(row.name);
    const seq = row.seq | 0;
    const id = name + "\0" + score + "\0" + seq;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ name, score, seq });
  }
  out.sort((a, b) => (b.score - a.score) || (a.seq - b.seq));
  return out.slice(0, HALL_LEN);
}

export function hallQualifies(score, rows) {
  const n = score | 0;
  if (n <= 0) return false;
  const list = cleanHall(rows);
  if (list.length < HALL_LEN) return true;
  return n > list[list.length - 1].score;
}

export function hallPlace(rows, score, name) {
  const list = cleanHall(rows);
  if (!hallQualifies(score, list)) return list;
  const seq = list.reduce((m, row) => Math.max(m, row.seq), 0) + 1;
  list.push({ name: carveLetters(name), score: score | 0, seq });
  list.sort((a, b) => (b.score - a.score) || (a.seq - b.seq));
  return list.slice(0, HALL_LEN);
}

export function hallMerge(pageRows, diskRows) {
  return cleanHall([...(Array.isArray(pageRows) ? pageRows : []), ...(Array.isArray(diskRows) ? diskRows : [])]);
}

export function hallBoard(rows) {
  const list = cleanHall(rows);
  const board = [];
  for (let i = 0; i < HALL_LEN; i++) {
    const row = list[i];
    board.push(row
      ? { place: i + 1, name: row.name, score: row.score, empty: false }
      : { place: i + 1, name: "···", score: 0, empty: true });
  }
  return board;
}

// Pixels per millisecond while the twenty's own window is moving.
export function hallGlide(top, height, view, dt, hold) {
  const half = Math.floor(height / 2);
  const y = top | 0;
  if (hold || half <= (view | 0) + 1 || !(dt > 0)) return y;
  let next = y + Math.max(1, Math.round(dt * 0.018));
  if (next >= half) next -= half;
  if (next < 0) next = 0;
  return next;
}

export function readHall() {
  const store = storage();
  if (!store) return [];
  try {
    return cleanHall(JSON.parse(store.getItem(HALL_KEY) || "[]"));
  } catch {
    return [];
  }
}

export function writeHall(rows) {
  const list = cleanHall(rows);
  const json = JSON.stringify(list);
  const store = storage();
  if (store) {
    try { store.setItem(HALL_KEY, json); } catch { /* private mode */ }
  }
  const desk = desktop();
  if (desk && desk.save) desk.save(HALL_KEY, json);
  return list;
}

// Wipes the twenty and the best score, in the page store and on disk. Deeds stay.
// hydrateSaves merges by max and union, so the disk copy must be wiped too.
export function wipeScores() {
  const store = storage();
  if (store) {
    try { store.setItem(HALL_KEY, "[]"); store.setItem(BEST_KEY, "0"); } catch { /* private mode */ }
  }
  const desk = desktop();
  if (desk && desk.save) {
    desk.save(HALL_KEY, "[]");
    desk.save(BEST_KEY, "0");
  }
  return readHall();
}

export function carveHall(score, name) {
  const before = readHall();
  if (!hallQualifies(score, before)) return before;
  return writeHall(hallPlace(before, score, name));
}

export function readWagerMode() {
  const store = storage();
  let mode = "";
  try { mode = store ? store.getItem(WAGER_KEY) || "" : ""; } catch { /* private mode */ }
  return WAGER_CHOICES.includes(mode) ? mode : "ask";
}

export function saveWagerMode(mode) {
  if (!WAGER_CHOICES.includes(mode)) return readWagerMode();
  const store = storage();
  if (store) {
    try { store.setItem(WAGER_KEY, mode); } catch { /* private mode */ }
  }
  const desk = desktop();
  if (desk && desk.save) desk.save(WAGER_KEY, mode);
  return mode;
}

export async function hydrateSaves() {
  const desk = desktop();
  const store = storage();
  if (!desk || !desk.load || !store) return;
  try {
    const best = await desk.load(BEST_KEY);
    if (best != null) {
      const n = Math.max(Number(store.getItem(BEST_KEY) || 0), Number(best || 0));
      store.setItem(BEST_KEY, String(n));
    }
  } catch { /* the page still has its own best */ }
  try {
    const raw = await desk.load(DEED_KEY);
    const fromDisk = raw ? JSON.parse(raw) : [];
    const merged = readIds();
    if (Array.isArray(fromDisk)) for (const id of fromDisk) merged.add(id);
    store.setItem(DEED_KEY, JSON.stringify([...merged]));
  } catch { /* deeds stay in the page store */ }
  try {
    const raw = await desk.load(HALL_KEY);
    const fromDisk = raw ? JSON.parse(raw) : [];
    store.setItem(HALL_KEY, JSON.stringify(hallMerge(readHall(), fromDisk)));
  } catch { /* the twenty stay in the page store */ }
  try {
    // The page's own choice wins; the disk copy fills a fresh page store.
    const mode = await desk.load(WAGER_KEY);
    if (WAGER_CHOICES.includes(mode) && !store.getItem(WAGER_KEY)) store.setItem(WAGER_KEY, mode);
  } catch { /* Ask stays the default */ }
}
