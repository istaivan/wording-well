import {CHOICE_MS,pendingWagers,chooseWager,pruneWagers} from './word-wagers.js';
import {scoreFloor,scoreParkedWalls} from './well.js';
import {saveWagerMode} from './deeds.js';
import {onPress} from './touch.js';
export function createWagerUI({game,started,freeze,onClear}){
 const $=id=>document.getElementById(id);let page=0,view='active',stamp='';
 function rescore(){const g=game();g.wagers.settling=true;try{scoreFloor(g);scoreParkedWalls(g);}finally{g.wagers.settling=false;}g.rev++;if(g.gained)onClear?.();}
 function answer(id,stake){const g=game();if(!g||id==null)return;if(chooseWager(g,id,stake)&&!stake)rescore();update(performance.now());}
 function batch(stake){const g=game();if(!g)return;for(const r of [...pendingWagers(g)])chooseWager(g,r.id,stake);if(!stake)rescore();update(performance.now());}
 function update(now){
  const g=game();if(!g)return;pruneWagers(g);const s=g.wagers,pending=pendingWagers(g),panel=$('word-choice');
  if(started()&&!g.over&&pending.length){
   if(!s.deadline){s.deadline=now+CHOICE_MS;freeze();}
   g.wordChoiceActive=true;panel.classList.remove('hidden');
   if(now>=s.deadline){for(const r of [...pending])chooseWager(g,r.id,false);rescore();s.deadline=0;g.wordChoiceActive=false;panel.classList.add('hidden');}
   else{
    $('word-choice-clock').textContent=(Math.max(0,s.deadline-now)/1000).toFixed(1)+' seconds · game time waits';
    const host=$('word-choice-list'),signature=pending.map(r=>r.id).join(',');
    if(host.dataset.signature!==signature){host.dataset.signature=signature;host.replaceChildren();for(const r of pending){const row=document.createElement('div'),name=document.createElement('b'),grow=document.createElement('span');name.textContent=r.word;grow.className='word-grows';grow.textContent=r.options?.length?' could grow to '+r.options.join(' · ')+' ':' ';row.append(name,grow);for(const [label,stake]of [['Stake',true],['Collect',false]]){const b=document.createElement('button');b.type='button';b.textContent=label;onPress(b,()=>answer(r.id,stake));row.append(b);}host.append(row);}}
   }
  }else{s.deadline=0;g.wordChoiceActive=false;panel.classList.add('hidden');}
  const records=view==='history'?s.history:view==='all'?[...s.live,...s.history]:s.live,pages=Math.max(1,Math.ceil(records.length/25));page=Math.min(page,pages-1);
  const next=[s.mode,g.drops,s.pending.map(r=>r.id).join(','),s.live.map(r=>r.id).join(','),s.history.length,page,view].join('|');
  if(next!==stamp){stamp=next;$('wager-summary').textContent='Wagers · '+s.live.length+' active · '+s.history.length+' settled';$('wager-policy').value=s.mode==='grow'?'collect':s.mode;$('wager-page').textContent=(page+1)+' / '+pages;$('wager-rows').replaceChildren();
   for(const r of records.slice(page*25,page*25+25)){const line=document.createElement('p');const left=Math.max(0,r.until-g.drops);line.textContent='#'+r.id+' '+r.word+' · '+(r.status?r.status+(r.result?' → '+r.result:'')+(r.bonus?' +'+r.bonus:''):left+' drop'+(left===1?'':'s')+' left'+(r.options?.length?' · aim for '+r.options.join(' or '):''));$('wager-rows').append(line);}
  }
 }
 onPress($('word-stake-all'),()=>batch(true));onPress($('word-collect-all'),()=>batch(false));
 $('wager-policy').onchange=e=>{const g=game();saveWagerMode(e.target.value);if(g){g.wagers.mode=e.target.value;if(pendingWagers(g).length&&e.target.value!=='ask')batch(e.target.value==='stake');}};
 $('wager-view').onchange=e=>{view=e.target.value;page=0;stamp='';};$('wager-prev').onclick=()=>{page=Math.max(0,page-1);stamp='';};$('wager-next').onclick=()=>{page++;stamp='';};
 return {update,answer,batch};
}
