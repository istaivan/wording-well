// The deck's two diagrams, drawn from the game's own tables so a new binding,
// ware or discipline appears here the moment it exists in the shop.
//   Forge chart: words -> bones, ichor, relics, shards -> marked wares -> bindings.
//   Veteran's road: two heroes fall on a landing -> a veteran -> one discipline.
import { RECIPES, paintBinding } from './crafting.js';
import { DISCIPLINES, paintDiscipline } from './training.js';
import { WARES } from './tomb.js';
import { gateFor, paintTally } from './tallies.js';
import { RANK_SCARS, ROMAN, paintInsignia } from './insignia.js';

export const PURSES = ['bones', 'ichor', 'relics', 'shards'];
const PURSE_INK = { bones: '#efe6d6', ichor: '#b84a5a', relics: '#e8b84a', shards: '#9fd4ff' };
// Where each purse comes from on the word side. Matches the length ladder in tomb.js.
const PURSE_FROM = { bones: 'any word; four letters pay two', ichor: 'five letters or more', relics: 'seven letters, lines, carved words', shards: 'J, Q, X, Z or a blank' };
const short = cost => Object.entries(cost).map(([k, n]) => n + ' ' + (n === 1 ? k.replace(/s$/, '') : k)).join(', ');

// Nodes and edges, in drawing order. Pure data: testable without a canvas.
export function forgeChart(w = 880) {
  const parts = [...new Set(Object.values(RECIPES).flatMap(r => r.parts))];
  const recipes = Object.entries(RECIPES);
  const nodes = [{ id: 'words', kind: 'words', x: 18, y: 190, w: 104, h: 46, label: 'Words' }];
  PURSES.forEach((p, i) => nodes.push({ id: p, kind: 'purse', x: 160, y: 52 + i * 92, w: 118, h: 40, label: p }));
  const wareStep = Math.min(62, 340 / Math.max(1, parts.length));
  parts.forEach((p, i) => nodes.push({ id: p, kind: 'ware', x: 330, y: 44 + i * wareStep, w: 170, h: 38, label: p, mark: gateFor(p), cost: WARES[p] || {} }));
  const step = Math.min(42, 360 / Math.max(1, recipes.length));
  recipes.forEach(([id, r], i) => nodes.push({ id, kind: 'binding', x: w - 318, y: 36 + i * step, w: 300, h: step - 6, label: r.name, cost: r.cost, parts: r.parts }));
  const edges = [];
  for (const p of PURSES) edges.push({ from: 'words', to: p, kind: 'earn' });
  for (const n of nodes.filter(n => n.kind === 'ware')) for (const k of Object.keys(n.cost)) edges.push({ from: k, to: n.id, kind: 'buy' });
  for (const n of nodes.filter(n => n.kind === 'binding')) {
    for (const p of n.parts) edges.push({ from: p, to: n.id, kind: 'part' });
    for (const k of Object.keys(n.cost)) edges.push({ from: k, to: n.id, kind: 'pay' });
  }
  return { nodes, edges };
}

export function veteranChart(w = 880) {
  const list = Object.entries(DISCIPLINES);
  const nodes = [
    { id: 'clears', kind: 'words', x: 18, y: 180, w: 120, h: 46, label: 'Words' },
    { id: 'fall', kind: 'step', x: 176, y: 180, w: 168, h: 46, label: 'Two heroes fall' },
    { id: 'vet', kind: 'step', x: 382, y: 180, w: 120, h: 46, label: 'Veteran' },
    { id: 'relics', kind: 'purse', x: 382, y: 300, w: 120, h: 40, label: 'relics' },
  ];
  const step = Math.min(58, 370 / Math.max(1, list.length));
  list.forEach(([id, d], i) => nodes.push({ id, kind: 'discipline', x: w - 318, y: 34 + i * step, w: 300, h: step - 8, label: d.name, cost: d.cost, who: d.types ? d.types.join(' or ') + ' only' : 'any defender' }));
  const edges = [{ from: 'clears', to: 'fall', kind: 'earn' }, { from: 'fall', to: 'vet', kind: 'part' }, { from: 'clears', to: 'relics', kind: 'earn' }];
  for (const [id, d] of list) { edges.push({ from: 'vet', to: id, kind: 'part' }); for (const k of Object.keys(d.cost)) edges.push({ from: k, to: id, kind: 'pay' }); }
  return { nodes, edges };
}

// Which nodes belong to the chain that ends at `focus` (walking edges backward).
export function chainOf(chart, focus) {
  const lit = new Set([focus]);
  let grew = true;
  while (grew) { grew = false; for (const e of chart.edges) if (lit.has(e.to) && !lit.has(e.from)) { lit.add(e.from); grew = true; } }
  return lit;
}

const EDGE_INK = { earn: '#6e8f78', buy: '#8a7a6a', part: '#e8b84a', pay: '#7a8ab8' };
function edge(ctx, a, b, kind, on) {
  const x1 = a.x + a.w, y1 = a.y + a.h / 2, x2 = b.x, y2 = b.y + b.h / 2, mid = (x1 + x2) / 2;
  ctx.save();
  ctx.globalAlpha = on ? 0.95 : 0.12;
  ctx.strokeStyle = EDGE_INK[kind];
  ctx.lineWidth = on ? (kind === 'part' ? 3 : 2) : 1;
  if (kind === 'pay') ctx.setLineDash?.([5, 4]);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.bezierCurveTo(mid, y1, mid, y2, x2, y2); ctx.stroke();
  ctx.restore();
}
function node(ctx, n, on) {
  ctx.save();
  ctx.globalAlpha = on ? 1 : 0.3;
  ctx.fillStyle = n.kind === 'binding' || n.kind === 'discipline' ? '#2a2026' : '#211a1e';
  ctx.fillRect(n.x, n.y, n.w, n.h);
  ctx.strokeStyle = n.kind === 'purse' ? PURSE_INK[n.id] : on ? '#f3e2a4' : '#604a58';
  ctx.lineWidth = on ? 2 : 1;
  ctx.strokeRect(n.x + 0.5, n.y + 0.5, n.w - 1, n.h - 1);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const cy = n.y + n.h / 2, size = Math.min(26, n.h - 6);
  let tx = n.x + 8;
  if (n.kind === 'binding') { paintBinding(ctx, n.id, tx, cy - size / 2, size); tx += size + 8; }
  if (n.kind === 'discipline') { paintDiscipline(ctx, n.id, tx, cy - size / 2, size); tx += size + 8; }
  if (n.kind === 'ware' && n.mark) { paintTally(ctx, n.mark, tx - 4, cy - 14, 28); tx += 28; }
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; // the icon painters move both
  ctx.fillStyle = n.kind === 'purse' ? PURSE_INK[n.id] : '#f3e2a4';
  ctx.font = (n.kind === 'binding' || n.kind === 'discipline' ? 'bold 14px' : '15px') + ' Georgia';
  ctx.fillText(n.label, tx, cy - (n.cost || n.who ? 7 : 0));
  ctx.font = '11px Georgia'; ctx.fillStyle = '#c4b49a';
  const sub = n.kind === 'discipline' ? n.who + ' · ' + short(n.cost) : n.cost ? (n.parts ? n.parts.join(' + ') + ' · ' : n.mark ? n.mark.id + ' mark · ' : '') + short(n.cost) : '';
  if (sub) ctx.fillText(sub, tx, cy + 8);
  ctx.restore();
}

function paint(ctx, chart, focusIds, t, heading) {
  const focus = focusIds[Math.floor(t / 1800) % focusIds.length];
  const lit = chainOf(chart, focus), byId = new Map(chart.nodes.map(n => [n.id, n]));
  for (const e of chart.edges) edge(ctx, byId.get(e.from), byId.get(e.to), e.kind, lit.has(e.from) && lit.has(e.to));
  for (const n of chart.nodes) node(ctx, n, lit.has(n.id));
  ctx.fillStyle = '#c4b49a'; ctx.font = '12px Georgia'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(heading, 18, 22);
  return focus;
}

export function paintForgeChart(ctx, w, h, t) {
  const chart = forgeChart(w), focus = paint(ctx, chart, Object.keys(RECIPES), t, 'gold: parts · dashed: the purse · a ware opens when its floor mark is scored');
  const purses = chart.nodes.filter(n => n.kind === 'purse');
  ctx.font = '10px Georgia'; ctx.fillStyle = '#8f8070'; ctx.textAlign = 'left';
  for (const n of purses) ctx.fillText(PURSE_FROM[n.id], n.x, n.y + n.h + 12);
  return focus;
}
export function paintVeteranChart(ctx, w, h, t) {
  const focus = paint(ctx, veteranChart(w), Object.keys(DISCIPLINES), t, 'a defender who holds while two heroes fall chooses once');
  // The rank ladder: every further scar band raises the insignia and one more life.
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  RANK_SCARS.forEach((scars, i) => {
    const x = 30 + i * 96, y = 362, lit = Math.floor(t / 900) % RANK_SCARS.length >= i;
    ctx.globalAlpha = lit ? 1 : 0.35;
    paintInsignia(ctx, i + 1, x, y, 2);
    ctx.fillStyle = '#f3e2a4'; ctx.font = '12px Georgia'; ctx.fillText(ROMAN[i + 1] + ' · ' + scars + ' scars', x + 20, y + 40);
    ctx.globalAlpha = 1;
  });
  ctx.fillStyle = '#c4b49a'; ctx.font = '11px Georgia'; ctx.textAlign = 'left'; ctx.fillText('each rank past I: one more life', 30, 352);
  return focus;
}

export function selfCheck() {
  const failed = [], f = forgeChart(), v = veteranChart(), has = (c, id) => c.nodes.some(n => n.id === id);
  for (const [id, r] of Object.entries(RECIPES)) {
    if (!has(f, id)) failed.push('chart lost binding ' + id);
    for (const p of r.parts) if (!f.edges.some(e => e.from === p && e.to === id)) failed.push('chart lost part ' + p + ' of ' + id);
    for (const k of Object.keys(r.cost)) if (!f.edges.some(e => e.from === k && e.to === id)) failed.push('chart lost cost ' + k + ' of ' + id);
    const chain = chainOf(f, id);
    if (!chain.has('words') || !r.parts.every(p => chain.has(p))) failed.push('chain incomplete ' + id);
  }
  for (const n of f.nodes.filter(n => n.kind === 'ware')) { if (!n.mark) failed.push('ware without mark ' + n.id); for (const k of Object.keys(WARES[n.id] || {})) if (!f.edges.some(e => e.from === k && e.to === n.id)) failed.push('ware cost ' + n.id); }
  for (const id of Object.keys(DISCIPLINES)) if (!has(v, id) || !chainOf(v, id).has('vet')) failed.push('road lost ' + id);
  for (const c of [f, v]) for (const n of c.nodes) if (n.x < 0 || n.x + n.w > 880 || n.y < 28 || n.y + n.h > 412) failed.push('off the card ' + n.id);
  return failed;
}
