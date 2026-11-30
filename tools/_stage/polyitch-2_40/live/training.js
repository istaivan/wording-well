// A veteran chooses one discipline for this run. The choice is separate from its binding.
import { pay, canAfford, createTomb, scarLanding, stepTomb } from './tomb.js';
export const DISCIPLINES = {
  steadfast: { name:'Steadfast', cost:{relics:1}, hint:'A veteran gains two current and maximum life.' },
  fervent: { name:'Fervent', cost:{relics:1}, hint:'A veteran gains one edge, one mana capacity if a hexer, or one sanity drain if a banshee.' },
  patient:{name:'Patient',cost:{relics:1},hint:'A living veteran mends one life every four stair steps, up to its maximum.'},
  vigilant:{name:'Vigilant',cost:{relics:1},hint:'Starts with one ward; every four stair steps banks another, up to one. Its next incoming blow loses one point.'},
  studious:{name:'Studious',types:['hexer'],cost:{relics:1},hint:'A living veteran hexer recovers one mana every four stair steps, up to its capacity.'},
  keening:{name:'Keening',types:['banshee'],cost:{relics:1},hint:'A living veteran banshee starts with one keen and banks another every four stair steps, up to one. Its next cry drinks two extra sanity.'},
};
export function trainingQuote(tomb,floor,id,aim) {
  const choice=DISCIPLINES[id];
  const d=Number.isInteger(floor)&&floor>0&&Number.isInteger(aim)&&tomb.floors[floor]?.defenders[aim];
  if(!choice||!d||d.hp<=0)return {ok:false,why:'Aim a living defender above the throne.'};
  if(!d.vet)return {ok:false,why:'That defender has not become a veteran.'};
  if(choice.types&&!choice.types.includes(d.type))return {ok:false,why:'Aim a veteran '+choice.types.join(' or ')+' for this discipline.'};
  if(d.discipline)return {ok:false,why:'That veteran has already chosen its discipline.'};
  if(!canAfford(tomb.bank,choice.cost))return {ok:false,why:'The purse will not cover the discipline.'};
  return {ok:true,choice,defender:d};
}
export function train(tomb,floor,id,aim) {
  const q=trainingQuote(tomb,floor,id,aim);
  if(!q.ok||!pay(tomb.bank,q.choice.cost))return false;
  const d=q.defender;
  if(id==='steadfast'){d.max+=2;d.hp+=2;}
  else if(id==='patient')d.mendTicks=0;
  else if(id==='vigilant'){d.watchTicks=0;d.watchWard=1;}
  else if(id==='studious')d.studyTicks=0;
  else if(id==='keening'){d.keenTicks=0;d.keen=1;}
  else if(d.type==='hexer'){d.maxMana+=1;d.mana=Math.min(d.maxMana,(d.mana|0)+1);}
  else if(d.type==='banshee')d.zeal=1;
  else d.edge=(d.edge|0)+1;
  d.discipline=id;return true;
}
export function paintDiscipline(ctx,id,x,y,size=12){
  ctx.save();ctx.translate(x,y);ctx.scale(size/12,size/12);
  ctx.fillStyle=id==='steadfast'?'#a5d5ce':'#e8b84a';
  if(id==='keening'){ctx.fillStyle='#d9a7e0';ctx.fillRect(4,2,4,3);ctx.fillRect(3,5,6,4);ctx.fillStyle='#342820';ctx.fillRect(5,6,2,2);ctx.fillStyle='#f3e2a4';ctx.fillRect(1,4,1,4);ctx.fillRect(10,4,1,4);ctx.fillRect(0,5,1,2);ctx.fillRect(11,5,1,2);}
  else if(id==='studious'){ctx.fillStyle='#c6b4e0';ctx.fillRect(1,3,4,7);ctx.fillRect(7,3,4,7);ctx.fillStyle='#f3e2a4';ctx.fillRect(5,2,2,9);ctx.fillRect(2,5,2,1);ctx.fillRect(8,5,2,1);}
  else if(id==='vigilant'){ctx.fillStyle='#9fd4ff';ctx.fillRect(2,4,8,4);ctx.fillRect(4,2,4,8);ctx.fillStyle='#342820';ctx.fillRect(5,4,2,4);ctx.fillStyle='#f3e2a4';ctx.fillRect(5,5,2,2);}
  else if(id==='patient'){ctx.fillStyle='#a5efbb';ctx.fillRect(2,5,8,2);ctx.fillRect(5,2,2,8);ctx.fillStyle='#342820';ctx.fillRect(5,5,2,2);}
  else if(id==='steadfast'){ctx.fillRect(2,2,8,7);ctx.fillRect(4,9,4,2);ctx.fillStyle='#342820';ctx.fillRect(5,3,2,5);}
  else {ctx.fillRect(5,1,2,10);ctx.fillRect(2,5,8,2);ctx.fillRect(4,2,4,2);}
  ctx.restore();
}
export function selfCheck(){
  const failed=[],t=createTomb();t.bank.relics=6;
  t.floors[2].defenders=[{type:'skeleton',hp:6,max:6},{type:'banshee',hp:4,max:4},{type:'hexer',hp:7,max:7,mana:2,maxMana:4}];
  const before=JSON.stringify(t);if(train(t,2,'fervent',0)||JSON.stringify(t)!==before)failed.push('unearned discipline');
  scarLanding(t.floors[2]);scarLanding(t.floors[2]);
  const d=t.floors[2].defenders[0],hp=d.hp;
  if(!train(t,2,'steadfast',0)||d.hp!==hp+2)failed.push('steadfast life');
  const once=JSON.stringify(t);if(train(t,2,'fervent',0)||train(t,0,'steadfast',0)||JSON.stringify(t)!==once)failed.push('choice not exclusive');
  train(t,2,'fervent',1);train(t,2,'fervent',2);
  if(t.floors[2].defenders[2].maxMana!==5||t.floors[2].defenders[2].mana!==3)failed.push('hexer discipline');
  t.heroes=[{archetype:'squire',hp:30,maxHp:30,sanity:10,floor:2,progress:0,step:1}];stepTomb(t);
  if(t.heroes[0]?.sanity!==6)failed.push('fervent banshee production drain');
  t.floors[3].defenders=[{type:'skeleton',hp:8,max:8,vet:1}];t.bank.relics=0;
  const poor=JSON.stringify(t);if(train(t,3,'steadfast',0)||JSON.stringify(t)!==poor)failed.push('unaffordable discipline');
  const p=createTomb();p.bank.relics=1;p.floors[2].defenders=[{type:'skeleton',hp:3,max:8,vet:1}];
  const patient=p.floors[2].defenders[0];if(!train(p,2,'patient',0))failed.push('patient purchase');
  for(let i=0;i<3;i++)stepTomb(p);if(patient.hp!==3)failed.push('patient healed early');stepTomb(p);if(patient.hp!==4||patient.mendTicks!==0)failed.push('patient fourth-step mend');
  patient.hp=patient.max;for(let i=0;i<4;i++)stepTomb(p);if(patient.hp!==patient.max)failed.push('patient overhealed');
  patient.hp=0;for(let i=0;i<4;i++)stepTomb(p);if(patient.hp!==0)failed.push('patient revived the dead');
  for(const type of ['skeleton','hexer','banshee']){
    const v=createTomb();v.bank.relics=1;
    const d={type,hp:20,max:20,vet:1,mana:9,maxMana:9};v.floors[2].defenders=[d];
    if(!train(v,2,'vigilant',0))failed.push('vigilant purchase '+type);
    v.heroes=[{archetype:'squire',hp:200,maxHp:200,sanity:200,floor:2,progress:0,step:0}];
    for(let i=0;i<4;i++){const hp=d.hp;stepTomb(v);if(hp-d.hp!==([0,3].includes(i)?1:2))failed.push('vigilant cadence '+type+' '+i);}
    v.heroes=[];for(let i=0;i<8;i++)stepTomb(v);if(d.watchWard!==1)failed.push('vigilant stacked wards');
    d.hp=0;const tick=d.watchTicks;stepTomb(v);if(d.hp!==0||d.watchTicks!==tick)failed.push('vigilant revived or advanced dead');
  }
  const s=createTomb();s.bank.relics=2;s.floors[2].defenders=[{type:'hexer',hp:7,max:7,mana:0,maxMana:4,vet:1},{type:'skeleton',hp:6,max:6,vet:1}];
  if(train(s,2,'studious',1))failed.push('studious accepted a non-hexer');
  if(!train(s,2,'studious',0))failed.push('studious purchase');const scholar=s.floors[2].defenders[0];
  for(let i=0;i<3;i++)stepTomb(s);if(scholar.mana!==0)failed.push('studious recovered early');
  stepTomb(s);if(scholar.mana!==1||scholar.studyTicks!==0)failed.push('studious fourth step');
  scholar.mana=4;for(let i=0;i<4;i++)stepTomb(s);if(scholar.mana!==4)failed.push('studious exceeded capacity');
  scholar.hp=0;scholar.mana=0;for(let i=0;i<4;i++)stepTomb(s);if(scholar.mana!==0)failed.push('dead scholar recovered');
  // Keening: banshee only, one banked keen at once, +2 sanity on the cry that spends it, four-step cadence.
  const k=createTomb();k.bank.relics=2;k.floors[2].defenders=[{type:'banshee',hp:30,max:30,vet:1},{type:'skeleton',hp:6,max:6,vet:1}];
  if(train(k,2,'keening',1))failed.push('keening accepted a skeleton');
  if(!train(k,2,'keening',0))failed.push('keening purchase');const singer=k.floors[2].defenders[0];
  const mind={archetype:'squire',hp:500,maxHp:500,sanity:500,floor:2,progress:0,step:0};k.heroes=[mind];
  const drains=[];for(let i=0;i<9;i++){const was=mind.sanity;stepTomb(k);drains.push(was-mind.sanity);}
  if(drains.join(',')!=='5,3,3,5,3,3,3,5,3')failed.push('keening cadence '+drains.join(','));
  singer.hp=0;const tick=singer.keenTicks;stepTomb(k);if(singer.keenTicks!==tick)failed.push('dead banshee kept keening');
  return failed;
}
