// Three-letter spellings get two further locks to grow. Time and rescans do not age them.
// Growth patience: a short word waits only while it can still grow. It needs an open
// square at one end and a letter that makes a longer word there. A four-letter word
// that can grow waits one lock. Five and longer, and any word on a full line, leave now.
// Held short words: a three-letter word outside the range's theme does not leave alone.
// Its stones stay as material until a longer word or a full line takes them, or until
// the grid grows crowded: past CROWD of its squares filled, held words take the usual patience.
export const CROWD = 0.5;
export function fillOf(grid) {
  let filled = 0, all = 0;
  for (const row of grid) for (const c of row) { all++; if (c) filled++; }
  return { filled, all };
}
export function crowdOf(grid) {
  const { filled, all } = fillOf(grid);
  return all ? filled / all : 0;
}
import { JOBS } from './language-jobs.js';
export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export function createSpellingState() { return { grids: new WeakMap(), ids: new WeakMap(), heldBy: new WeakMap(), serial: 0 }; }

// Which ends of a spelling are open squares, and which letters there spell longer.
export function growthOf(hit, grid, dict) {
  const a = hit.cells, horizontal = a.length < 2 || a[0].z === a[1].z;
  const dx = horizontal ? 1 : 0, dz = horizontal ? 0 : 1;
  const head = a[0], tail = a[a.length - 1];
  const open = (x, z) => z >= 0 && x >= 0 && z < grid.length && x < (grid[0] || []).length && !grid[z][x];
  const word = hit.word;
  let after = '', before = '';
  if (dict && open(tail.x + dx, tail.z + dz)) for (const ch of ALPHABET) if (dict.has(word + ch)) after += ch;
  if (dict && open(head.x - dx, head.z - dz)) for (const ch of ALPHABET) if (dict.has(ch + word)) before += ch;
  return { after, before, grows: !!(after || before) };
}

export function chooseWords(hits, grid, lines, state, drops, grace = 2, growth = null) {
  // Crossing words survive; a substring of a longer spelling does not pay twice.
  const longest = hits.filter(h => !hits.some(other => {
    const a=h.cells,b=other.cells, horizontal=a[0].z===a[1].z;
    if(horizontal!==(b[0].z===b[1].z))return false;
    const axis=horizontal?'x':'z', fixed=horizontal?'z':'x';
    return a[0][fixed]===b[0][fixed] && JOBS.contains(a[0][axis],a.length,b[0][axis],b.length);
  }));
  if (!state) return longest;
  let seen = state.grids.get(grid);
  if (!seen) { seen = new Map(); state.grids.set(grid, seen); }
  const present = new Set(), full = new Set(lines.map(c => c.x + ',' + c.z));
  const held = [];
  const fill = fillOf(grid);
  const crowded = !!(growth && growth.hold) && !!JOBS.crowded(fill.filled, fill.all, Math.round(1000 * (growth.crowd == null ? CROWD : growth.crowd)));
  const ready = longest.filter(hit => {
    const n = hit.word.length;
    if (n > 4 || (n === 4 && !growth)) {growth?.decide?.(hit,grid,drops,false);return true;}
    const key = hit.cells.map(c => {
      const cell = grid[c.z][c.x];
      if (!state.ids.has(cell)) state.ids.set(cell, ++state.serial);
      return state.ids.get(cell) + ':' + cell.letter;
    }).join('|');
    present.add(key);
    if (!seen.has(key)) seen.set(key, drops);
    const onLine = +hit.cells.every(c => full.has(c.x + ',' + c.z));
    const waited = drops - seen.get(key);
    if (!growth) return n===2?!!onLine||waited>=1:!!JOBS.admit(n, waited + 2 - grace, onLine);
    const grows = growthOf(hit, grid, growth.dict).grows;
    hit.grows = grows;
    const decision=growth.decide?.(hit,grid,drops,grows);
    if(decision!=null)return decision;
    if(n===2)return !!onLine||!grows||waited>=1;
    if (growth.hold && JOBS.held(n, onLine, +(growth.theme || []).includes(hit.word)) && !crowded && waited<grace) {
      held.push(hit);
      return false;
    }
    return !!JOBS.patience(n, waited, onLine, +grows, grace);
  });
  for (const key of seen.keys()) if (!present.has(key)) seen.delete(key);
  if (state) { state.held = held; if (state.heldBy) state.heldBy.set(grid, held); }
  return ready;
}
