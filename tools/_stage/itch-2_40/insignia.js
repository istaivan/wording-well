// Veteran ranks and their insignia. A defender who holds while heroes fall takes scars;
// two make it a veteran (rank I), and further scars raise it to V. d.vet stays 0/1 because
// it is the blow bonus; the rank lives in d.tier. Rank thresholds are the JOBS.tier twin.
export const RANK_SCARS = [2, 4, 7, 11, 16];
export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
export const RANK_INK = ['', '#b07a4a', '#c8d2d8', '#e8b84a', '#ed8b4a', '#c6a4f0'];
export function tierOf(d) { return Math.max(d?.tier | 0, d?.vet ? 1 : 0); }
export function nextRankScars(tier) { return RANK_SCARS[tier] ?? null; }

// 3x5 pixel glyphs: I and V are all a rank badge needs.
const GLYPH = { I: ['1', '1', '1', '1', '1'], V: ['101', '101', '101', '101', '010'] };
function numeral(ctx, text, x, y, px) {
  let at = x;
  for (const ch of text) {
    const rows = GLYPH[ch];
    rows.forEach((row, r) => [...row].forEach((on, c) => { if (on === '1') ctx.fillRect(at + c * px, y + r * px, px, px); }));
    at += (rows[0].length + 1) * px;
  }
  return at - x - px;
}
export function numeralWidth(text, px = 1) { return [...text].reduce((n, ch) => n + (GLYPH[ch][0].length + 1) * px, 0) - px; }

// The rank square: dark plate, rank-coloured rim, numeral. (x, y) is its top-left.
export function paintRankSquare(ctx, tier, x, y, px = 1) {
  if (tier < 1) return 0;
  const text = ROMAN[tier], w = numeralWidth(text, px) + 4 * px, h = 9 * px;
  ctx.fillStyle = '#1a1218'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = RANK_INK[tier];
  ctx.fillRect(x, y, w, px); ctx.fillRect(x, y + h - px, w, px); ctx.fillRect(x, y, px, h); ctx.fillRect(x + w - px, y, px, h);
  numeral(ctx, text, x + 2 * px, y + 2 * px, px);
  return w;
}

// Chevrons above the head: one per rank to three, a rocker arc under them at IV and V,
// and a star over them at V. (x, y) is the chevrons' top-left; 9 px wide at px 1.
export function paintChevrons(ctx, tier, x, y, px = 1) {
  if (tier < 1) return;
  ctx.fillStyle = RANK_INK[tier];
  const stripes = Math.min(3, tier);
  for (let i = 0; i < stripes; i++) {
    const top = y + i * 2 * px;
    ctx.fillRect(x, top + 2 * px, 2 * px, px); ctx.fillRect(x + 2 * px, top + px, 2 * px, px);
    ctx.fillRect(x + 4 * px, top, px, px);
    ctx.fillRect(x + 5 * px, top + px, 2 * px, px); ctx.fillRect(x + 7 * px, top + 2 * px, 2 * px, px);
  }
  if (tier >= 4) {
    const base = y + stripes * 2 * px + 2 * px;
    ctx.fillRect(x, base, px, px); ctx.fillRect(x + px, base + px, 7 * px, px); ctx.fillRect(x + 8 * px, base, px, px);
    if (tier >= 5) { ctx.fillRect(x + px, base + 2 * px, 7 * px, px); }
  }
  if (tier >= 5) {
    ctx.fillStyle = '#f3e2a4';
    const sx = x + 4 * px, sy = y - 4 * px;
    ctx.fillRect(sx, sy, px, 3 * px); ctx.fillRect(sx - px, sy + px, 3 * px, px);
  }
}

// Both together at a readable size, for the deck and the chart.
export function paintInsignia(ctx, tier, x, y, px = 2) {
  paintChevrons(ctx, tier, x, y + 4 * px, px);
  paintRankSquare(ctx, tier, x + 11 * px, y + 4 * px, px);
}

export function selfCheck() {
  const failed = [], boxes = [], ctx = { fillRect: (...a) => boxes.push(a), set fillStyle(v) { this._f = v; }, get fillStyle() { return this._f; } };
  if (tierOf({ vet: 1 }) !== 1 || tierOf({ vet: 1, tier: 3 }) !== 3 || tierOf({}) !== 0) failed.push('tier of');
  if (nextRankScars(1) !== 4 || nextRankScars(5) !== null) failed.push('next rank');
  let last = 0;
  for (let t = 1; t <= 5; t++) { boxes.length = 0; paintChevrons(ctx, t, 0, 10); if (boxes.length <= last && t !== 4) failed.push('chevrons do not grow at ' + t); last = boxes.length; }
  boxes.length = 0; if (paintRankSquare(ctx, 0, 0, 0) !== 0 || boxes.length) failed.push('rank square for a recruit');
  if (new Set(RANK_INK.slice(1)).size !== 5) failed.push('rank colours repeat');
  return failed;
}
