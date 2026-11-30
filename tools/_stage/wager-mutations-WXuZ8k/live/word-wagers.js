// Optional, concurrent growth stakes. Identity follows the actual tiles, not coordinates.
export const CHOICE_MS=4000, WAGER_DROPS=3;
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
 const r={id:++s.serial,word:hit.word,tiles,drop:drops,until:drops+WAGER_DROPS,grid};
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
export function selfCheck(){
 const failed=[],g={drops:1,rev:0,wagers:createWagers()};g.wagers.mode='ask';
 const a={letter:'R'},b={letter:'O'},c={letter:'T'},d={letter:'S'},grid=[[a,b,c,null]],hit={word:'ROT',cells:[0,1,2].map(x=>({x,z:0}))};
 if(wordDecision(g,hit,grid,1,true)!==false||pendingWagers(g).length!==1)failed.push('missing choice');
 chooseWager(g,g.wagers.pending[0].id,true);if(g.wagers.live.length!==1||wordDecision(g,hit,grid,3,true)!==false||wordDecision(g,hit,grid,4,true)!==true)failed.push('bounded wager');
 grid[0][3]=d;const long={word:'ROTS',cells:[0,1,2,3].map(x=>({x,z:0}))};if(wordDecision(g,long,grid,2,true)!==true||wagerBonus(100,long)!==25)failed.push('growth reward');
 for(let i=0;i<80;i++){const row=[{letter:'A'},{letter:'N'}];wordDecision(g,{word:'AN',cells:[{x:0,z:0},{x:1,z:0}]},[row],1,true);chooseWager(g,g.wagers.pending.at(-1)?.id,true);}if(g.wagers.live.length!==81)failed.push('artificial concurrent cap');
 return failed;
}
