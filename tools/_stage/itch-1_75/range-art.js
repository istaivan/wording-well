// Original, reproducible canvas masonry. The baked strip and its house-format
// twin are generated from this same painter; no borrowed images or lettering.
import { RANGES } from './detail.js';
export function paintRangeStrip(ctx) {
  ctx.clearRect(0, 0, 320, 64);
  RANGES.forEach((r, i) => {
    ctx.save(); ctx.translate(i * 64, 0);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#c9c4bc';
    for (let y = 0; y < 64; y += 16) {
      ctx.fillRect(0, y, 64, 2);
      for (let x = (y % 32 ? 0 : 16); x < 64; x += 32) ctx.fillRect(x, y, 2, 16);
    }
    ctx.strokeStyle = '#a4a099'; ctx.lineWidth = 2;
    ctx.fillStyle = '#a4a099';
    if (i === 0) { // a paw carved into warm stone
      ctx.fillRect(27, 29, 10, 7);
      for (let x = 24; x <= 39; x += 5) ctx.fillRect(x, 23 + Math.abs(x - 31) / 4, 3, 4);
    } else if (i === 1) {
      ctx.strokeRect(25, 23, 14, 17); ctx.fillRect(30, 19, 4, 4); ctx.fillRect(30, 28, 4, 8);
    } else if (i === 2) {
      for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.moveTo(24 + j * 6, 24); ctx.lineTo(29 + j * 6, 29); ctx.lineTo(25 + j * 6, 38); ctx.stroke(); }
    } else if (i === 3) {
      for (let y = 26; y < 40; y += 7) { ctx.beginPath(); ctx.moveTo(20, y); ctx.quadraticCurveTo(26, y - 7, 32, y); ctx.quadraticCurveTo(38, y + 7, 44, y); ctx.stroke(); }
    } else {
      ctx.beginPath(); ctx.arc(32, 31, 10, 0.6, 5.7); ctx.stroke();
      ctx.fillRect(39, 21, 3, 3); ctx.fillRect(23, 40, 2, 2);
    }
    ctx.restore();
  });
}
