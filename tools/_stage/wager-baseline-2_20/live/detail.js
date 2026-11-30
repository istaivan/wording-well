// Presentation arithmetic only: these numbers never enter score or combat.
export function meter(value, max, width) {
  width = Math.max(0, Math.min(256, width | 0));
  max = Math.max(0, max | 0);
  value = Math.max(0, Math.min(max, value | 0));
  return max ? Math.floor(value * width / max) : 0;
}
export function pulse(tick, period) {
  period = Math.max(2, Math.min(4096, period | 0));
  const t = ((tick | 0) % period + period) % period;
  return Math.floor(Math.min(t, period - t) * 2000 / period);
}
export const DETAIL = { meter, pulse, who: 'JS' };
export const RANGES = [
  { id: 'cats', wall: '#69594b', sky: '#201719', ink: '#bb9864', visitor: 'cat' },
  { id: 'well', wall: '#526058', sky: '#111b1a', ink: '#86a994', visitor: 'lantern' },
  { id: 'mesopotamia', wall: '#74604b', sky: '#231a22', ink: '#d9b873', visitor: 'tablet' },
  { id: 'sea', wall: '#46616b', sky: '#101c29', ink: '#90c6cc', visitor: 'fish' },
  { id: 'night', wall: '#534e6b', sky: '#161322', ink: '#b6acd2', visitor: 'owl' },
];
import { topicFamily } from './topics.js';
export function rangeFor(id) { return RANGES.find(r => r.id === topicFamily(id)) || RANGES[0]; }
export function visitorPose(kind, seconds) {
  const t = Math.max(0, seconds);
  const enter = Math.min(1, t / 0.45), leave = Math.max(0, (t - 2.05) / 0.75);
  const scale = Math.max(0, Math.min(enter, 1 - leave));
  if (kind === 'lantern') return { x: 0, y: 6 + Math.sin(t * 3) * 0.25, turn: Math.sin(t * 4) * 0.15, scale };
  if (kind === 'tablet') return { x: 0, y: 6 + enter * 0.4 - leave, turn: t * 0.8, scale };
  if (kind === 'fish') return { x: (t - 1.4) * 2.4, y: 6 + Math.sin(t * 3) * 0.5, turn: Math.sin(t * 6) * 0.3, scale };
  return { x: Math.sin(t * 2) * 0.5, y: 6.5 + Math.sin(t * 5) * 0.3 + leave * 3, turn: Math.sin(t * 5) * 0.1, scale };
}
export function selfCheckDetail() {
  const failed = [];
  if (meter(0, 6, 12) !== 0 || meter(3, 6, 12) !== 6 || meter(9, 6, 12) !== 12 || meter(3, 0, 12) !== 0) failed.push('meter bounds');
  if (pulse(0, 20) !== 0 || pulse(10, 20) !== 1000 || pulse(-1, 20) !== pulse(19, 20)) failed.push('pulse cycle');
  for (const r of RANGES.slice(1)) {
    const a = visitorPose(r.visitor, 0), b = visitorPose(r.visitor, 1), c = visitorPose(r.visitor, 3);
    if (a.scale !== 0 || b.scale !== 1 || c.scale !== 0) failed.push(r.id + ' entrance/exit');
  }
  if (new Set(RANGES.map(r => r.wall)).size !== 5) failed.push('range palettes repeat');
  return failed;
}
