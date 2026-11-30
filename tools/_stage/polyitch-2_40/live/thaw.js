// Multi-stage thaw.
// Rime: a real letter under glaze. An adjacent word peels min(layers, word length).
//       At zero the letter is free and the scan runs again, so a chain can continue.
// Plug: a bone with no letter. It only cracks beside a spelling, and it never slides.
// Coffin: a timed pin. While it lasts the stone cannot be spelled, peeled or tipped.
// Tip: free letters slide toward `down`. Rime, plugs and coffin pins stay put.

import { findWords, isFree } from "./words.js";
import { kindAt } from "./bonuses.js";

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function makeLetter(letter, rime = 0) {
  return { letter, rime, plug: false, coffin: 0 };
}

export function makePlug() {
  return { letter: "", rime: 0, plug: true, coffin: 0, hp: 1 };
}

function dropFree(col) {
  const out = col.slice();
  let guard = 0;
  let moved = true;
  while (moved && guard++ < out.length + 1) {
    moved = false;
    for (let i = out.length - 2; i >= 0; i--) {
      if (isFree(out[i]) && out[i + 1] == null) {
        out[i + 1] = out[i];
        out[i] = null;
        moved = true;
      }
    }
  }
  return out;
}

// down: 0 north, 1 east, 2 south, 3 west. Index 0 of each line is the high end.
// Clockwise from above, +x east and +z south: the northwest cell goes to the northeast.
export function quarterTurn(floor, dir) {
  const n = floor.length;
  const span = n - 1;
  const next = Array.from({ length: n }, () => Array(n).fill(null));
  for (let z = 0; z < n; z++) {
    for (let x = 0; x < n; x++) {
      const cell = floor[z][x];
      if (!cell) continue;
      const nx = dir >= 0 ? span - z : z;
      const nz = dir >= 0 ? x : span - x;
      next[nz][nx] = cell;
    }
  }
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) floor[z][x] = next[z][x];
}

export function slide(floor, down) {
  const n = floor.length;
  const lines = [];
  if (down === 2 || down === 0) {
    for (let x = 0; x < n; x++) {
      const col = [];
      for (let z = 0; z < n; z++) col.push(floor[z][x]);
      lines.push(down === 2 ? col : col.reverse());
    }
  } else {
    for (let z = 0; z < n; z++) {
      const row = floor[z].slice();
      lines.push(down === 1 ? row : row.reverse());
    }
  }
  const fallen = lines.map(dropFree);
  if (down === 2) {
    for (let x = 0; x < n; x++) for (let z = 0; z < n; z++) floor[z][x] = fallen[x][z];
  } else if (down === 0) {
    for (let x = 0; x < n; x++) for (let z = 0; z < n; z++) floor[z][x] = fallen[x][n - 1 - z];
  } else if (down === 1) {
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) floor[z][x] = fallen[z][x];
  } else {
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) floor[z][x] = fallen[z][n - 1 - x];
  }
}

export function highCount(cells, down, span) {
  const edge = (span | 0) > 1 ? span - 1 : 7;
  let n = 0;
  for (const c of cells) {
    let dist = 0;
    if (down === 2) dist = edge - c.z;
    else if (down === 0) dist = c.z;
    else if (down === 1) dist = edge - c.x;
    else dist = c.x;
    if (dist >= 4) n++;
  }
  return n;
}

// A full row or column of free letters leaves, whether or not those letters spell.
function fullLineCells(floor) {
  const extra = [];
  const rows = new Set();
  const cols = new Set();
  let count = 0;
  const take = (cells, mark) => {
    if (!cells.every((c) => isFree(floor[c.z][c.x]))) return;
    count++;
    extra.push(...cells);
    mark();
  };
  const height = floor.length;
  const width = floor[0] ? floor[0].length : 0;
  for (let z = 0; z < height; z++) {
    const cells = [];
    for (let x = 0; x < width; x++) cells.push({ x, z });
    take(cells, () => rows.add(z));
  }
  for (let x = 0; x < width; x++) {
    const cells = [];
    for (let z = 0; z < height; z++) cells.push({ x, z });
    take(cells, () => cols.add(x));
  }
  return { extra, count, rows, cols };
}

// A clear is a straight run. A full line is the run whose span is the whole floor.
// A word is the same run, shorter. In each column a horizontal run occupied, that
// row index is a gap; free stones in that column, farther from the center than
// the gap, walk toward the center by the number of those gaps between them and
// the center. A vertical run is the transpose. A crossing cell is one gap on
// each axis. A neighbor beside the run does not move. Plugs, rime and coffin
// pins stay and block the walk. Rows settle before columns.
function stepsTowardCenter(p, cleared, n) {
  const center = (n - 1) / 2;
  const step = p < center ? 1 : p > center ? -1 : 0;
  if (!step) return 0;
  let count = 0;
  for (let i = p + step; i >= 0 && i < n; i += step) {
    if (cleared.has(i)) count++;
    if (step > 0 ? i >= center : i <= center) break;
  }
  return count;
}

function runSpan(has, x, z, dx, dz) {
  let span = 1;
  for (const sign of [-1, 1]) {
    let i = 1;
    while (has.has((x + sign * i * dx) + "," + (z + sign * i * dz))) {
      span++;
      i++;
    }
  }
  return span;
}

function clearGaps(removed,words=[]) {
  const has = new Set(removed.map((c) => c.x + "," + c.z));
  const byCol = new Map();
  const byRow = new Map();
  const twoH=new Set(),twoV=new Set();for(const w of words)if(w.cells.length===2){const set=w.cells[0].z===w.cells[1].z?twoH:twoV;for(const c of w.cells)set.add(c.x+','+c.z);}
  const add = (map, line, index) => {
    let gap = map.get(line);
    if (!gap) map.set(line, gap = new Set());
    gap.add(index);
  };
  // A run shorter than a word is not a clear on that axis. Two full rows
  // stacked on each other are two horizontal clears, not a vertical one.
  for (const c of removed) {
    if (runSpan(has, c.x, c.z, 1, 0) >= 3||twoH.has(c.x+','+c.z)) add(byCol, c.x, c.z);
    if (runSpan(has, c.x, c.z, 0, 1) >= 3||twoV.has(c.x+','+c.z)) add(byRow, c.z, c.x);
  }
  return { byCol, byRow };
}

function compactGaps(floor, byLine, axis) {
  if (!byLine.size) return;
  const n = floor.length;
  const center = (n - 1) / 2;
  const movers = [];
  for (let z = 0; z < n; z++) {
    for (let x = 0; x < n; x++) {
      const cell = floor[z][x];
      if (!isFree(cell)) continue;
      const cleared = byLine.get(axis === "z" ? x : z);
      if (!cleared || !cleared.size) continue;
      const p = axis === "z" ? z : x;
      const shift = stepsTowardCenter(p, cleared, n);
      if (!shift) continue;
      movers.push({ x, z, p, shift, cell });
      floor[z][x] = null;
    }
  }
  movers.sort((a, b) => a.shift - b.shift || Math.abs(a.p - center) - Math.abs(b.p - center) || a.p - b.p);
  for (const item of movers) {
    const step = item.p < center ? 1 : -1;
    let x = item.x;
    let z = item.z;
    let left = item.shift;
    while (left > 0) {
      const nx = axis === "z" ? x : x + step;
      const nz = axis === "z" ? z + step : z;
      if (nx < 0 || nz < 0 || nx >= n || nz >= n || floor[nz][nx]) break;
      x = nx;
      z = nz;
      left--;
    }
    floor[z][x] = item.cell;
  }
}

function compactClears(floor, removed,words=[]) {
  const { byCol, byRow } = clearGaps(removed,words);
  compactGaps(floor, byCol, "z");
  compactGaps(floor, byRow, "x");
}

export function peel(floor, words, peelFn, board) {
  const n = floor.length;
  let peeled = 0;
  let overflow = 0;
  let touched = false;
  for (const w of words) {
    const wells = !!(board && w.cells.some((c) => kindAt(board, c.x, c.z) === "rimewell"));
    const near = new Map();
    for (const c of w.cells) {
      for (const [dx, dz] of DIRS) {
        const x = c.x + dx;
        const z = c.z + dz;
        if (x < 0 || z < 0 || x >= n || z >= n) continue;
        if (w.cells.some((k) => k.x === x && k.z === z)) continue;
        near.set(x + "," + z, { x, z });
      }
    }
    let biteSum = 0;
    let bit = false;
    for (const cellPos of near.values()) {
      const cell = floor[cellPos.z][cellPos.x];
      if (!cell || cell.coffin > 0) continue;
      if (cell.plug) {
        cell.hp = (cell.hp | 0) - 1;
        if (cell.hp <= 0) floor[cellPos.z][cellPos.x] = null;
        bit = true;
        continue;
      }
      if ((cell.rime | 0) > 0) {
        const bite = peelFn(cell.rime, w.word.length);
        cell.rime -= bite;
        if (cell.rime < 0) cell.rime = 0;
        biteSum += bite;
        peeled += bite;
        bit = true;
        if (wells && cell.rime > 0) {
          cell.rime -= 1;
          biteSum += 1;
          peeled += 1;
        }
      }
    }
    if (bit) {
      touched = true;
      overflow += Math.max(0, w.word.length - biteSum);
    }
  }
  return { peeled, overflow, touched };
}

export function resolve(floor, dict, down, peelFn, board, wordPolicy) {
  const words = [];
  let peeled = 0;
  let overflow = 0;
  let touched = false;
  let high = 0;
  let chains = 0;
  let fullLines = 0;
  let devils = 0;
  let devilCombo = 0;
  const removed = [];
  for (let guard = 0; guard < floor.length; guard++) {
    let hits = findWords(floor, dict);
    const lines = fullLineCells(floor);
    if (wordPolicy) hits = wordPolicy(hits, floor, lines.extra);
    if (!hits.length && !lines.count) break;
    chains++;
    const shape = new Set();
    for (const c of lines.extra) shape.add(c.x + "," + c.z);
    for (const h of hits) {
      h.elevated = h.cells.length > 0 && h.cells.every((c) => shape.has(c.x + "," + c.z));
    }
    words.push(...hits);
    fullLines += lines.count;
    const wave = new Set(shape);
    for (const h of hits) for (const c of h.cells) wave.add(c.x + "," + c.z);
    const uniq = [...wave].map((k) => {
      const [x, z] = k.split(",").map(Number);
      return { x, z };
    });
    high += highCount(uniq, down, floor.length);
    if (hits.length) {
      const p = peel(floor, hits, peelFn, board);
      peeled += p.peeled;
      overflow += p.overflow;
      touched = touched || p.touched;
    }
    for (const c of uniq) {
      const cell = floor[c.z][c.x];
      if (cell) {
        removed.push({ x: c.x, z: c.z, letter: cell.letter || "", devil: !!cell.devil });
        if (cell.devil) {
          devils++;
          const inWord = hits.some((h) => h.cells.some((k) => k.x === c.x && k.z === c.z));
          if (inWord && shape.has(c.x + "," + c.z)) devilCombo++;
        }
      }
      floor[c.z][c.x] = null;
    }
    compactClears(floor, uniq,hits);
  }
  const emptied = floor.every((row) => row.every((c) => c == null));
  return { words, peeled, overflow, touched, high, chains, fullLines, emptied, devils, devilCombo, removed };
}

// down: 0 toward row 0, 1 toward the last column, 2 toward the last row, 3 toward column 0.
export function slideRect(grid, down) {
  const h = grid.length;
  const w = grid[0].length;
  if (down === 2) {
    for (let x = 0; x < w; x++) {
      const col = [];
      for (let z = 0; z < h; z++) col.push(grid[z][x]);
      const fallen = dropFree(col);
      for (let z = 0; z < h; z++) grid[z][x] = fallen[z];
    }
  } else if (down === 0) {
    for (let x = 0; x < w; x++) {
      const col = [];
      for (let z = h - 1; z >= 0; z--) col.push(grid[z][x]);
      const fallen = dropFree(col);
      for (let i = 0; i < h; i++) grid[h - 1 - i][x] = fallen[i];
    }
  } else if (down === 1) {
    for (let z = 0; z < h; z++) grid[z] = dropFree(grid[z].slice());
  } else {
    for (let z = 0; z < h; z++) {
      const fallen = dropFree(grid[z].slice().reverse());
      grid[z] = fallen.reverse();
    }
  }
}

// A quarter turn of a wall. The grid is padded to a square, bottom-aligned,
// turned, then read back. Cells that land above the wall come back as overflow.
export function turnWall(grid, dir) {
  const h = grid.length;
  const w = grid[0].length;
  const n = Math.max(h, w);
  const sq = Array.from({ length: n }, () => Array(n).fill(null));
  const row0 = n - h;
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) sq[row0 + r][c] = grid[r][c];
  quarterTurn(sq, dir);
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) grid[r][c] = null;
  const overflow = [];
  for (let z = 0; z < n; z++) {
    for (let x = 0; x < n; x++) {
      const cell = sq[z][x];
      if (!cell) continue;
      const row = z - row0;
      if (row >= 0 && row < h && x >= 0 && x < w) grid[row][x] = cell;
      else overflow.push({ row, col: x, cell });
    }
  }
  return overflow;
}

// Words and full lines on one wall. After each clear, free stones slide with
// that wall's gravity. The floor's center-walk is not used here.
export function resolveWall(grid, dict, down, wordPolicy) {
  const words = [];
  let fullLines = 0;
  let devils = 0;
  let devilCombo = 0;
  const removed = [];
  let chains = 0;
  const height = grid.length;
  for (let guard = 0; guard < height + 4; guard++) {
    let hits = findWords(grid, dict);
    const lines = fullLineCells(grid);
    if (wordPolicy) hits = wordPolicy(hits, grid, lines.extra);
    if (!hits.length && !lines.count) break;
    chains++;
    const shape = new Set();
    for (const c of lines.extra) shape.add(c.x + "," + c.z);
    for (const h of hits) {
      h.elevated = h.cells.length > 0 && h.cells.every((c) => shape.has(c.x + "," + c.z));
    }
    words.push(...hits);
    fullLines += lines.count;
    const wave = new Set(shape);
    for (const h of hits) for (const c of h.cells) wave.add(c.x + "," + c.z);
    for (const key of wave) {
      const [x, z] = key.split(",").map(Number);
      const cell = grid[z] && grid[z][x];
      if (cell) {
        removed.push({ x, z, letter: cell.letter || "", devil: !!cell.devil });
        if (cell.devil) {
          devils++;
          const inWord = hits.some((h) => h.cells.some((k) => k.x === x && k.z === z));
          if (inWord && shape.has(key)) devilCombo++;
        }
      }
      if (grid[z]) grid[z][x] = null;
    }
    slideRect(grid, down == null ? 2 : down);
  }
  const emptied = grid.every((row) => row.every((c) => c == null));
  return { words, fullLines, devils, devilCombo, removed, emptied, chains, high: 0, peeled: 0, overflow: 0, touched: false };
}

export function tickCoffin(floor) {
  for (const row of floor) {
    for (const c of row) if (c && c.coffin > 0) c.coffin--;
  }
}

export function layCoffin(floor, n, rng) {
  const frees = [];
  const span = floor.length;
  for (let z = 0; z < span; z++) {
    for (let x = 0; x < span; x++) if (isFree(floor[z][x])) frees.push([x, z]);
  }
  let laid = 0;
  for (let i = 0; i < n && frees.length; i++) {
    const j = Math.floor(rng() * frees.length);
    const [x, z] = frees.splice(j, 1)[0];
    floor[z][x].coffin = 3;
    laid++;
  }
  return laid;
}

const RIM_LETTERS = "ETAOINSR";

export function intrude(floor, rng, stage) {
  const edges = [];
  const n = floor.length;
  const last = n - 1;
  for (let i = 0; i < n; i++) edges.push([i, 0], [i, last], [0, i], [last, i]);
  for (let i = edges.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = edges[i];
    edges[i] = edges[j];
    edges[j] = tmp;
  }
  for (const [x, z] of edges) {
    if (floor[z][x]) continue;
    if (stage % 3 === 2) floor[z][x] = makePlug();
    else {
      const letter = RIM_LETTERS[Math.floor(rng() * RIM_LETTERS.length)];
      const layers = stage >= 5 ? 3 : stage >= 3 ? 2 : 1;
      floor[z][x] = makeLetter(letter, layers);
    }
    return true;
  }
  return false;
}
