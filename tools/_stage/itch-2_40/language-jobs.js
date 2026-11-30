// Every job begins as the production JS twin; verified native exports replace it.
// 1.23 gave each language one small job. 1.36 distils this sitting's rules into them:
// growth patience, held words and the crowd line, the length ladder, remnants, veterans,
// carved stems, the level by letters, the ladder share and the fall epitaph.
export const JOBS = {
  admit: (length, age, full) => +(length > 3 || age >= 2 || full !== 0),
  // Growth patience. waited = locks since first seen. A word that cannot grow waits one lock
  // at three letters and none at four; one that can grow waits grace locks at three, one at four.
  patience: (length, waited, full, grows, grace) => +(full !== 0 || length >= 5 ||
    (length === 4 ? (!grows || waited >= 1) : waited >= (grows ? grace : 1))),
  contains: (start, length, outer, span) => +(span > length && outer <= start && outer + span >= start + length),
  // A three-letter word off a full line and outside the theme is held as material.
  held: (length, onLine, theme) => +(length === 3 && !onLine && !theme),
  // Past permille thousandths of the grid filled, held words take the usual patience.
  crowded: (filled, all, permille) => +(all > 0 && filled * 1000 >= all * permille),
  topic: (round, count) => count > 0 ? ((Math.max(1,round)-1) % count) : 0,
  // Which of the four fall lines the log prints: hero kind, landing and wave all turn it.
  epitaph: (kind, landing, wave) => (Math.max(0, kind) * 7 + Math.max(0, landing) * 3 + Math.max(0, wave)) % 4,
  need: kind => [2,1,1,3,2,3][Math.max(0,Math.min(5,kind))],
  // The length ladder per word. kind 0 bones, 1 ichor, 2 relics.
  ladder: (length, kind) => kind === 2 ? +(length >= 7) : kind === 1 ? +(length >= 5)
    : length >= 5 ? length - 4 : length === 4 ? 2 : length >= 1 ? 1 : 0,
  countdown: waves => Math.max(0,8-Math.max(0,waves)),
  remnantLeft: age => Math.max(0, 4 - Math.max(0, age)),
  salvage: (hero, age) => +(hero !== 0 && age >= 4),
  delay: index => Math.min(7,Math.max(0,index))*180,
  share: (part, all) => all > 0 ? Math.floor(Math.max(0, part) * 100 / all) : 0,
  reward: pay => 250*Math.max(1,pay),
  rank: scars => scars >= 2 ? 1 : 0,
  // Veteran rank I-V (2.40): 2, 4, 7, 11 and 16 scars.
  tier: scars => scars >= 16 ? 5 : scars >= 11 ? 4 : scars >= 7 ? 3 : scars >= 4 ? 2 : scars >= 2 ? 1 : 0,
  level: (letters, per) => 1 + Math.floor(Math.max(0, letters) / Math.max(1, per)),
  stem: (wordLength, run) => Math.max(0, Math.min(run, wordLength - 2)),
  // Relics for a carved word spelled whole: one, and a second at eight letters.
  carvePay: (carved, length) => carved ? (length >= 8 ? 2 : 1) : 0,
  bindGain: kind => [0,1,4,6,7].includes(kind)?2:[2,3,5,8].includes(kind)?3:0,
  // Thornsalt (2.40): a charged blow taken returns one point to the striker.
  thornBack:(blow,charges)=> +(charges>0&&blow>0),
  // Keening (2.40): a banked keen adds two to a banshee's cry.
  keenDrain:(drain,banked)=>Math.max(0,drain)+(banked>0?2:0),
  // Stonefall (2.40): six, one more each fourth wave, never past twelve.
  stoneFall: wave => 6 + Math.min(6, Math.max(0, wave) >> 2),
  lastStand:(hp,blow,charges)=> +(charges>0&&blow>0&&hp-blow<=0),
  studyMana:(mana,max)=>Math.min(Math.max(0,max),Math.max(0,mana)+1),
  flashFrame:(age,duration,frames)=>Math.min(Math.max(0,frames-1),Math.floor(Math.max(0,age)*Math.max(1,frames)/Math.max(1,duration))),
  emberHit:(blow,charges)=>Math.max(0,blow)+ +(charges>0&&blow>0),
  reserveMana:(mana,reserve)=> +(mana===0&&reserve>0),
  patientTick: ticks => +(ticks>=4),
  // Brag grafts for the existing 2.10 rules; float ABIs preserve the JS domains.
  chanceFactor:used=>used>0?2+Math.min(used,4):0,
  chanceCount:roll=>roll<0.65?1:roll<0.9?2:roll<0.98?3:4,
  drought:(drops,last)=>Math.max(0,drops-last),
  revealAlive:(clock,start)=>+(clock>=start&&clock<start+0.9),
  dingSteps:used=>Math.min(used,6)*2,
  wardBlow: (blow, charges) => Math.max(0, blow - +(charges > 0 && blow > 0)),
};
export const LANGUAGE_STATUS = {};
export const INSCRIPTION = { text: 'WORDS GROW' };
const range = n => Array.from({ length: n }, (_, i) => i);
const grid = (...dims) => dims.reduce((rows, n) => rows.flatMap(r => range(n).map(i => [...r, i])), [[]]);
// Probe sets: every argument tuple a module must answer exactly like its twin before it is adopted.
export const SUITES = {
  admit: grid(6, 4, 2),
  patience: grid(7, 5, 2, 2, 4),
  contains: grid(6, 6, 6, 8),
  held: grid(6, 2, 2),
  crowded: [...grid(12, 12, 1).map(([a, b]) => [a, b + 1, 500]), [113, 225, 500], [112, 225, 500], [0, 0, 500]],
  topic: grid(80, 40).map(([r, c]) => [r, c]),
  epitaph: grid(6, 9, 30),
  need: grid(8).map(([k]) => [k - 1]),
  ladder: grid(16, 3),
  countdown: grid(12).map(([w]) => [w - 1]),
  remnantLeft: grid(8).map(([a]) => [a - 1]),
  salvage: grid(2, 7),
  delay: grid(14).map(([i]) => [i - 1]),
  share: [...grid(30, 30).filter(([p, a]) => p <= a), [0, 0]],
  reward: [[1], [2], [3]],
  rank: grid(6),
  tier: grid(21).map(([s]) => [s - 1]),
  level: [...grid(200, 1).map(([l]) => [l, 28]), [57, 1], [3, 0]],
  stem: grid(16, 6),
  carvePay: grid(2, 16),
  bindGain: [[-1], [0], [1], [2], [3], [4], [5], [6], [7], [8], [2147483647]],
  lastStand:grid(8,8,4).map(([h,b,c])=>[h,b,c-1]),
  studyMana:grid(10,10).map(([m,c])=>[m-1,c-1]),
  flashFrame:[...grid(17).map(([a])=>[a*100,800,4]),[-1,800,4],[100,0,0]],
  emberHit:grid(12,6).map(([b,c])=>[b-1,c-1]),
  reserveMana:grid(10,6).map(([m,r])=>[m-1,r-1]),
  wardBlow: grid(8, 6).map(([b,c]) => [b-1,c-1]),
  patientTick: grid(10).map(([n])=>[n-1]),
  thornBack:grid(10,6).map(([b,c])=>[b-2,c-1]),
  keenDrain:grid(9,4).map(([d,k])=>[d-1,k-1]),
  stoneFall:[...grid(40).map(([w])=>[w-2]),[1000],[2147483647]],
  chanceFactor:[...grid(12).map(([n])=>[n-2]),[0.5],[1.25],[1000000]],
  chanceCount:[0,0.649999999,0.65,0.899999999,0.9,0.979999999,0.98,0.999999999].map(n=>[n]),
  drought:[...grid(20,20),[-2147483648,2147483647],[2147483647,-2147483648]],
  revealAlive:[...grid(12,5).map(([c,s])=>[c/4,s/4]),[3.9,3],[3.899999999,3],[1000000000.9,1000000000]],
  dingSteps:[...grid(12).map(([n])=>[n-2]),[0.5],[1.25],[1000000]],
};
export async function instantiateJob(bytes, grain=false) {
  let instance;
  const imports={env:{abort:()=>{throw Error('AssemblyScript abort');}},wasi_snapshot_preview1:{fd_write:(_fd,iovs,n,out)=>{
    const v=new DataView(instance.exports.memory.buffer);let total=0;
    for(let i=0;i<n;i++)total+=v.getUint32(iovs+i*8+4,true);
    v.setUint32(out,total,true);return 0;
  }}};
  ({instance}=await WebAssembly.instantiate(bytes,imports));
  if(!grain)return instance.exports;
  // Grain: start the runtime once, then tag every number in and untag every number out.
  instance.exports._start();
  const tagged={};
  for(const [name,fn] of Object.entries(instance.exports)) if(typeof fn==='function'&&name!=='_start') tagged[name]=(...args)=>fn(...args.map(n=>(n<<1)|1))>>1;
  return tagged;
}
// [language, file, [JOBS key, export name]...]. Each pair is probed against its twin.
export const JOB_MODULES = [
  ['Rust','rust',[['admit','admit'],['patience','patience'],['carvePay','carve_pay'],['bindGain','bind_gain'],['wardBlow','ward_blow'],['patientTick','patient_tick'],['emberHit','ember_hit'],['reserveMana','reserve_mana'],['lastStand','last_stand'],['studyMana','study_mana'],['flashFrame','flash_frame'],['chanceFactor','chance_factor'],['chanceCount','chance_count'],['drought','drought'],['revealAlive','reveal_alive'],['dingSteps','ding_steps'],['thornBack','thorn_back'],['keenDrain','keen_drain']]],
  ['C++','cpp',[['contains','contains'],['held','held'],['crowded','crowded']]],
  ['Go','go',[['topic','topic'],['epitaph','epitaph']]],
  ['D','d',[['need','need'],['ladder','ladder']]],
  ['Odin','odin',[['countdown','countdown'],['remnantLeft','remnant_left'],['salvage','salvage'],['stoneFall','stone_fall']]],
  ['AssemblyScript','assembly',[['delay','delay'],['share','share']]],
  ['Grain','grain',[['reward','reward'],['rank','rank'],['tier','tier']]],
  ['WAT ladder','wat',[['level','level_of']]],
  ['Zig carve','zig',[['stem','stem']]],
];
export const JOB_COUNT = JOB_MODULES.reduce((n, [, , pairs]) => n + pairs.length, 0);
export function agrees(fn, key) {
  return typeof fn === 'function' && SUITES[key].every(args => fn(...args) === JOBS[key](...args));
}
export async function loadLanguageJobs() {
  await Promise.all(JOB_MODULES.map(async([lang,file,pairs])=>{
    try {
      const r=await fetch(new URL('./polyitch/enrichment/'+file+'.wasm',import.meta.url));
      if(!r.ok)throw Error('absent');
      const exports=await instantiateJob(await r.arrayBuffer(),file==='grain');
      let adopted=0;
      for(const [key,name] of pairs){
        if(!agrees(exports[name],key))continue;
        JOBS[key]=exports[name];adopted++;
      }
      LANGUAGE_STATUS[lang]=adopted===pairs.length?'ok':adopted?'partial '+adopted+'/'+pairs.length:'parity';
    }catch(e){LANGUAGE_STATUS[lang]=String(e.message);}
  }));
  try {
    const [r,source]=await Promise.all([fetch(new URL('./polyitch/enrichment/malbolge.wasm',import.meta.url)),fetch(new URL('./polyitch/enrichment/inscription.mb',import.meta.url))]);
    if(!r.ok||!source.ok)throw Error('absent');
    const x=await instantiateJob(await r.arrayBuffer());const program=new TextEncoder().encode(await source.text());
    new Uint8Array(x.memory.buffer,x.mb_src_ptr(),program.length).set(program);
    if(x.mb_load(program.length)<0)throw Error('load');
    x.mb_run(200000);
    const text=new TextDecoder().decode(new Uint8Array(x.memory.buffer,x.mb_out_ptr(),x.mb_out_len()));
    if(text!==INSCRIPTION.text||!x.mb_halted())throw Error('inscription parity');
    INSCRIPTION.text=text;LANGUAGE_STATUS.Malbolge='ok';
  }catch(e){LANGUAGE_STATUS.Malbolge=String(e.message);}
  return LANGUAGE_STATUS;
}
export function selfCheckLanguageJobs() {
  const failed=[];
  if(JOBS.chanceFactor(1)!==3||JOBS.chanceFactor(4)!==6||JOBS.chanceCount(0.65)!==2||JOBS.drought(2147483647,-2147483648)!==4294967295||JOBS.revealAlive(3.9,3)||JOBS.dingSteps(3)!==6)failed.push('multichance native jobs');
  if(!JOBS.admit(4,0,0)||JOBS.admit(3,1,0)||!JOBS.admit(3,2,0))failed.push('admission');
  if(JOBS.topic(37,36)!==0||JOBS.countdown(7)!==1||JOBS.need(3)!==3||JOBS.reward(2)!==500||JOBS.delay(2)!==360)failed.push('topic/mission/presentation jobs');
  if(JOBS.patience(3,1,0,1,2)||!JOBS.patience(3,2,0,1,2)||!JOBS.patience(4,0,0,0,2)||JOBS.patience(4,0,0,1,2))failed.push('growth patience');
  if(!JOBS.held(3,0,0)||JOBS.held(3,1,0)||JOBS.held(3,0,1)||JOBS.held(4,0,0))failed.push('held words');
  if(!JOBS.crowded(113,225,500)||JOBS.crowded(112,225,500))failed.push('crowd line');
  if(JOBS.ladder(3,0)!==1||JOBS.ladder(4,0)!==2||JOBS.ladder(6,0)!==2||JOBS.ladder(6,1)!==1||JOBS.ladder(7,2)!==1)failed.push('length ladder');
  if(JOBS.remnantLeft(1)!==3||JOBS.salvage(1,4)!==1||JOBS.salvage(0,4)!==0||JOBS.rank(2)!==1||JOBS.rank(1)!==0)failed.push('remnants and ranks');
  if(JOBS.level(56,28)!==3||JOBS.stem(6,4)!==4||JOBS.stem(5,4)!==3||JOBS.share(3,4)!==75)failed.push('level, stem, share');
  return failed;
}
