// Read-only presentation of existing timers and combat values.
import { DEVIL_HOLD, ICE_HOLD } from './rim.js';

export function warningReadout(g) {
  const now = g.clock || 0;
  let devil = Infinity, ice = Infinity;
  for (const row of g.floor || []) for (const c of row) {
    if (c?.devil && c.devilAt != null && g.ironPay && !g.rim && !(g.honey > 0)) devil = Math.min(devil, DEVIL_HOLD - (now - c.devilAt));
  }
  for (const grid of [g.floor || [], ...(g.walls || [])]) for (const row of grid) for (const c of row) {
    if (c?.ice && c.iceAt != null) ice = Math.min(ice, ICE_HOLD - (now - c.iceAt));
  }
  const notes = [];
  if (Number.isFinite(devil)) notes.push('Red square: ' + Math.max(0, Math.ceil(devil)) + 's to iron');
  if (Number.isFinite(ice)) notes.push('Pale light: ' + Math.max(0, Math.ceil(ice)) + 's to frost');
  return { text: notes.join(' · '), urgent: Math.min(devil, ice) <= 4 };
}

export function createCombatInk() {
  let memory = new WeakMap();
  return {
    reset() { memory = new WeakMap(); },
    observe(actor, clock) {
      const hp = actor.hp || 0, mana = actor.mana || 0;
      let old = memory.get(actor);
      if (!old || clock < old.clock) old = { hp, mana, clock, marks: [] };
      old.marks = old.marks.filter(m => clock - m.at < 1.25);
      for (const [kind, delta] of [['life', hp - old.hp], ['mana', mana - old.mana]]) {
        if (delta) old.marks.push({ kind, delta, at: clock });
      }
      old.hp = hp; old.mana = mana; old.clock = clock;
      old.marks = old.marks.slice(-3);
      memory.set(actor, old);
      return old.marks;
    },
  };
}

export function paintIronBand(ctx, width, height) {
  ctx.fillStyle = '#34252b'; ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#de826b'; ctx.fillRect(0, 0, width, 2); ctx.fillRect(0, height - 2, width, 2);
  for (let x = 0; x < width; x += 24) {
    ctx.fillStyle = '#996b61'; ctx.fillRect(x + 1, 4, 2, height - 8);
    ctx.fillStyle = '#ead5ac'; ctx.fillRect(x + 10, 5, 3, 3); ctx.fillRect(x + 10, height - 8, 3, 3);
    ctx.fillStyle = '#9e3546';
    ctx.beginPath(); ctx.moveTo(x + 16, 4); ctx.lineTo(x + 22, height / 2); ctx.lineTo(x + 16, height - 4); ctx.closePath(); ctx.fill();
  }
}

export function selfCheckEnrichment() {
  const failed = [], ink = createCombatInk(), actor = { hp: 8, mana: 4 };
  if (ink.observe(actor, 0).length) failed.push('spawn should not flash');
  actor.hp = 5; actor.mana = 3;
  let marks = ink.observe(actor, 1);
  if (marks.length !== 2 || marks[0].delta !== -3 || marks[1].delta !== -1) failed.push('combat deltas');
  if (ink.observe(actor, 1).length !== 2) failed.push('paused flash duplicated');
  actor.hp = 7;
  if (!ink.observe(actor, 1.1).some(m => m.delta === 2)) failed.push('healing delta');
  if (ink.observe(actor, 3).length) failed.push('expired combat flash');
  const g = { clock: 14, ironPay: true, rim: 0, honey: 0, floor: [[{devil:true,devilAt:0}]], walls: [[[{ice:true,iceAt:6}]]] };
  let read = warningReadout(g);
  if (!read.urgent || !read.text.includes('2s to iron') || !read.text.includes('4s to frost')) failed.push('timer deadlines');
  g.honey = 3;
  if (warningReadout(g).text.includes('iron')) failed.push('quiet should suspend red warning');
  return failed;
}
