// The shaft above the throne. Defenders and heroes pair 1:1.
// A banshee drains sanity and does not hold a hero on the landing.
// A knight breaks the first defender, then walks. A thief crosses an empty landing.
// A warden holds every hero on the landing and shrugs one point of a blow.
// A censer mends for four steps. A bell pulls heroes back.
// A hexer spends mana on a bolt and does not hold the landing.
// Gear, a can, and a phial need the matching floor mark.
// The fallen leave remnants on their landing for a few steps. A slain hero's remnant
// pays one bone as it fades: the stair keeps its dead. Defenders who hold through two
// hero deaths on their landing become veterans: two more life and one more blow.

import { STAIR } from "./stair.js";
import { gateOpen } from "./tallies.js";
import { JOBS } from "./language-jobs.js";
import {flare} from './stair-effects.js';
import { stepTraps, held } from './traps.js';

export const DEF = {
  skeleton: { hp: 6, dmg: 2, cost: { bones: 3 } },
  ghoul: { hp: 8, dmg: 3, cost: { bones: 2, ichor: 1 } },
  banshee: { hp: 4, dmg: 0, cost: { ichor: 1, shards: 1 } },
  knight: { hp: 14, dmg: 4, cost: { relics: 1 } },
  warden: { hp: 12, dmg: 2, cost: { bones: 4, ichor: 1 } },
  hound: { hp: 5, dmg: 2, cost: { bones: 2 } },
  hexer: { hp: 7, dmg: 0, cost: { ichor: 1, shards: 1 }, mana: 4, maxMana: 4 },
  wight: { hp: 10, dmg: 1, cost: { bones: 2, ichor: 1 } },
  rat: { hp: 3, dmg: 1, cost: { bones: 1 } },
};

export const HERO = {
  squire: { hp: 6, sanity: 4, step: 1, dmg: 2 },
  knight: { hp: 16, sanity: 6, step: 0.55, dmg: 4 },
  cleric: { hp: 8, sanity: 10, step: 0.8, dmg: 1 },
  thief: { hp: 7, sanity: 5, step: 1.25, dmg: 2 },
  mage: { hp: 9, sanity: 7, step: 0.85, dmg: 3 },
  ranger: { hp: 8, sanity: 5, step: 1.1, dmg: 2 },
};

export const WARES = {
  mail: { bones: 2 },
  whet: { ichor: 1 },
  can: { ichor: 1 },
  phial: { shards: 1 },
  oil: { bones: 1 },
  banner: { relics: 1 },
  brand: { shards: 1 },
  nail: { bones: 1, shards: 1 },
  lamp: { ichor: 1 },
  salt: { bones: 1, ichor: 1 },
  crown: { relics: 1 },
};

const ORDER = ["squire", "thief", "cleric", "knight", "mage", "ranger"];

export const REMNANT_STEPS = 4;
export const VETERAN_SCARS = 2;
export const SALVAGE_BONES = 1;

export function leaveRemnant(fl, kind, type) {
  if (!fl) return;
  if (!fl.remnants) fl.remnants = [];
  fl.remnantSlot = ((fl.remnantSlot | 0) + 1) % 5;
  fl.remnants.push({ kind, type, age: 0, slot: fl.remnantSlot });
}

// Every defender standing on the landing where a hero fell takes a scar.
export function scarLanding(fl, heard) {
  if (!fl) return;
  for (const d of fl.defenders || []) {
    if (d.hp <= 0) continue;
    d.scars = (d.scars | 0) + 1;
    if (!d.vet && JOBS.rank(d.scars)) {
      d.vet = 1;
      d.max = (d.max || d.hp) + 2;
      d.hp += 2;
      if (heard) heard.push("veteran");
    }
    // Ranks past I (2.40): one more life at each, and the stair names the promotion.
    const tier = JOBS.tier(d.scars);
    if (d.vet && tier > (d.tier | 0)) {
      if ((d.tier | 0) >= 1) { d.max += 1; d.hp += 1; if (heard) heard.push("rank"); (fl.promoted ||= []).push({ type: d.type, tier }); }
      d.tier = tier;
    }
  }
}

// Remnants age one step. A hero's remnant pays its bone as it fades.
export function fadeRemnants(tomb, heard) {
  for (const fl of tomb.floors) {
    if (!fl.remnants || !fl.remnants.length) continue;
    const keep = [];
    for (const r of fl.remnants) {
      r.age += 1;
      if (JOBS.remnantLeft(r.age) > 0) { keep.push(r); continue; }
      if (r.vet) {
        // A fallen veteran's banner: one relic as it fades.
        tomb.bank.relics += 1;
        if (heard) heard.push("salvage");
      } else if (JOBS.salvage(+(r.kind === "hero"), r.age)) {
        tomb.bank.bones += SALVAGE_BONES;
        tomb.salvaged = (tomb.salvaged | 0) + SALVAGE_BONES;
        if (heard) heard.push("salvage");
      }
    }
    fl.remnants = keep;
  }
}

function buryHeroes(tomb, heard) {
  const living = [];
  for (const h of tomb.heroes) {
    if (h.hp > 0 && h.sanity > 0) { living.push(h); continue; }
    const fl = tomb.floors[h.floor];
    leaveRemnant(fl, "hero", h.archetype);
    scarLanding(fl, heard);
    (tomb.fallen ||= []).push({ type: h.archetype, kind: ORDER.indexOf(h.archetype), floor: h.floor, wave: tomb.wave });
    if (heard) heard.push("fall");
  }
  tomb.heroes = living;
}

function landing() {
  return { defenders: [], trap: false };
}

export function createTomb() {
  return {
    floors: Array.from({ length: 7 }, () => landing()),
    heroes: [],
    bank: { bones: 0, ichor: 0, relics: 0, shards: 0 },
    wave: 0,
    lost: false,
  };
}

export function canAfford(bank, cost) {
  return Object.entries(cost).every(([k, v]) => (bank[k] | 0) >= v);
}

export function pay(bank, cost) {
  if (!canAfford(bank, cost)) return false;
  for (const [k, v] of Object.entries(cost)) bank[k] -= v;
  return true;
}

export function rewardForWords(words, opts = {}) {
  const bank = { bones: 0, ichor: 0, relics: 0, shards: 0 };
  for (const w of words) {
    const n = w.word.length;
    if (opts.ladder) {
      // The length ladder: a four-letter word pays a second bone, and every letter past
      // four pays one more. Income follows letters, not the count of words. (D job)
      bank.bones += JOBS.ladder(n, 0);
      bank.ichor += JOBS.ladder(n, 1);
      bank.relics += JOBS.ladder(n, 2);
    } else {
      if (n >= 7) bank.relics += 1;
      if (n >= 5) bank.ichor += 1;
      else bank.bones += 1;
    }
    if (/[JQXZ?]/.test(w.raw || w.word)) bank.shards += 1;
  }
  if (words.length >= 2) bank.bones += words.length;
  if ((opts.fullLines | 0) > 0) bank.relics += opts.fullLines;
  if ((opts.extraRelics | 0) > 0) bank.relics += opts.extraRelics;
  if (opts.touched && (opts.overflow | 0) <= 0) {
    bank.bones = Math.floor(bank.bones / 2);
    bank.ichor = Math.floor(bank.ichor / 2);
  }
  if ((opts.overflow | 0) > 0) bank.bones += opts.overflow;
  if (opts.doubleNext) {
    bank.bones *= 2;
    bank.ichor *= 2;
    bank.relics *= 2;
    bank.shards *= 2;
  }
  return bank;
}

export function mergeBank(into, add) {
  into.bones += add.bones;
  into.ichor += add.ichor;
  into.relics += add.relics;
  into.shards += add.shards;
}

export function buyDefender(tomb, floorIndex, type, tallies) {
  if (floorIndex <= 0 || floorIndex >= tomb.floors.length) return false;
  if (!gateOpen(tallies, type)) return false;
  const fl = tomb.floors[floorIndex];
  if (fl.defenders.length >= (fl.cap || 3)) return false;
  const spec = DEF[type];
  if (!spec || !pay(tomb.bank, spec.cost)) return false;
  const body = { type, hp: spec.hp, max: spec.hp, pace: 0, dir: 1 };
  if (spec.mana) {
    body.mana = spec.mana;
    body.maxMana = spec.maxMana || spec.mana;
  }
  fl.defenders.push(body);
  return true;
}

function vigilantBlow(d,blow,heard){
  const n=blow|0;
  if(n>0&&(d.watchWard|0)>0){d.watchWard=0;flare(d,'ward');heard.push('ward');return JOBS.wardBlow(n,1);}
  return n;
}
function suffer(d, blow,heard,attacker) {
  // Thornsalt answers the blow as it lands, before any softening.
  if (attacker && JOBS.thornBack(blow | 0, d.thorns | 0)) { attacker.hp -= 1; d.thorns -= 1; flare(d, 'thorn'); heard.push('thorn'); }
  let n = vigilantBlow(d,blow,heard);
  if ((d.ward | 0) > 0 && n > 0) { n = JOBS.wardBlow(n,d.ward); d.ward -= 1; }
  if ((d.lamp | 0) > 0) {
    n = n > 0 ? n - 1 : 0;
    d.lamp -= 1;
  }
  if (d.crown || d.type === "warden") n = STAIR.soak(n);
  if(JOBS.lastStand(d.hp,n,d.lastStand|0)){d.hp=2;d.lastStand--;flare(d,'ash');heard.push('ash');}
  else if (d.salt && d.hp - n <= 0) {
    d.hp = 1;
    d.salt = 0;
  } else d.hp -= n;
}

export function buyWare(tomb, floorIndex, ware, aim, tallies) {
  if (!gateOpen(tallies, ware)) return false;
  if (floorIndex <= 0 || floorIndex >= tomb.floors.length) return false;
  const fl = tomb.floors[floorIndex];
  const cost = WARES[ware];
  if (!cost) return false;
  if (ware === "oil") {
    if (!fl.trap || !((fl.spike | 0) > 0 && (fl.spike | 0) < 3)) return false;
    if (!pay(tomb.bank, cost)) return false;
    fl.spike = (fl.spike | 0) + 1;
    return true;
  }
  if (ware === "banner") {
    if ((fl.cap | 0) >= 4) return false;
    if (!pay(tomb.bank, cost)) return false;
    fl.cap = 4;
    return true;
  }
  if (ware === "brand") {
    if (tomb.ire) return false;
    if (!pay(tomb.bank, cost)) return false;
    tomb.ire = true;
    return true;
  }
  if (ware === "nail") {
    const living = tomb.heroes.filter((h) => h.floor === floorIndex && h.hp > 0 && h.sanity > 0);
    if (!living.length) return false;
    if (!pay(tomb.bank, cost)) return false;
    for (const h of living) h.sanity -= 2;
    return true;
  }
  const d = fl.defenders[aim | 0];
  if (!d || d.hp <= 0) return false;
  if (ware === "mail") {
    if (d.mail) return false;
    if (!pay(tomb.bank, cost)) return false;
    d.max = (d.max || d.hp) + 3;
    d.hp += 3;
    d.mail = 1;
    return true;
  }
  if (ware === "whet") {
    if (d.edge) return false;
    if (!pay(tomb.bank, cost)) return false;
    d.edge = (d.edge | 0) + 1;
    return true;
  }
  if (ware === "can") {
    const max = d.max || d.hp;
    if (d.hp >= max) return false;
    if (!pay(tomb.bank, cost)) return false;
    d.hp = STAIR.canHeal(d.hp, max, 4);
    return true;
  }
  if (ware === "phial") {
    if (d.type !== "hexer") return false;
    const max = d.maxMana | 0;
    if ((d.mana | 0) >= max) return false;
    if (!pay(tomb.bank, cost)) return false;
    d.mana = max;
    return true;
  }
  if (ware === "lamp") {
    if ((d.lamp | 0) > 0) return false;
    if (!pay(tomb.bank, cost)) return false;
    d.lamp = 2;
    return true;
  }
  if (ware === "salt") {
    if (d.salt) return false;
    if (!pay(tomb.bank, cost)) return false;
    d.salt = 1;
    return true;
  }
  if (ware === "crown") {
    if (d.crown) return false;
    if (!pay(tomb.bank, cost)) return false;
    d.max = (d.max || d.hp) + 2;
    d.hp += 2;
    d.crown = 1;
    return true;
  }
  return false;
}

export function buyFloor(tomb) {
  if (!pay(tomb.bank, { bones: 4, ichor: 1 })) return false;
  tomb.floors.push(landing());
  return true;
}

export function buyTrap(tomb, floorIndex) {
  const fl = tomb.floors[floorIndex];
  if (!fl || floorIndex <= 0 || fl.trap) return false;
  if (!pay(tomb.bank, { bones: 2 })) return false;
  fl.trap = true;
  fl.spike = 3;
  return true;
}

export function buyCenser(tomb, floorIndex) {
  const fl = tomb.floors[floorIndex];
  if (!fl || floorIndex <= 0 || (fl.censer | 0) > 0) return false;
  if (!pay(tomb.bank, { ichor: 1 })) return false;
  fl.censer = 4;
  return true;
}

export function ringBell(tomb, floorIndex) {
  const fl = tomb.floors[floorIndex];
  if (!fl || floorIndex <= 0) return false;
  if (!pay(tomb.bank, { shards: 1 })) return false;
  const above = Math.min(tomb.floors.length - 1, floorIndex + 1);
  for (const h of tomb.heroes) {
    if (h.floor !== floorIndex && h.floor !== above) continue;
    const milli = Math.round((h.progress || 0) * 1000);
    h.progress = STAIR.pull(milli) / 1000;
  }
  fl.bell = 2;
  return true;
}

export function spawnHero(tomb) {
  const name = ORDER[tomb.wave % ORDER.length];
  const b = HERO[name];
  tomb.wave++;
  tomb.heroes.push({
    archetype: name,
    hp: b.hp + tomb.wave,
    maxHp: b.hp + tomb.wave,
    sanity: b.sanity,
    floor: tomb.floors.length - 1,
    progress: 0,
    step: b.step,
    broke: false,
  });
}

export function hexHeroes(tomb, dmg) {
  for (const h of tomb.heroes) h.hp -= dmg;
  buryHeroes(tomb, null);
}

export function stepTomb(tomb) {
  const heard = [];
  if (tomb.lost) return heard;
  const ire = !!tomb.ire;
  tomb.ire = false;
  fadeRemnants(tomb, heard);
  for (const h of tomb.heroes) {
    const fl = tomb.floors[h.floor];
    if (!fl || !fl.trap || h.floor <= 0 || h.hp <= 0) continue;
    if (fl.spike == null) fl.spike = 3;
    if (fl.spike <= 0) {
      fl.trap = false;
      continue;
    }
    h.hp -= 1;
    fl.spike -= 1;
    heard.push("spike");
    if (fl.spike <= 0) fl.trap = false;
  }
  stepTraps(tomb, heard);
  for (let fi = tomb.floors.length - 1; fi >= 1; fi--) {
    const fl = tomb.floors[fi];
    for(const d of fl.defenders)if(d.hp>0&&d.discipline==='patient'){
      d.mendTicks=(d.mendTicks|0)+1;
      if(JOBS.patientTick(d.mendTicks)){d.hp=Math.min(d.max||d.hp,d.hp+1);d.mendTicks=0;}
    }
    for(const d of fl.defenders)if(d.hp>0&&d.discipline==='vigilant'){
      d.watchTicks=(d.watchTicks|0)+1;
      if(JOBS.patientTick(d.watchTicks)){d.watchWard=1;d.watchTicks=0;}
    }
    for(const d of fl.defenders)if(d.hp>0&&d.discipline==='keening'){
      d.keenTicks=(d.keenTicks|0)+1;
      if(JOBS.patientTick(d.keenTicks)){d.keen=1;d.keenTicks=0;}
    }
    for(const d of fl.defenders)if(d.hp>0&&d.discipline==='studious'){
      d.studyTicks=(d.studyTicks|0)+1;
      if(JOBS.patientTick(d.studyTicks)){const mana=JOBS.studyMana(d.mana|0,d.maxMana|0);if(mana>d.mana){flare(d,'study');heard.push('study');}d.mana=mana;d.studyTicks=0;}
    }
    const lit = (fl.censer | 0) > 0;
    if (lit) {
      for (const d of fl.defenders) {
        if (d.hp > 0) d.hp = STAIR.mend(d.hp, d.max || d.hp);
      }
      fl.censer -= 1;
      heard.push("censer");
    }
    if ((fl.bell | 0) > 0) fl.bell -= 1;
    const heroes = tomb.heroes.filter((h) => h.floor === fi && h.hp > 0 && h.sanity > 0);
    const cross = (h) => {
      if (held(h)) return;
      if (h.archetype === "thief") h.progress = 1;
      else if (h.archetype === "ranger") h.progress += h.step * 0.55;
      else h.progress += h.step * 0.35;
    };
    if (fl.defenders.length === 0) {
      for (const h of heroes) cross(h);
    } else {
      const blockers = fl.defenders.filter((d) => d.hp > 0 && d.type !== "banshee" && d.type !== "hexer");
      const banshees = fl.defenders.filter((d) => d.hp > 0 && d.type === "banshee");
      const wardens = blockers.filter((d) => d.type === "warden");
      heroes.forEach((h, i) => {
        const b = banshees[i];
        if (!b) return;
        let drain = h.archetype === "cleric" ? 4 : 3;
        if (lit) drain = Math.max(1, drain - 1);
        drain += b.zeal | 0;
        if ((b.cries | 0) > 0) { drain += 1; b.cries -= 1; }
        if ((b.keen | 0) > 0) { drain = JOBS.keenDrain(drain, b.keen); b.keen = 0; flare(b, 'keen'); heard.push('keen'); }
        h.sanity -= drain;
        b.hp -= vigilantBlow(b,HERO[h.archetype].dmg,heard);
      });
      for (const d of fl.defenders) {
        if (d.hp <= 0 || d.type !== "hexer" || (d.mana | 0) <= 0) continue;
        const living = heroes.filter((h) => h.hp > 0 && h.sanity > 0);
        if (!living.length) continue;
        let target = living[0];
        for (const h of living) if ((h.progress || 0) > (target.progress || 0)) target = h;
        let bolt = STAIR.boltDmg(d.mana, ire ? 1 : 0);
        if (target.archetype === "mage") bolt += 1;
        target.hp -= bolt;
        d.mana = STAIR.manaSpend(d.mana);
        if(JOBS.reserveMana(d.mana,d.reserve|0)){d.mana=1;d.reserve--;flare(d,'reserve');heard.push('reserve');}
        if (!held(target)) suffer(d, HERO[target.archetype].dmg,heard,target);
        heard.push("bolt");
      }
      heroes.forEach((h, i) => {
        const d = blockers[i];
        if (!d) {
          if (wardens.length) {
            let dmg = DEF.warden.dmg * wardens.length;
            if (ire) dmg *= 2;
            h.hp -= dmg;
            heard.push("warden");
            return;
          }
          cross(h);
          return;
        }
        if (h.archetype === "knight" && !h.broke && !held(h)) {
          h.broke = true;
          h.hp -= 2;
          if(JOBS.lastStand(d.hp,d.hp,d.lastStand|0)){d.hp=2;d.lastStand--;flare(d,'ash');heard.push('ash');}
          else if (d.salt) { d.hp = 1; d.salt = 0; }
          else d.hp = 0;
          return;
        }
        let dmg = (DEF[d.type].dmg | 0) + (d.edge | 0) + (d.vet | 0);
        if((d.embers|0)>0){dmg=JOBS.emberHit(dmg,d.embers);d.embers--;flare(d,'ember');heard.push('ember');}
        if (ire) dmg *= 2;
        if (d.type === "ghoul" && h.hp * 2 < h.maxHp) dmg += 2;
        if (d.type === "knight") h.step = Math.min(h.step, 0.4);
        if (d.type === "wight") h.progress = Math.max(0, (h.progress || 0) - 0.2);
        h.hp -= dmg;
        if (!held(h)) suffer(d, HERO[h.archetype].dmg,heard,h);
        if (d.type === "warden") heard.push("warden");
      });
      const docs = heroes.filter((h) => h.archetype === "cleric" && h.hp > 0);
      if (docs.length) {
        for (const h of heroes) {
          if (h.archetype !== "cleric") h.hp = Math.min(h.maxHp, h.hp + docs.length);
        }
      }
      for (const d of fl.defenders) if (d.hp <= 0) { leaveRemnant(fl, "defender", d.type); if (d.vet) fl.remnants[fl.remnants.length - 1].vet = 1; }
      fl.defenders = fl.defenders.filter((d) => d.hp > 0);
    }
  }
  buryHeroes(tomb, heard);
  for (const h of [...tomb.heroes]) {
    if (h.progress >= 1) {
      h.progress = 0;
      h.floor -= 1;
      if (h.floor <= 0) tomb.lost = true;
    }
  }
  return heard;
}

export function selfCheckRemnants() {
  const failed = [];
  const tomb = createTomb();
  tomb.floors[3].defenders.push({ type: "skeleton", hp: 6, max: 6, pace: 0, dir: 1 });
  tomb.heroes.push({ archetype: "squire", hp: 1, maxHp: 1, sanity: 4, floor: 3, progress: 0.5, step: 1, broke: false });
  const heard = stepTomb(tomb);
  const fl = tomb.floors[3];
  if (tomb.heroes.length || !heard.includes("fall")) failed.push("a slain hero did not fall");
  if (!(fl.remnants || []).some(r => r.kind === "hero" && r.type === "squire")) failed.push("no hero remnant on the landing");
  if (fl.defenders[0].scars !== 1 || fl.defenders[0].vet) failed.push("first scar");
  const bones = tomb.bank.bones;
  for (let i = 0; i < REMNANT_STEPS - 1; i++) stepTomb(tomb);
  if (tomb.bank.bones !== bones) failed.push("salvage paid early");
  const paid = stepTomb(tomb);
  if (tomb.bank.bones !== bones + SALVAGE_BONES || !paid.includes("salvage") || fl.remnants.length) failed.push("salvage on fade");
  tomb.heroes.push({ archetype: "thief", hp: 1, maxHp: 1, sanity: 4, floor: 3, progress: 0.2, step: 1, broke: false });
  const ranked = stepTomb(tomb);
  const d = fl.defenders[0];
  if (!d.vet || d.max !== 8 || !ranked.includes("veteran")) failed.push("veteran at two scars");
  if (d.tier !== 1) failed.push("veteran is rank I");
  for (let i = 0; i < 2; i++) scarLanding(fl, ranked);
  if (d.tier !== 2 || d.max !== 9 || d.vet !== 1 || !ranked.includes("rank") || fl.promoted?.at(-1)?.tier !== 2) failed.push("rank II at four scars");
  for (let i = 0; i < 12; i++) scarLanding(fl, ranked);
  if (d.tier !== 5 || d.max !== 12) failed.push("rank V at sixteen scars: " + d.tier + " " + d.max);
  tomb.heroes.push({ archetype: "squire", hp: 20, maxHp: 20, sanity: 9, floor: 3, progress: 0.2, step: 1, broke: false });
  stepTomb(tomb);
  if (tomb.heroes[0].hp !== 20 - (DEF.skeleton.dmg + 1)) failed.push("veteran blow");
  const t2 = createTomb();
  t2.floors[2].defenders.push({ type: "rat", hp: 1, max: 1, pace: 0, dir: 1 });
  t2.heroes.push({ archetype: "knight", hp: 30, maxHp: 30, sanity: 9, floor: 2, progress: 0.1, step: 0.5, broke: false });
  stepTomb(t2);
  if (!(t2.floors[2].remnants || []).some(r => r.kind === "defender" && r.type === "rat")) failed.push("no defender remnant");
  const t3 = createTomb();
  t3.floors[2].remnants = [{ kind: "defender", type: "ghoul", age: REMNANT_STEPS - 1, slot: 0, vet: 1 }];
  stepTomb(t3);
  if (t3.bank.relics !== 1 || t3.bank.bones !== 0) failed.push("a fallen veteran's banner did not pay its relic");
  return failed;
}
