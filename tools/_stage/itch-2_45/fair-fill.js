// Original implementation of documented crossword / word-game practices.
// Sources and twelve adaptations: docs/FAIR_FILL.md. No external runtime data.
import { everydayWords } from './word-policy.js';
import { isFree } from './words.js';
import { JOBS } from './language-jobs.js';
const AZ='ABCDEFGHIJKLMNOPQRSTUVWXYZ', VOWELS='AEIOU';
export const RELEASE_AFTER=12, ASSIST_AFTER=6;
const caches=new WeakMap();
const longWords='STONE WATER RIVER CLOUD LIGHT NIGHT DREAM HEART EARTH HOUSE GREEN BLACK WHITE BROWN SHORE SLEEP SWEET SOUND MUSIC WORDS SPELL CLEAR CROSS WATCH WRITE GREAT SMALL AFTER BEFORE UNDER ABOVE OTHER THEIR THERE THESE THOSE WHILE WHERE WHICH WOULD COULD SHALL SHOULD BRING THING THINK DRINK PLANT FLOWER BRANCH WINDOW CANDLE GARDEN ANIMAL WINTER SUMMER SPRING AUTUMN LETTER LITTLE PEOPLE FRIEND'.split(' ');
export function dryDrops(g){return JOBS.drought(g.drops|0,g.lastWordDrop|0);}
function profile(dict){
  if(caches.has(dict))return caches.get(dict);
  const words=[...new Set([...everydayWords(),...longWords])].filter(w=>dict.has(w));
  const weights=Array(26).fill(0.1), pairs=new Map(), holes=new Map();
  for(const w of words){
    for(const ch of w)weights[AZ.indexOf(ch)]+=1/w.length;
    for(let i=0;i<w.length-1;i++){const p=w.slice(i,i+2);pairs.set(p,(pairs.get(p)||0)+1);}
    for(let i=0;i<w.length;i++){const key=w.slice(0,i)+'?'+w.slice(i+1);if(!holes.has(key))holes.set(key,[]);holes.get(key).push({word:w,ch:w[i]});}
  }
  const p={words,weights,pairs:[...pairs],holes};caches.set(dict,p);return p;
}
function weighted(entries,rng){
  const total=entries.reduce((n,e)=>n+e[1],0);if(!total)return '';
  let value=rng()*total;for(const [key,weight]of entries){value-=weight;if(value<0)return key;}return entries[entries.length-1][0];
}
function draw(p,rng,allowed=AZ){return weighted([...allowed].map(ch=>[ch,p.weights[AZ.indexOf(ch)]]),rng);}
// 2.40: a hole a stone can actually fill. A part slides in from a wall until it hits, so it
// rests on the hole when every square before it is empty and the one past it is not.
export function reachable(grid,x,z){
  const n=grid.length,inside=(x,z)=>z>=0&&x>=0&&z<n&&x<grid[z].length;
  for(const [dx,dz]of [[0,1],[0,-1],[1,0],[-1,0]]){
    let px=dx>0?0:dx<0?n-1:x,pz=dz>0?0:dz<0?n-1:z,clear=true;
    while(px!==x||pz!==z){if(grid[pz][px]){clear=false;break;}px+=dx;pz+=dz;}
    if(clear&&(!inside(x+dx,z+dz)||grid[z+dz][x+dx]))return true;
  }
  return false;
}
// Longer completions weigh more: a five is worth six threes, a six nine. Reach doubles a hole;
// a hole no slide can stop on keeps a third of its weight (steering can still surprise).
export function completionWeight(n,reach){return (n<=3?1:n===4?3:n*n/4)*(reach?2:0.35);}
// Only actual unsealed spans qualify. One empty square, two existing letters;
// a crossing completion is worth more than a one-axis completion.
export function completionLetters(g){
  const p=profile(g.dict), spans=new Map(), grid=g.floor;
  const lengths=[...new Set(p.words.map(w=>w.length))];
  for(const [dx,dz]of [[1,0],[0,1]])for(let z=0;z<grid.length;z++)for(let x=0;x<grid[z].length;x++)for(const n of lengths){
    const ex=x+(n-1)*dx,ez=z+(n-1)*dz;if(!grid[ez]||ex>=grid[ez].length)continue;
    let pattern='',hole=null,valid=true;
    for(let i=0;i<n;i++){const px=x+i*dx,pz=z+i*dz,c=grid[pz][px];if(!c){if(hole){valid=false;break;}hole=[px,pz];pattern+='?';}else if(isFree(c)&&c.letter!=='?')pattern+=c.letter;else{valid=false;break;}}
    if(!valid||!hole)continue;
    const reach=g.reachRank===false?null:reachable(grid,hole[0],hole[1]);
    for(const hit of p.holes.get(pattern)||[]){const key=hole.join(',')+':'+hit.ch;const old=spans.get(key)||{ch:hit.ch,axes:new Set(),weight:0};old.axes.add(dx);old.weight+=reach==null?(n>=4?3:1):completionWeight(n,reach);spans.set(key,old);}
  }
  const weights=new Map();for(const hit of spans.values())weights.set(hit.ch,(weights.get(hit.ch)||0)+hit.weight*(hit.axes.size>1?3:1));return [...weights];
}
export function enrichLetters(g,cells){
  const p=profile(g.dict),stats=g.fillStats||={mixed:0,pairs:0,assisted:0};
  for(const c of cells)if(g.rng()<0.4){c.letter=draw(p,g.rng);stats.mixed++;}
  // Common beginnings, endings and letter pairs are derived from our own pool.
  const edges=[];cells.forEach((a,i)=>cells.forEach((b,j)=>{if((b.x===a.x+1&&b.y===a.y)||(b.y===a.y+1&&b.x===a.x))edges.push([i,j]);}));
  if(edges.length&&p.pairs.length&&g.rng()<0.5){const [a,b]=edges[Math.floor(g.rng()*edges.length)],pair=weighted(p.pairs,g.rng);cells[a].letter=pair[0];cells[b].letter=pair[1];stats.pairs++;}
  // A flexible leave: avoid three identical incoming letters, then balance both
  // consonant-heavy and vowel-heavy stones, without altering geometry or score.
  const seen={};for(const c of cells){seen[c.letter]=(seen[c.letter]||0)+1;if(seen[c.letter]>2)c.letter=draw(p,g.rng,AZ.replaceAll(c.letter,''));}
  // Supply a usable rare-letter partner; Q remains one letter, never a QU tile.
  for(const [a,b]of edges)if(cells[a].letter==='Q')cells[b].letter='U';
  let vowels=cells.filter(c=>VOWELS.includes(c.letter)).length;
  const max=Math.ceil(cells.length/2);
  for(const c of cells){if(vowels<1&&!VOWELS.includes(c.letter)){c.letter=draw(p,g.rng,VOWELS);vowels++;}else if(vowels>max&&VOWELS.includes(c.letter)){c.letter=draw(p,g.rng,[...AZ].filter(ch=>!VOWELS.includes(ch)).join(''));vowels--;}}
  if(dryDrops(g)>=ASSIST_AFTER){const choices=completionLetters(g),ch=weighted(choices,g.rng);if(ch){const at=Math.floor(g.rng()*cells.length);cells[at].letter=ch;stats.assisted++;}}
  return cells;
}
export function selfCheck(){
  const failed=[],dict={has:w=>['CAT','CATS','COT','COTS','STONE','SEW','RAM'].includes(w)};
  const grid=()=>Array.from({length:7},()=>Array(7).fill(null));
  const g={dict,floor:grid(),drops:8,lastWordDrop:0,rng:()=>0.3};g.floor[2][1]={letter:'C'};g.floor[2][2]={letter:'A'};
  if(!completionLetters(g).some(([ch])=>ch==='T'))failed.push('checked completion lost');
  g.floor[2][2].rime=1;if(completionLetters(g).length)failed.push('sealed span supplies a letter');
  g.floor[2][2].rime=0;g.floor[2][3]={plug:true};if(completionLetters(g).some(([ch])=>ch==='T'))failed.push('completion crosses a plug');
  let seed=1337;g.rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};g.drops=0;
  for(let n=0;n<160;n++){const c=Array.from({length:4},(_,x)=>({x,y:0,letter:n%2?'E':'T'}));enrichLetters(g,c);const v=c.filter(c=>VOWELS.includes(c.letter)).length;if(v<1||v>2)failed.push('unbalanced stone');}
  if(dryDrops({drops:15,lastWordDrop:12})!==3)failed.push('word drought clock');
  const open=grid();open[3][3]={letter:'X'};if(!reachable(open,3,2)||!reachable(open,3,4))failed.push('a resting hole judged unreachable');
  const boxed=grid();boxed[2][3]=boxed[4][3]=boxed[3][2]=boxed[3][4]={letter:'X'};boxed[1][3]=boxed[5][3]=boxed[3][1]=boxed[3][5]={letter:'Y'};if(reachable(boxed,3,3))failed.push('a boxed hole judged reachable');
  if(reachable(grid(),3,3))failed.push('a stone stopped in the open middle');
  if(!(completionWeight(5,true)>completionWeight(4,true)&&completionWeight(4,true)>completionWeight(3,true)&&completionWeight(5,false)<completionWeight(5,true)))failed.push('completion ranking order');
  return [...new Set(failed)];
}
