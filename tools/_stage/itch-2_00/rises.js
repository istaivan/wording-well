// Two rises. A clear lifts its points in the numeral face.
// A theme word lifts its own bonus in the square face, on its own path.

import { drawNumerals, drawSquare } from "./faces.js";
import { JOBS } from './language-jobs.js';

export function createRises() {
  const pops = [];
  return {
    award(text) {
      const index=pops.filter(p=>p.kind==='award').length;
      if(index<8)pops.push({kind:'award',text:String(text),age:-JOBS.delay(index),x:0.5,lane:index%3});
    },
    points(text) {
      pops.push({ kind: "points", text: String(text), age: 0, x: 0.38 });
    },
    theme(text) {
      pops.push({ kind: "theme", text: String(text), age: 0, x: 0.62 });
    },
    vessel(text) {
      pops.push({ kind: "vessel", text: String(text), age: 0, x: 0.5 });
    },
    update(ctx, w, h, dt) {
      ctx.clearRect(0, 0, w, h);
      for (let i = pops.length - 1; i >= 0; i--) {
        const p = pops[i];
        p.age += dt;
        if(p.age<0)continue;
        const life = p.kind === "vessel" ? 1800 : p.kind === "theme" ? 1600 : 1100;
        if (p.age >= life) {
          pops.splice(i, 1);
          continue;
        }
        const u = p.age / life;
        const y = h * (p.kind === "vessel" ? 0.48 : 0.62) - u * h * (p.kind === "vessel" ? 0.22 : p.kind === "theme" ? 0.42 : 0.28);
        const x = w * p.x;
        ctx.save();
        ctx.globalAlpha = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;
        if(p.kind==='award') {
          ctx.font='bold '+Math.max(10,Math.min(16,w/40))+'px Georgia';ctx.textAlign='center';
          const lineY=h*0.76-p.lane*25-u*45;
          ctx.lineWidth=4;ctx.strokeStyle='#1a1218';ctx.strokeText(p.text,x,lineY);
          ctx.fillStyle='#b8e6bf';ctx.fillText(p.text,x,lineY);
        } else if (p.kind === "vessel") {
          const grow = 1.05 + Math.sin(u * Math.PI) * 0.28;
          const fang = 8 + Math.sin(u * Math.PI) * 22;
          const wide = (p.text.length * 6 - 1) * 6.4;
          ctx.translate(x, y);
          ctx.scale(grow, grow);
          ctx.fillStyle = "rgba(42, 6, 12, 0.78)";
          ctx.beginPath();
          ctx.ellipse(0, 10, wide / 2 + 28, 34, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#ffb45a";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = "#f3e2a4";
          ctx.beginPath();
          ctx.moveTo(-wide / 2 - 6, 2); ctx.lineTo(-wide / 2 + 6, -22); ctx.lineTo(-wide / 2 + 16, 2);
          ctx.moveTo(wide / 2 + 6, 2); ctx.lineTo(wide / 2 - 6, -22); ctx.lineTo(wide / 2 - 16, 2);
          ctx.fill();
          drawNumerals(ctx, p.text, 1, 3, 8, "#3a1408");
          drawNumerals(ctx, p.text, 0, 0, 8, "#ffb45a");
          ctx.fillStyle = "#f4f0e6";
          ctx.beginPath();
          ctx.moveTo(-14, 24); ctx.lineTo(-6, 24 + fang); ctx.lineTo(2, 24);
          ctx.moveTo(2, 24); ctx.lineTo(10, 24 + fang); ctx.lineTo(18, 24);
          ctx.fill();
        } else if (p.kind === "theme") {
          const wide = p.text.length * 16;
          drawSquare(ctx, p.text, x - wide / 2, y, 4, "#ffcc00", "rgba(255,204,0,0.35)");
        } else {
          drawNumerals(ctx, p.text, x, y, 5, "#7ee0ff");
        }
        ctx.restore();
      }
    },
  };
}
