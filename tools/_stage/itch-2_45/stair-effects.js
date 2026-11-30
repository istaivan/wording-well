// Combat art is driven by consumed charges, not animation or elapsed idle time.
import {JOBS} from './language-jobs.js';
export const EFFECTS=['ember','reserve','ward','ash','study','thorn','keen'];
export function flare(d,kind){
  if(!EFFECTS.includes(kind))return;
  d.flareSerial=(d.flareSerial|0)+1;
  (d.flares||=[]).push({kind,serial:d.flareSerial});
  if(d.flares.length>4)d.flares.shift();
}
export function createFlashes(){
  const actors=new WeakMap();
  return {observe(d,clock){
    let row=actors.get(d);if(!row){row={seen:0,marks:[]};actors.set(d,row);}
    for(const e of d.flares||[])if(e.serial>row.seen){row.marks.push({kind:e.kind,at:clock});row.seen=e.serial;}
    row.marks=row.marks.filter(m=>clock-m.at<0.8).slice(-4);
    return row.marks.map(m=>({...m,frame:JOBS.flashFrame(Math.round((clock-m.at)*1000),800,4),alpha:Math.max(0,1-(clock-m.at)/0.8)}));
  }};
}
export function paintFlash(ctx,kind,frame,x,y,size=16){
  ctx.save();ctx.translate(x,y);ctx.scale(size/16,size/16);
  const spread=Math.min(7,2+frame*2);
  ctx.fillStyle={ember:'#ed8b4a',reserve:'#9fd4ff',ward:'#a5d5ce',ash:'#e8b84a',study:'#c6b4e0',thorn:'#9fd07a',keen:'#d9a7e0'}[kind];
  if(kind==='ember')for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.fillRect(Math.round(7+Math.cos(a)*spread),Math.round(7+Math.sin(a)*spread),2,2);}
  else if(kind==='reserve'){ctx.fillRect(7,2+frame,2,8);ctx.fillRect(4,8-frame,8,2);ctx.fillRect(5,11-frame,6,2);}
  else if(kind==='ward'){ctx.strokeStyle='#a5d5ce';ctx.lineWidth=1;ctx.strokeRect(7-spread,7-spread,spread*2,spread*2);ctx.fillRect(6,6,3,3);}
  else if(kind==='ash'){ctx.fillRect(3,6-frame,2,5);ctx.fillRect(7,3+frame,2,8-frame);ctx.fillRect(11,6-frame,2,5);ctx.fillRect(3,11-frame,10,2);}
  else if(kind==='thorn'){for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){ctx.fillRect(7+dx*spread,7+dy*spread,2,2);ctx.fillRect(7+dx*(spread-2),7+dy*(spread-2),1,1);}ctx.fillStyle='#e0e8ee';ctx.fillRect(7,7,2,2);}
  else if(kind==='keen'){for(let r=0;r<3;r++){const w=4+r*2+frame;ctx.fillRect(8-w/2,3+r*4-frame,w,1);}ctx.fillStyle='#f3e2a4';ctx.fillRect(7,12-frame,2,2);}
  else {ctx.fillRect(2,5-frame,5,7);ctx.fillRect(9,5-frame,5,7);ctx.fillStyle='#f3e2a4';ctx.fillRect(7,4,2,9);ctx.fillRect(4,7-frame,2,1);ctx.fillRect(10,7-frame,2,1);}
  ctx.restore();
}
export function paintTorch(ctx,frame,x,y,size=16){
  ctx.save();ctx.translate(x,y);ctx.scale(size/16,size/16);
  ctx.fillStyle='#6a4636';ctx.fillRect(6,10,4,6);ctx.fillRect(4,9,8,2);
  ctx.fillStyle='#b95530';ctx.fillRect(4,3+(frame%2),8,6);ctx.fillRect(6,1+(frame%3),4,8);
  ctx.fillStyle='#e8b84a';ctx.fillRect(6,4-(frame%2),4,6);ctx.fillStyle='#f3e2a4';ctx.fillRect(7,6+(frame%2),2,3);
  ctx.restore();
}
export function paintChargePips(ctx,d,x,y){
  let offset=0;
  for(const [key,color]of [['embers','#ed8b4a'],['reserve','#9fd4ff'],['lastStand','#e8b84a'],['watchWard','#a5d5ce'],['thorns','#9fd07a'],['keen','#d9a7e0']]){
    const count=Math.max(0,Math.min(4,d[key]|0));if(!count)continue;
    ctx.fillStyle=color;for(let i=0;i<count;i++)ctx.fillRect(x+offset+i*3,y,2,2);offset+=count*3+2;
  }
  if(d.discipline==='studious'){ctx.fillStyle='#c6b4e0';for(let i=0;i<4-(d.studyTicks|0);i++)ctx.fillRect(x+offset+i*3,y,2,2);}
}
export function selfCheck(){
  const failed=[],d={},ink=createFlashes();flare(d,'ward');
  if(ink.observe(d,10).length!==1||ink.observe(d,10).length!==1)failed.push('flare duplicated or missing');
  if(ink.observe(d,10)[0].frame!==0||ink.observe(d,10.6)[0].frame!==3)failed.push('flare frames');
  if(ink.observe(d,10.81).length)failed.push('flare did not expire');
  for(let i=0;i<20;i++)flare(d,'ember');if(d.flares.length!==4||ink.observe(d,12).length!==4)failed.push('unbounded flare queue');
  const before=JSON.stringify(d);flare(d,'unknown');if(JSON.stringify(d)!==before)failed.push('unknown flare mutated actor');
  const boxes=[],ctx={fillRect:(...a)=>boxes.push(a)};paintChargePips(ctx,{embers:3,reserve:2,watchWard:1},0,0);
  if(boxes.length!==6)failed.push('charge pips did not reflect charges');
  return failed;
}
