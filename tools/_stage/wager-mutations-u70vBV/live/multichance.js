// A rare stone has one face and up to four hidden dictionary readings.
const AZ='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
import { JOBS } from './language-jobs.js';
export const CHANCE_INTERVAL=28;
export function readings(cell){return [...new Set([cell.letter,...(cell.alternates||[]).filter(ch=>/^[A-Z]$/.test(ch)).slice(0,4)])];}
export function addChance(g,cells){
  if(g.multichance===false||g.rng()>=1/CHANCE_INTERVAL)return false;
  const eligible=cells.filter(c=>!c.carved&&!c.cipher&&!c.devil&&!c.ice&&/^[A-Z]$/.test(c.letter));if(!eligible.length)return false;
  const cell=eligible[Math.floor(g.rng()*eligible.length)],r=g.rng(),n=JOBS.chanceCount(r);
  const pool=[...AZ].filter(ch=>ch!==cell.letter);cell.alternates=[];
  for(let i=0;i<n;i++){const at=Math.floor(g.rng()*pool.length);cell.alternates.push(pool.splice(at,1)[0]);}return true;
}
// Sorted-prefix pruning checks the full game's lexicon without exploring 5^15
// impossible readings. Built lazily; fixtures with has() alone stay compatible.
export function createChoiceMatcher(source){
  let words;
  return options=>{
    words ||= [...source()].sort();
    const lower=key=>{let lo=0,hi=words.length;while(lo<hi){const m=(lo+hi)>>>1;if(words[m]<key)lo=m+1;else hi=m;}return lo;};
    const visit=(prefix,i)=>{const at=lower(prefix);if(at>=words.length||!words[at].startsWith(prefix))return null;if(i===options.length)return words[at]===prefix?prefix:null;for(const ch of options[i]){const hit=visit(prefix+ch,i+1);if(hit)return hit;}return null;};
    return visit('',0);
  };
}
export function alternateBonus(base,used){return used>0?Math.round(base*JOBS.chanceFactor(used)/2):0;}
export function dingRate(used){return Math.min(1.65,Math.pow(2,JOBS.dingSteps(used)/12));}
export function noteReveals(g,result,wall=null){
  const tiles=new Set(),readingsUsed=new Set();
  for(const w of result.words||[])for(const r of w.reveals||[]){tiles.add(r.x+','+r.z);const key=r.x+','+r.z+':'+r.letter;if(readingsUsed.has(key))continue;readingsUsed.add(key);(g.chanceReveals||=[]).push({...r,wall,at:g.clock||0,serial:(g.chanceSerial=(g.chanceSerial||0)+1)});}
  const used=tiles.size;
  if(used){g.chanceDing=(g.chanceDing||0)+used;g.chanceReveals=g.chanceReveals.slice(-48);}
}
export function revealFrame(event,clock){const age=clock-event.at;if(!JOBS.revealAlive(clock,event.at))return null;return {alpha:1-age/0.9,scale:1+0.5*Math.sin(age/0.9*Math.PI),rise:age*1.5,letter:event.letter};}
export function paintChance(ctx,x,y,size,count=1){
  ctx.strokeStyle='#c4f8ff';ctx.lineWidth=Math.max(1,size/24);ctx.strokeRect(x+2,y+2,size-4,size-4);
  ctx.fillStyle='#754aa6';for(let row=0;row<3;row++)for(let col=0;col<3;col++)if((row+col)%2===0)ctx.fillRect(x+4+col*size/12,y+4+row*size/12,size/15,size/15);
  ctx.fillStyle='#c4f8ff';for(let i=0;i<Math.min(count,4);i++)ctx.fillRect(x+size-6-i*size/10,y+size-6,size/18,size/18);
}
export function selfCheck(){
  const failed=[],match=createChoiceMatcher(()=>['CAT','COT','CUT','QUARTZ']);
  if(match([['C','X'],['O','A'],['T']])!=='COT')failed.push('readings order');
  if(match([['Q'],['U'],['A'],['R'],['T'],['Z']])!=='QUARTZ')failed.push('long prefix');
  if(match([['X'],['O','A'],['T']]))failed.push('invalid word accepted');
  const long='Z'.repeat(15),deep=createChoiceMatcher(()=>[long]);if(deep(Array.from({length:15},()=>['A','B','C','D','Z']))!==long)failed.push('deep alternatives truncated');
  if(alternateBonus(100,1)!==150||alternateBonus(100,4)!==300||alternateBonus(100,0)!==0)failed.push('bonus');
  if(!(dingRate(2)>dingRate(1)&&dingRate(9)<=1.65))failed.push('ding pitch');
  if(!revealFrame({at:3,letter:'A'},3.4)||revealFrame({at:3},3.9))failed.push('reveal lifetime');
  for(const value of [0.1,0.8,0.95,0.99]){let calls=0;const g={rng:()=>++calls===1?0:calls===3?value:0.2},c=[{letter:'X'}];addChance(g,c);const want=value<0.65?1:value<0.9?2:value<0.98?3:4;if(c[0].alternates?.length!==want||new Set(readings(c[0])).size!==want+1)failed.push('hidden count');}
  return failed;
}
