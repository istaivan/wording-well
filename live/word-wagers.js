// Optional, concurrent growth stakes. Identity follows the actual tiles, not coordinates.
// Ask freezes for three- and four-letter words. A two keeps the quiet one-drop growth hold
// instead of a four-second dialog (2.40: a bot met a freeze every four drops, half for twos).
export const CHOICE_MS=4000, WAGER_DROPS=3, ASK_MIN=3, WAGER_MODES=['ask','collect','stake'];
// The real longer spellings one letter away, for the prompt. Same test as growthOf.
export function growthWords(word,cells,grid,dict,limit=4){
 if(!dict||!cells?.length)return [];
 const horizontal=cells.length<2||cells[0].z===cells[1].z,dx=horizontal?1:0,dz=horizontal?0:1,head=cells[0],tail=cells[cells.length-1];
 const open=(x,z)=>z>=0&&x>=0&&z<grid.length&&x<(grid[0]||[]).length&&!grid[z][x],out=[];
 for(const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){if(open(tail.x+dx,tail.z+dz)&&dict.has(word+ch))out.push(word+ch);if(open(head.x-dx,head.z-dz)&&dict.has(ch+word))out.push(ch+word);}
 return out.slice(0,limit);
}
export function createWagers(){return {mode:'grow',pending:[],live:[],history:[],serial:0,deadline:0};}
const sameTiles=(a,b)=>a.length===b.length&&a.every((c,i)=>c===b[i]);
export function wordDecision(g,hit,grid,drops,grows){
 const s=g?.wagers;if(!s||s.mode==='grow')return null;
 const tiles=hit.cells.map(c=>grid[c.z][c.x]);
 // A fulfillment must contain the original reading contiguously on the same axis.
 const wins=s.live.filter(r=>{const start=tiles.indexOf(r.tiles[0]);return drops<=r.until&&start>=0&&hit.word.length>r.word.length&&r.tiles.every((c,i)=>tiles[start+i]===c)&&hit.word.slice(start,start+r.word.length)===r.word;});
 if(wins.length){hit.wagerWins=wins.map(r=>({id:r.id,word:r.word,waited:Math.max(0,drops-r.drop)}));return true;}
 const own=s.live.find(r=>sameTiles(r.tiles,tiles)&&r.word===hit.word);
 if(own){if(drops>=own.until){hit.wagerExpiry=own.id;return true;}return false;}
 const chosen=s.pending.find(r=>sameTiles(r.tiles,tiles)&&r.word===hit.word);
 if(chosen){if(chosen.take){hit.wagerTake=chosen.id;return true;}return false;}
 if(hit.word.length>4||!grows||s.mode==='collect'||s.settling)return true;
 if(s.mode==='ask'&&hit.word.length<(s.askMin??ASK_MIN))return null;
 const r={id:++s.serial,word:hit.word,tiles,drop:drops,until:drops+WAGER_DROPS,grid,options:growthWords(hit.word,hit.cells,grid,g.dict)};
 if(s.mode==='stake'){s.live.push(r);return false;}
 s.pending.push(r);return false;
}
export function chooseWager(g,id,stake){
 const s=g.wagers,r=s.pending.find(r=>r.id===id&&!r.take);if(!r)return false;
 if(stake){s.pending=s.pending.filter(x=>x!==r);r.drop=g.drops;r.until=g.drops+WAGER_DROPS;s.live.push(r);}else r.take=true;
 g.rev++;return true;
}
export function pendingWagers(g){return (g?.wagers?.pending||[]).filter(r=>!r.take);}
function archive(s,r,status,word='',bonus=0){s.history.push({id:r.id,word:r.word,status,result:word,bonus});}
export function settleWagers(g,result,factor=1){
 const s=g.wagers;if(!s)return;
 for(const h of result.words||[]){
  for(const win of h.wagerWins||[]){const r=s.live.find(r=>r.id===win.id);if(r){const paid=win.paidBonus??Math.round((win.bonus||0)*factor);archive(s,r,'grown',h.word,paid);(g.awards||=[]).push('Wager '+r.word+' → '+h.word+' +'+paid);s.live=s.live.filter(x=>x!==r);}}
  if(h.wagerExpiry){const r=s.live.find(r=>r.id===h.wagerExpiry);if(r){archive(s,r,'expired',h.word);s.live=s.live.filter(x=>x!==r);}}
  if(h.wagerTake){const r=s.pending.find(r=>r.id===h.wagerTake);if(r){archive(s,r,'collected',h.word);s.pending=s.pending.filter(x=>x!==r);}}
 }
 pruneWagers(g);
}
export function wagerBonus(term,hit){return (hit.wagerWins||[]).reduce((n,r)=>{r.bonus=Math.round(term*Math.min(WAGER_DROPS,r.waited)*0.25);return n+r.bonus;},0);}
export function pruneWagers(g){
 const s=g.wagers;if(!s)return;
 if(g.over){for(const r of [...s.pending,...s.live])archive(s,r,'ended');s.pending=[];s.live=[];return;}
 for(const kind of ['pending','live'])s[kind]=s[kind].filter(r=>{const positions=r.tiles.map(tile=>{for(let z=0;z<r.grid.length;z++){const x=r.grid[z].indexOf(tile);if(x>=0)return {x,z};}return null;});
  if(positions.every(Boolean)){const dx=positions[1].x-positions[0].x,dz=positions[1].z-positions[0].z;if(((dx===1&&dz===0)||(dx===0&&dz===1))&&positions.every((p,i)=>p.x===positions[0].x+i*dx&&p.z===positions[0].z+i*dz))return true;}
  archive(s,r,kind==='live'&&g.drops>=r.until?'expired':'disrupted');return false;});
}
// A staked stone: a gold coin in the corner with the drops it has left.
export function paintStake(ctx,x,y,size,left){
 const r=size*0.17,cx=x+size-r-3,cy=y+r+3;
 ctx.fillStyle='#e8b84a';ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='#5a3a22';ctx.lineWidth=Math.max(1,size/40);ctx.stroke();
 ctx.fillStyle='#342820';ctx.font='bold '+Math.round(r*1.3)+'px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(Math.max(0,left|0)),cx,cy+1);
}
// Every live stake's stones, keyed by the tile object, with the drops each has left.
export function stakedTiles(g){
 const out=new Map();for(const r of g?.wagers?.live||[]){const left=Math.max(0,r.until-(g.drops|0));for(const t of r.tiles){const was=out.get(t);if(was==null||left<was)out.set(t,left);}}
 return out;
}
export function selfCheck(){
 const failed=[],g={drops:1,rev:0,wagers:createWagers()};g.wagers.mode='ask';
 const a={letter:'R'},b={letter:'O'},c={letter:'T'},d={letter:'S'},grid=[[a,b,c,null]],hit={word:'ROT',cells:[0,1,2].map(x=>({x,z:0}))};
 if(wordDecision(g,hit,grid,1,true)!==false||pendingWagers(g).length!==1)failed.push('missing choice');
 chooseWager(g,g.wagers.pending[0].id,true);if(g.wagers.live.length!==1||wordDecision(g,hit,grid,3,true)!==false||wordDecision(g,hit,grid,4,true)!==true)failed.push('bounded wager');
 grid[0][3]=d;const long={word:'ROTS',cells:[0,1,2,3].map(x=>({x,z:0}))};if(wordDecision(g,long,grid,2,true)!==true||wagerBonus(100,long)!==25)failed.push('growth reward');
 g.wagers.mode='stake';for(let i=0;i<80;i++){const row=[{letter:'A'},{letter:'N'}];wordDecision(g,{word:'AN',cells:[{x:0,z:0},{x:1,z:0}]},[row],1,true);}if(g.wagers.live.length!==81)failed.push('artificial concurrent cap');
 const q={drops:1,rev:0,wagers:createWagers(),dict:{has:w=>['ROTE','ROTS','TROT','ANT'].includes(w)}};q.wagers.mode='ask';
 const two=[[{letter:'A'},{letter:'N'},null]];if(wordDecision(q,{word:'AN',cells:[{x:0,z:0},{x:1,z:0}]},two,1,true)!==null||q.wagers.pending.length)failed.push('Ask froze for a two');
 const three=[[null,{letter:'R'},{letter:'O'},{letter:'T'},null]];wordDecision(q,{word:'ROT',cells:[1,2,3].map(x=>({x,z:0}))},three,1,true);const opts=q.wagers.pending[0]?.options||[];
 if(!['ROTE','ROTS','TROT'].every(w=>opts.includes(w)))failed.push('growth options '+opts.join(','));
 chooseWager(q,q.wagers.pending[0].id,true);const marks=stakedTiles(q);if(marks.size!==3||[...marks.values()].some(n=>n!==3))failed.push('stake markers');
 q.drops=3;if([...stakedTiles(q).values()].some(n=>n!==1))failed.push('stake countdown');
 return failed;
}
