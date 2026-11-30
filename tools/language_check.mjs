import fs from 'node:fs';
import {JOBS,JOB_MODULES,SUITES,instantiateJob,selfCheckLanguageJobs} from '../live/language-jobs.js';
import {THEMES,bindRound,noteTheme} from '../live/rounds.js';
import {playableWord} from '../live/word-policy.js';
// Every export of every language job answers its probe set exactly like the JS twin.
export async function checkLanguages() {
 const failed=selfCheckLanguageJobs(), rows=[];
 for(const [language,file,pairs] of JOB_MODULES) {
  try {
   const bytes=fs.readFileSync(new URL('../live/polyitch/enrichment/'+file+'.wasm',import.meta.url));
   const x=await instantiateJob(bytes,file==='grain');let cases=0;
   for(const [key,name] of pairs) {
    if(typeof x[name]!=='function')throw Error('missing export '+name);
    for(const args of SUITES[key]) {
     const actual=x[name](...args);
     if(actual!==JOBS[key](...args))throw Error('parity '+name+'('+args+') => '+actual+' want '+JOBS[key](...args));
     cases++;
    }
   }
   rows.push({language,bytes:bytes.length,exports:pairs.map(([,n])=>n),cases});
  }catch(e){failed.push(language+': '+e.message);}
 }
 const corpus=new Set(fs.readFileSync(new URL('../live/assets/lexicon/words.js',import.meta.url),'utf8').toUpperCase().split(/\r?\n/));
 try {
  const x=await instantiateJob(fs.readFileSync(new URL('../live/polyitch/enrichment/malbolge.wasm',import.meta.url)));
  const program=fs.readFileSync(new URL('../live/polyitch/enrichment/inscription.mb',import.meta.url));
  new Uint8Array(x.memory.buffer,x.mb_src_ptr(),program.length).set(program);
  if(x.mb_load(program.length)!==0)throw Error('strict load rejected');
  x.mb_run(200000);const output=new TextDecoder().decode(new Uint8Array(x.memory.buffer,x.mb_out_ptr(),x.mb_out_len()));
  if(output!=='WORDS GROW'||!x.mb_halted())throw Error('execution');
  rows.push({language:'Malbolge',instructions:x.mb_steps(),output});
 }catch(e){failed.push('Malbolge: '+e.message);}
 try {
  // Cipher stones: every program in the shipped VM prints what the twin table says, in that many steps.
  const {CIPHER_OUT,CIPHER_STEPS}=await import('../live/cipher-table.js');
  const x=await instantiateJob(fs.readFileSync(new URL('../live/polyitch/enrichment/malbolge.wasm',import.meta.url)));
  const programs=JSON.parse(fs.readFileSync(new URL('../live/polyitch/enrichment/cipher.json',import.meta.url),'utf8')).programs;
  let steps=0;
  programs.forEach((src,p)=>{const b=Buffer.from(src,'ascii');new Uint8Array(x.memory.buffer,x.mb_src_ptr(),b.length).set(b);
   if(x.mb_load(b.length)!==0)throw Error('cipher '+p+' rejected');x.mb_run(200000);
   const out=new TextDecoder().decode(new Uint8Array(x.memory.buffer,x.mb_out_ptr(),x.mb_out_len()));
   if(out!==CIPHER_OUT[p]||!x.mb_halted()||x.mb_steps()!==CIPHER_STEPS[p])throw Error('cipher '+p+' printed '+out);steps+=x.mb_steps();});
  rows.push({language:'Malbolge cipher',programs:programs.length,letters:CIPHER_OUT,steps});
 }catch(e){failed.push('Malbolge cipher: '+e.message);}
 const dict={has:w=>corpus.has(w)&&playableWord(w)};
 for(let i=0;i<THEMES.length;i++) {
  const g={level:i*5+1,dict};bindRound(g,false);
  if(g.theme.id!==THEMES[i].id || g.theme.words.length<8)failed.push('topic '+THEMES[i].id);
 }
 if(THEMES.length!==36)failed.push('topic count');
 const hints=JSON.parse(fs.readFileSync(new URL('../live/topic-hints.json',import.meta.url),'utf8'));
 if(Object.keys(hints).length!==36||THEMES.some(t=>hints[t.id]?.length!==5||hints[t.id].some(w=>!dict.has(w))))failed.push('C# topic hints');
 for(const [id,result] of [['parcel',{words:[],parcels:{ichor:2,relics:1}}],['rare',{words:[{word:'QUARTZ'},{word:'JAZZ'}]}],['variety',{words:[{word:'CAT'},{word:'CART'},{word:'CATS'}]}]]) {
  const g={level:1,dict,score:0,tomb:{bank:{ichor:0,shards:0,relics:0}},mission:{id,have:0,need:id==='rare'?2:3,seen:[]},theme:{words:[]},round:1};
  noteTheme(g,result);const score=g.score,bank=JSON.stringify(g.tomb.bank);noteTheme(g,result);
  if(score!==250||g.score!==score||JSON.stringify(g.tomb.bank)!==bank)failed.push('mission one-time reward '+id);
 }
 return {failed,rows,topics:THEMES.length};
}
if(process.argv[1]?.endsWith('language_check.mjs')){const r=await checkLanguages();console.log(JSON.stringify(r));process.exitCode=r.failed.length?1:0;}
