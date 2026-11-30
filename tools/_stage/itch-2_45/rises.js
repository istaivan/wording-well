// Two rises. A clear lifts its points in the numeral face.
// A theme word lifts its own bonus in the square face, on its own path.

import { drawNumerals, drawSquare } from "./faces.js";
import { JOBS } from './language-jobs.js';
export const STACK_INK={points:'#7ee0ff',theme:'#ffcc00',hidden:'#c4f8ff',vessel:'#ffb45a',parcel:'#b8e6bf',wager:'#e8b84a',carved:'#c4784a',task:'#a5d5ce',double:'#f3e2a4'};
// Which reward kinds one drop landed, from the game state the rises already read.
export function stackKinds(g){const k=[];if(g.gained>0)k.push('points');if(g.themeBonus>0)k.push('theme');if(g.chanceDing>0)k.push('hidden');if(g.vesselBonus>0)k.push('vessel');for(const a of g.awards||[]){const m=/^(Parcel|Wager|Carved|Task)/.exec(a);if(m)k.push(m[1].toLowerCase());}return [...new Set(k)];}

export function createRises() {
  const pops = [];
  return {
    award(text) {
      const index=pops.filter(p=>p.kind==='award').length;
      if(index<8)pops.push({kind:'award',text:String(text),age:-JOBS.delay(index),x:0.5,lane:index%3});
    },
    // One drop that lands three or more kinds of reward: a crest after the others, one chip each.
    stack(kinds) {
      const list=[...new Set(kinds)];if(list.length<3)return false;
      pops.push({kind:'stack',kinds:list,text:'Stacked ×'+list.length,age:-JOBS.delay(Math.min(7,list.length)),x:0.5});return true;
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
        const life = p.kind === "stack" ? 1900 : p.kind === "vessel" ? 1800 : p.kind === "theme" ? 1600 : 1100;
        if (p.age >= life) {
          pops.splice(i, 1);
          continue;
        }
        const u = p.age / life;
        const y = h * (p.kind === "vessel" ? 0.48 : 0.62) - u * h * (p.kind === "vessel" ? 0.22 : p.kind === "theme" ? 0.42 : 0.28);
        const x = w * p.x;
        ctx.save();
        ctx.globalAlpha = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;
        if(p.kind==='stack'){
          const pop=1+Math.max(0,0.35-u)*1.2,cy=h*0.34-u*h*0.06,chip=14,wide=p.kinds.length*(chip+6);
          ctx.translate(w*0.5,cy);ctx.scale(pop,pop);
          ctx.fillStyle='rgba(26,18,24,0.82)';ctx.fillRect(-Math.max(110,wide/2+20),-30,Math.max(220,wide+40),56);
          ctx.strokeStyle='#e8b84a';ctx.lineWidth=2;ctx.strokeRect(-Math.max(110,wide/2+20),-30,Math.max(220,wide+40),56);
          ctx.font='bold 18px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ffcc00';ctx.fillText(p.text,0,-12);
          p.kinds.forEach((k,i)=>{const x=-wide/2+i*(chip+6)+3;ctx.fillStyle=STACK_INK[k]||'#c4b49a';ctx.fillRect(x,6,chip,chip);ctx.fillStyle='#1a1218';ctx.font='bold 10px Georgia';ctx.fillText(k[0].toUpperCase(),x+chip/2,14);});
        } else if(p.kind==='award') {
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
export function selfCheck(){
  const failed=[],r=createRises();
  if(r.stack(['points','theme']))failed.push('two kinds stacked');
  if(!r.stack(['points','theme','points','hidden']))failed.push('three kinds did not stack');
  const k=stackKinds({gained:3,chanceDing:1,vesselBonus:9,awards:['Carved STONE +1 relic','Parcel +1 ichor']});
  if(k.join()!=='points,hidden,vessel,carved,parcel')failed.push('kinds '+k.join());
  const ops=[],ctx=new Proxy({},{get:(t,p)=>p in t?t[p]:(...a)=>ops.push(p),set:(t,p,v)=>(t[p]=v,true)});r.update(ctx,800,600,2000);if(!ops.includes('fillText'))failed.push('crest not drawn');
  return failed;
}
