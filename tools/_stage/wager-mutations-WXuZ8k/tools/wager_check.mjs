import {createGame,scoreFloor,scoreParkedWalls} from '../live/well.js';
import {loadDict} from './balance_sampler.mjs';
import {makeLetter} from '../live/thaw.js';
import {chooseWager,pendingWagers,pruneWagers} from '../live/word-wagers.js';
export function selfCheck(){
 const failed=[],dict=loadDict(),game=mode=>{const g=createGame(dict,19);g.floor.forEach(r=>r.fill(null));g.wagers.mode=mode;return g;},write=(grid,word,z=7,x=5)=>[...word].forEach((c,i)=>grid[z][x+i]=makeLetter(c));
 const rot=game('grow');write(rot.floor,'ROT');scoreFloor(rot);rot.drops=2;rot.lastWordDrop=2;if(!scoreFloor(rot).words.some(w=>w.word==='ROT'))failed.push('ROT blocked by other clears');
 for(const word of 'AM AN AS AT BE BY DO GO HE IF IN IS IT ME MY NO OF ON OR SO TO UP US WE RAM ROT BAT CAT'.split(' ')){const g=game('collect');write(g.floor,word);if(!scoreFloor(g).words.some(w=>w.word===word))failed.push('not collected '+word);}
 const ask=game('ask');write(ask.floor,'ROT');const a=scoreFloor(ask);if(a.words.length||pendingWagers(ask)[0]?.word!=='ROT')failed.push('ROT choice not offered');chooseWager(ask,pendingWagers(ask)[0]?.id,false);ask.wagers.settling=true;const r=scoreFloor(ask);ask.wagers.settling=false;if(!r.words.some(w=>w.word==='ROT')||ask.wagers.history[0]?.status!=='collected')failed.push('N did not collect');
 const bet=game('ask');write(bet.floor,'ROT');scoreFloor(bet);chooseWager(bet,pendingWagers(bet)[0]?.id,true);bet.drops=1;bet.floor[7][8]=makeLetter('S');const grown=scoreFloor(bet);if(grown.words[0]?.word!=='ROTS'||!(bet.wagers.history[0]?.bonus>0)||bet.wagers.live.length)failed.push('stake payoff');
 const expiry=game('ask');write(expiry.floor,'ROT');scoreFloor(expiry);chooseWager(expiry,pendingWagers(expiry)[0]?.id,true);expiry.drops=3;if(!scoreFloor(expiry).words.some(w=>w.word==='ROT')||expiry.wagers.history[0]?.status!=='expired')failed.push('stake expiry');
 const moved=game('ask');write(moved.floor,'ROT');scoreFloor(moved);chooseWager(moved,pendingWagers(moved)[0]?.id,true);const row=moved.floor[7];for(let i=0;i<3;i++){row[8+i]=row[5+i];row[5+i]=null;}pruneWagers(moved);if(moved.wagers.live.length!==1)failed.push('position change lost tile identity');
 const wall=game('ask');write(wall.walls[0],'ROT',10);scoreParkedWalls(wall);chooseWager(wall,pendingWagers(wall)[0]?.id,true);wall.drops=1;wall.walls[0][10][8]=makeLetter('S');scoreParkedWalls(wall);if(wall.wagers.history[0]?.status!=='grown')failed.push('wall payoff');
 const longest=game('ask');write(longest.floor,'ROTS');const long=scoreFloor(longest);if(long.words.some(w=>w.word==='ROT')||pendingWagers(longest).some(r=>r.word==='ROT'))failed.push('short span stole longer word');
 const longBet=game('ask');write(longBet.floor,'ROT');scoreFloor(longBet);chooseWager(longBet,pendingWagers(longBet)[0]?.id,true);longBet.drops=2;[...'TEN'].forEach((c,i)=>longBet.floor[7][8+i]=makeLetter(c));scoreFloor(longBet);if(longBet.wagers.history[0]?.result!=='ROTTEN'||!(longBet.wagers.history[0]?.bonus>0))failed.push('five-plus wager bypassed settlement');
 const late=game('ask');write(late.floor,'ROT');scoreFloor(late);chooseWager(late,pendingWagers(late)[0]?.id,true);late.drops=4;late.floor[7][8]=makeLetter('S');scoreFloor(late);if(late.wagers.history.some(r=>r.bonus>0))failed.push('late extension paid expired wager');
 return failed;
}
if(process.argv[1]?.endsWith('wager_check.mjs')){const failed=selfCheck();console.log('WAGER-CHECK',JSON.stringify({failed}));process.exitCode=failed.length?1:0;}
