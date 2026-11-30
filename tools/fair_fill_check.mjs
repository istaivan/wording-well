// Production effects, not just a presence check. Also used by smoke.
import fs from 'node:fs';
import {createGame,scoreFloor,scoreParkedWalls,softDrop,commit,rotate} from '../live/well.js';
import {makeLetter,makePlug} from '../live/thaw.js';
import {findWords} from '../live/words.js';
import {playableWord} from '../live/word-policy.js';
import {createChoiceMatcher,dingRate} from '../live/multichance.js';
import {chanceExample} from '../live/demos.js';
export function selfCheck(){
  const failed=[],raw=new Set(fs.readFileSync(new URL('../live/assets/lexicon/words.js',import.meta.url),'utf8').trim().split(/\r?\n/).map(w=>w.toUpperCase()).filter(playableWord));
  const dict={has:w=>raw.has(w),matchChoices:createChoiceMatcher(()=>raw),gloss:()=>''};
  const game=()=>{const g=createGame(dict,29,null,{fairFill:false,multichance:false});for(const row of g.floor)row.fill(null);g.shortGrace=0;g.theme={words:[]};return g;};
  for(const w of ['RAM','BAT','CAN','CAT','CAP','MAP','NET','PIN','TIP','ART','AWL','COB','COG','COO','COY','CUD','DON','DUB','DUN','EON','FOB','GOB','KEN','MAR','MAW','NIB','NIX','SEW','TIC']){const g=game();for(let i=0;i<w.length;i++)g.floor[7][5+i]=makeLetter(w[i]);if(!scoreFloor(g).words.some(h=>h.word===w))failed.push('common-use clear '+w);}
  const narrow=new Set(['CAT','DOG','CATS','SEW','RAM']);const tiny={has:w=>narrow.has(w),matchChoices:createChoiceMatcher(()=>narrow),gloss:()=>''};
  const mk=()=>{const g=game();g.dict=tiny;return g;};
  const line=(g,hidden=false,row=7)=>{for(let i=0;i<3;i++)g.floor[row][5+i]=makeLetter('CXT'[i]);if(hidden)g.floor[row][6].alternates=['O','U','E','A'];};
  const hidden=mk();line(hidden,true);const result=scoreFloor(hidden);
  if(result.words.length!==1||result.words[0].word!=='CAT'||result.words[0].raw!=='CAT'||hidden.chanceDing!==1)failed.push('fourth hidden reading not cleared');
  const normal=mk();for(let i=0;i<3;i++)normal.floor[7][5+i]=makeLetter('CAT'[i]);scoreFloor(normal);if(normal.gained!==60||hidden.gained!==105)failed.push('hidden word term bonus differs from 150%');
  const four=mk();for(let i=0;i<3;i++)four.floor[7][5+i]={...makeLetter('XXX'[i]),alternates:['CAT'[i]]};const several=scoreFloor(four);if(several.words[0]?.word!=='CAT'||four.chanceDing!==3||four.gained<=hidden.gained||dingRate(3)<=dingRate(1))failed.push('several hidden tiles');
  const face=mk();for(let i=0;i<3;i++)face.floor[7][5+i]={...makeLetter('CAT'[i]),alternates:['X']};scoreFloor(face);if(face.chanceDing||face.gained!==normal.gained)failed.push('visible reading earned hidden bonus');
  const seal=mk();line(seal,true);seal.floor[7][6].rime=1;if(findWords(seal.floor,tiny).length)failed.push('hidden letters bypass rime');for(let i=0;i<3;i++)seal.floor[8][5+i]=makeLetter('DOG'[i]);if(!scoreFloor(seal).words.some(w=>w.word==='CAT'))failed.push('thaw rescan lost hidden readings');
  const wall=mk();for(let i=0;i<3;i++)wall.walls[0][10][5+i]={...makeLetter('CXT'[i]),...(i===1?{alternates:['A']}: {})};scoreParkedWalls(wall);if(wall.lastWords?.[0]!=='CAT'||wall.chanceReveals?.[0].wall!==0)failed.push('parked wall hidden clear');
  for(const where of ['floor','wall']){
    const g=mk(),row=where==='floor'?19:10;
    if(where==='floor')g.floor[8][5]=makePlug();else g.walls[0][11][5]=makePlug();
    g.piece={name:'I',wall:0,col:5,row,cells:[...('CXTV')].map((letter,x)=>({x,y:0,letter,rime:0,...(x===1?{alternates:['A']}: {})}))};
    if(softDrop(g))failed.push(where+' fixture did not collide');commit(g);
    if(!g.lastWords?.includes('CAT')||!g.chanceReveals?.length)failed.push(where+' collision clear');
  }
  const turn=mk();turn.piece={name:'I',wall:0,col:5,row:0,cells:[...'CXTV'].map((letter,x)=>({x,y:0,letter,...(x===1?{alternates:['A','O','U','E']}: {})}))};rotate(turn);if(turn.piece.cells.find(c=>c.letter==='X')?.alternates?.join('')!=='AOUE')failed.push('turn loses hidden readings');
  const dry=mk();dry.shortGrace=2;dry.fairFill=true;line(dry,true);scoreFloor(dry);dry.drops=1;if(scoreFloor(dry).words.length)failed.push('short word released too early');dry.drops=2;dry.lastWordDrop=2;if(!scoreFloor(dry).words.some(w=>w.word==='CAT'))failed.push('other clears kept resetting short-word release');
  const shown=chanceExample();if(shown.faceWords!==0||shown.hiddenWords!==1||shown.word!=='CAT'||shown.used!==1)failed.push('tutorial does not prove hidden clear');
  return failed;
}
if(process.argv[1]?.endsWith('fair_fill_check.mjs')){const failed=selfCheck();console.log('FAIR-FILL',JSON.stringify({failed}));process.exitCode=failed.length?1:0;}
