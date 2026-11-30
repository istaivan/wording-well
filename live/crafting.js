// Bind two already-equipped parts. Existing gear and shop prices keep their effects.
import { canAfford, pay, createTomb, buyDefender, buyWare, stepTomb } from './tomb.js';
import { gateOpen } from './tallies.js';
import { JOBS } from './language-jobs.js';
import { DEF } from './tomb.js';
const DEF_DMG = Object.fromEntries(Object.entries(DEF).map(([k, v]) => [k, v.dmg]));

export const RECIPES = {
  graveplate: { name: 'Graveplate', parts: ['mail', 'whet'], cost: { bones: 2, relics: 1 }, kind: 0,
    hint: 'Mail and whetstone on one defender; bind for two life and one harder blow.' },
  wickglass: { name: 'Wickglass', parts: ['phial', 'lamp'], cost: { ichor: 1, shards: 1 }, kind: 1,
    hint: 'A hexer with a lit lamp; bind its phial for two more mana, filled once.' },
  saltplate: { name: 'Saltplate', parts: ['mail', 'salt'], cost: { bones: 2, shards: 1 }, kind: 2,
    hint: 'Mail and unused salt on a defender; soften its next three incoming blows by one.' },
  mournglass: { name: 'Mournglass', parts: ['crown', 'lamp'], cost: { ichor: 1, relics: 1 }, kind: 3,
    hint: 'A crowned banshee with a lit lamp; its next three cries drink one extra sanity.' },
  lampmail: { name:'Lampmail',parts:['mail','lamp'],cost:{bones:1,ichor:1},kind:4,
    hint:'Mail and a lit lamp on one defender; the lamp takes two more blows before going dark.' },
  emberedge:{name:'Emberedge',parts:['whet','lamp'],cost:{bones:1,relics:1},kind:5,
    hint:'A striking defender with a whetstone and lit lamp; its next three strikes burn one point harder.'},
  saltglass:{name:'Saltglass',parts:['phial','salt'],cost:{ichor:1,shards:1},kind:6,
    hint:'A hexer with mana and unused salt; two reserve mana answer when a bolt empties its phial.'},
  ashcrown:{name:'Ashcrown',parts:['crown','salt'],cost:{bones:2,relics:1},kind:7,
    hint:'Crown and unused salt on a striking defender or hexer; survive two lethal blows at two life, before ordinary salt.'},
  thornsalt:{name:'Thornsalt',parts:['whet','salt'],cost:{bones:1,shards:1},kind:8,
    hint:'A striking defender with a whetstone and unused salt; the next three blows it takes return one point to the striker.'},
};

// One quote owns both the button state and the purchase refusal. No wallet changes here.
export function craftQuote(tomb, floor, id, aim, tallies) {
  const recipe = RECIPES[id];
  if (!recipe) return { ok: false, why: 'No such binding.' };
  if (!Number.isInteger(floor) || floor <= 0 || !tomb.floors[floor]) return { ok: false, why: 'Pick a landing above the throne.' };
  const d = Number.isInteger(aim) && tomb.floors[floor].defenders[aim];
  if (!d || d.hp <= 0) return { ok: false, why: 'Aim a living defender.' };
  if (d.binding) return { ok: false, why: 'That one already bears a binding.' };
  if (!recipe.parts.every(p => gateOpen(tallies, p))) return { ok: false, why: 'Score both parts\' floor marks first.' };
  if (id === 'graveplate' && (!d.mail || !d.edge || d.type === 'hexer' || d.type === 'banshee'))
    return { ok: false, why: 'Aim a striking defender wearing mail and a whetstone.' };
  if (id === 'wickglass' && (d.type !== 'hexer' || !d.maxMana || !(d.lamp > 0)))
    return { ok: false, why: 'Aim a hexer with a lit lamp.' };
  if (id === 'saltplate' && (!d.mail || !d.salt)) return { ok: false, why: 'Aim a defender wearing mail and unused salt.' };
  if (id === 'mournglass' && (d.type !== 'banshee' || !d.crown || !(d.lamp > 0))) return { ok: false, why: 'Aim a crowned banshee with a lit lamp.' };
  if(id==='lampmail'&&(!d.mail||!(d.lamp>0)||d.type==='banshee'))return {ok:false,why:'Aim a striking defender or hexer wearing mail and a lit lamp.'};
  if(id==='emberedge'&&(!d.edge||!(d.lamp>0)||d.type==='hexer'||d.type==='banshee'))return {ok:false,why:'Aim a striking defender with a whetstone and lit lamp.'};
  if(id==='saltglass'&&(d.type!=='hexer'||!(d.mana>0)||!d.salt))return {ok:false,why:'Aim a hexer with mana and unused salt.'};
  if(id==='ashcrown'&&(!d.crown||!d.salt||d.type==='banshee'))return {ok:false,why:'Aim a striking defender or hexer with crown and unused salt.'};
  if(id==='thornsalt'&&(!d.edge||!d.salt||d.type==='hexer'||d.type==='banshee'))return {ok:false,why:'Aim a striking defender with a whetstone and unused salt.'};
  if (!canAfford(tomb.bank, recipe.cost)) return { ok: false, why: 'The purse will not cover the binding.' };
  return { ok: true, recipe, defender: d };
}

export function craft(tomb, floor, id, aim, tallies) {
  const q = craftQuote(tomb, floor, id, aim, tallies);
  if (!q.ok || !pay(tomb.bank, q.recipe.cost)) return false;
  const d = q.defender;
  const gain = JOBS.bindGain(q.recipe.kind);
  if (id === 'graveplate') { d.max += gain; d.hp += gain; d.edge += 1; }
  else if (id === 'wickglass') { d.maxMana += gain; d.mana = d.maxMana; }
  else if (id === 'saltplate') d.ward = gain;
  else if(id==='mournglass')d.cries=gain;
  else if(id==='emberedge')d.embers=gain;
  else if(id==='saltglass')d.reserve=gain;
  else if(id==='ashcrown')d.lastStand=gain;
  else if(id==='thornsalt')d.thorns=gain;
  else d.lamp+=gain;
  d.binding = id;
  tomb.bindings = (tomb.bindings | 0) + 1;
  return true;
}

export function paintBinding(ctx, id, x, y, size = 12) {
  const s = size / 12;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = id === 'graveplate' ? '#bdd1d4' : '#ad8bcc';
  if(id==='thornsalt'){ctx.fillStyle='#9fd07a';ctx.fillRect(5,1,2,10);ctx.fillRect(2,3,2,2);ctx.fillRect(8,5,2,2);ctx.fillRect(2,8,2,2);ctx.fillStyle='#e0e8ee';ctx.fillRect(8,9,3,2);ctx.fillRect(9,8,1,1);}
  else if(id==='ashcrown'){ctx.fillStyle='#e8b84a';ctx.fillRect(2,2,2,5);ctx.fillRect(5,4,2,3);ctx.fillRect(8,2,2,5);ctx.fillRect(2,7,8,2);ctx.fillStyle='#d7e4ea';ctx.fillRect(3,10,2,1);ctx.fillRect(7,10,2,1);}
  else if(id==='emberedge'){
    ctx.fillStyle='#e8b84a';ctx.fillRect(5,1,2,10);ctx.fillRect(2,7,8,2);
    ctx.fillStyle='#d66d3b';ctx.fillRect(2,2,2,4);ctx.fillRect(8,1,2,5);ctx.fillRect(4,3,4,2);
  }else if(id==='saltglass'){
    ctx.fillStyle='#ad8bcc';ctx.fillRect(4,1,4,2);ctx.fillRect(3,3,6,8);
    ctx.fillStyle='#f3e2a4';ctx.fillRect(4,6,4,1);ctx.fillRect(4,9,4,1);
  }else if(id==='lampmail'){
    ctx.fillStyle='#bdd1d4';ctx.fillRect(2,2,8,7);ctx.fillRect(4,9,4,2);
    ctx.fillStyle='#342820';ctx.fillRect(4,3,4,4);ctx.fillStyle='#f3e2a4';ctx.fillRect(5,3,2,5);
  } else if (id === 'saltplate') {
    ctx.fillStyle = '#d7e4ea'; ctx.fillRect(2,2,8,7);ctx.fillRect(4,9,4,2);
    ctx.fillStyle = '#342820';ctx.fillRect(5,3,2,5);ctx.fillRect(3,5,6,1);
  } else if (id === 'mournglass') {
    ctx.fillStyle = '#a5d5ce';ctx.fillRect(3,4,6,6);ctx.fillRect(2,8,8,2);
    ctx.fillStyle = '#e8b84a';ctx.fillRect(2,1,2,3);ctx.fillRect(5,2,2,2);ctx.fillRect(8,1,2,3);
  } else if (id === 'graveplate') {
    ctx.fillRect(2, 2, 8, 7); ctx.fillRect(4, 9, 4, 2);
    ctx.fillStyle = '#e8b84a'; ctx.fillRect(5, 1, 2, 9);
    ctx.fillStyle = '#342820'; ctx.fillRect(1, 5, 10, 1);
  } else {
    ctx.fillRect(4, 1, 4, 2); ctx.fillRect(3, 3, 6, 7);
    ctx.fillStyle = '#342820'; ctx.fillRect(4, 3, 4, 4);
    ctx.fillStyle = '#f3e2a4'; ctx.fillRect(5, 4, 2, 5); ctx.fillRect(4, 8, 4, 2);
  }
  ctx.restore();
}

export function selfCheck() {
  const failed = [], tallies = { rivet: 1, edge: 1, phial: 1, lamp: 1, wick: 1 };
  const t = createTomb(); t.bank = { bones: 20, ichor: 20, shards: 20, relics: 20 };
  buyDefender(t, 2, 'skeleton', tallies);
  const d = t.floors[2].defenders[0], untouched = JSON.stringify(t);
  if (craft(t, 2, 'graveplate', 0, tallies) || JSON.stringify(t) !== untouched) failed.push('missing parts spent resources');
  buyWare(t, 2, 'mail', 0, tallies); buyWare(t, 2, 'whet', 0, tallies);
  const hp = d.hp, bones = t.bank.bones, relics = t.bank.relics;
  if (!craft(t, 2, 'graveplate', 0, tallies) || d.hp !== hp + 2 || d.edge !== 2 || t.bank.bones !== bones - 2 || t.bank.relics !== relics - 1) failed.push('graveplate effect or cost');
  const once = JSON.stringify(t);
  if (craft(t, 2, 'graveplate', 0, tallies) || craft(t, 0, 'wickglass', 0, tallies) || craft(t, 2, 'wickglass', -1, tallies) || JSON.stringify(t) !== once) failed.push('binding repeat or invalid aim');
  t.heroes.push({ archetype: 'squire', hp: 30, sanity: 4, floor: 2, progress: 0, step: 1 });
  stepTomb(t);
  if (t.heroes[0]?.hp !== 26) failed.push('graveplate did not strengthen production combat');
  buyDefender(t, 3, 'hexer', tallies); buyWare(t, 3, 'lamp', 0, tallies);
  const h = t.floors[3].defenders[0]; h.mana = 1;
  const before = JSON.stringify(t);
  if (craft(t, 3, 'wickglass', 0, {}) || JSON.stringify(t) !== before) failed.push('closed marks spent resources');
  if (!craft(t, 3, 'wickglass', 0, tallies) || h.maxMana !== 6 || h.mana !== 6) failed.push('wickglass capacity');
  h.mana = 0; buyWare(t, 3, 'phial', 0, tallies);
  if (h.mana !== 6) failed.push('ordinary phial ignored bound capacity');
  buyDefender(t, 4, 'hexer', tallies); buyWare(t, 4, 'lamp', 0, tallies);
  t.bank.shards = 0; const poor = JSON.stringify(t);
  if (craft(t, 4, 'wickglass', 0, tallies) || JSON.stringify(t) !== poor) failed.push('unaffordable binding spent resources');
  const marks={rivet:1,salt:1,crown:1,lamp:1},s=createTomb();s.bank={bones:20,ichor:20,relics:20,shards:20};
  buyDefender(s,2,'skeleton');buyWare(s,2,'mail',0,marks);buyWare(s,2,'salt',0,marks);
  if(!craft(s,2,'saltplate',0,marks))failed.push('saltplate purchase');
  const guard=s.floors[2].defenders[0];s.heroes=[{archetype:'squire',hp:40,maxHp:40,sanity:20,floor:2,progress:0,step:1}];
  for(let i=0;i<3;i++)stepTomb(s);
  if(guard.hp!==6||guard.ward!==0||!guard.salt)failed.push('three warded blows');
  stepTomb(s);if(guard.hp!==4)failed.push('spent ward still softened a blow');
  const m=createTomb();m.bank={bones:20,ichor:20,relics:20,shards:20};buyDefender(m,2,'banshee');
  buyWare(m,2,'crown',0,marks);buyWare(m,2,'lamp',0,marks);
  if(!craft(m,2,'mournglass',0,marks))failed.push('mournglass purchase');
  const b=m.floors[2].defenders[0];b.hp=b.max=20;
  m.heroes=[{archetype:'squire',hp:40,maxHp:40,sanity:30,floor:2,progress:0,step:0}];
  for(let i=0;i<3;i++)stepTomb(m);
  if(m.heroes[0].sanity!==18||b.cries!==0)failed.push('three mourning cries');
  stepTomb(m);if(m.heroes[0].sanity!==15)failed.push('spent cry still strengthened drain');
  const l=createTomb();l.bank={bones:20,ichor:20,relics:20,shards:20};buyDefender(l,2,'skeleton');buyWare(l,2,'mail',0,marks);buyWare(l,2,'lamp',0,marks);
  if(!craft(l,2,'lampmail',0,marks))failed.push('lampmail purchase');
  const light=l.floors[2].defenders[0];l.heroes=[{archetype:'squire',hp:50,maxHp:50,sanity:20,floor:2,progress:0,step:1}];
  for(let i=0;i<4;i++)stepTomb(l);
  if(light.hp!==5||light.lamp!==0)failed.push('four lampmail blows');stepTomb(l);if(light.hp!==3)failed.push('spent lampmail still soaked');
  Object.assign(marks,{phial:1,wick:1,edge:1});
  const e=createTomb();e.bank={bones:20,ichor:20,relics:20,shards:20};
  buyDefender(e,2,'skeleton',marks);buyWare(e,2,'mail',0,marks);buyWare(e,2,'whet',0,marks);buyWare(e,2,'lamp',0,marks);
  if(!craft(e,2,'emberedge',0,marks))failed.push('emberedge purchase');
  stepTomb(e);if(e.floors[2].defenders[0].embers!==3)failed.push('idle ember spent');
  const ember=e.floors[2].defenders[0],foe={archetype:'squire',hp:100,maxHp:100,sanity:100,floor:2,progress:0,step:0};e.heroes=[foe];
  for(let i=0;i<4;i++){const hp=foe.hp,heard=stepTomb(e);if(hp-foe.hp!==(i<3?4:3)||heard.includes('ember')!==(i<3))failed.push('emberedge strike '+i);}
  if(ember.embers!==0)failed.push('emberedge charges');
  const spent=JSON.stringify(e);if(craft(e,2,'emberedge',0,marks)||JSON.stringify(e)!==spent)failed.push('emberedge rebound');
  const r=createTomb();r.bank={bones:20,ichor:20,relics:20,shards:20};buyDefender(r,2,'hexer',marks);buyWare(r,2,'salt',0,marks);
  const hex=r.floors[2].defenders[0];hex.mana=1;
  if(!craft(r,2,'saltglass',0,marks))failed.push('saltglass purchase');
  stepTomb(r);if(hex.mana!==1||hex.reserve!==2)failed.push('idle reserve spent');
  r.heroes=[{archetype:'squire',hp:100,maxHp:100,sanity:100,floor:2,progress:0,step:0}];
  for(let i=0;i<4;i++){const heard=stepTomb(r);if(heard.includes('bolt')!==(i<3)||heard.includes('reserve')!==(i<2))failed.push('saltglass bolt '+i);}
  if(hex.mana!==0||hex.reserve!==0)failed.push('saltglass reserve exhausted');
  const dead=createTomb();dead.bank={...r.bank};dead.floors[2].defenders=[{type:'hexer',hp:7,max:7,mana:0,maxMana:4,salt:1}];
  const empty=JSON.stringify(dead);if(craft(dead,2,'saltglass',0,marks)||JSON.stringify(dead)!==empty)failed.push('empty saltglass accepted');
  const k=createTomb(),striker={type:'skeleton',hp:6,max:6,edge:1,embers:3,salt:1};k.floors[2].defenders=[striker];
  k.heroes=[{archetype:'knight',hp:30,maxHp:30,sanity:30,floor:2,progress:0,step:0,broke:false}];stepTomb(k);
  if(striker.embers!==3||striker.hp!==1)failed.push('knight break spent an ember strike');
  const a=createTomb();a.bank={bones:20,ichor:20,relics:20,shards:20};buyDefender(a,2,'skeleton');buyWare(a,2,'crown',0,marks);buyWare(a,2,'salt',0,marks);
  const ash=a.floors[2].defenders[0];if(!craft(a,2,'ashcrown',0,marks))failed.push('ashcrown purchase');
  a.heroes=[{archetype:'squire',hp:100,maxHp:100,sanity:100,floor:2,progress:0,step:0}];
  for(let i=0;i<2;i++){ash.hp=1;const heard=stepTomb(a);if(ash.hp!==2||ash.lastStand!==1-i||!ash.salt||!heard.includes('ash'))failed.push('ashcrown lethal survival');}
  ash.hp=1;stepTomb(a);if(ash.hp!==1||ash.salt!==0)failed.push('ashcrown ignored ordinary salt');
  stepTomb(a);if(a.floors[2].defenders.length)failed.push('spent ashcrown prevented death');
  // Thornsalt: earned through the shop path, three returned points, then ordinary blows.
  const th=createTomb();th.bank={bones:20,ichor:20,relics:20,shards:20};buyDefender(th,2,'knight',marks);
  const thorn=th.floors[2].defenders[0];const raw=JSON.stringify(th);if(craft(th,2,'thornsalt',0,marks)||JSON.stringify(th)!==raw)failed.push('thornsalt without parts');
  buyWare(th,2,'whet',0,marks);buyWare(th,2,'salt',0,marks);thorn.hp=thorn.max=40;
  if(craft(th,2,'thornsalt',0,{edge:1})||!craft(th,2,'thornsalt',0,marks)||thorn.thorns!==3||!thorn.salt)failed.push('thornsalt purchase');
  const brute={archetype:'squire',hp:200,maxHp:200,sanity:200,floor:2,progress:0,step:0};th.heroes=[brute];
  for(let i=0;i<4;i++){const hp=brute.hp,heard=stepTomb(th),strike=DEF_DMG.knight+1;if(hp-brute.hp!==strike+(i<3?1:0)||heard.includes('thorn')!==(i<3))failed.push('thornsalt blow '+i);}
  if(thorn.thorns!==0)failed.push('thornsalt charges');
  const hexq=createTomb();hexq.bank={bones:20,ichor:20,relics:20,shards:20};hexq.floors[2].defenders=[{type:'hexer',hp:7,max:7,mana:2,maxMana:4,edge:1,salt:1}];
  if(craft(hexq,2,'thornsalt',0,marks))failed.push('thornsalt accepted a hexer');
  return failed;
}
