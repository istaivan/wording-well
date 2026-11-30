import fs from 'node:fs';
import {JOBS,JOB_MODULES,instantiateJob} from '../live/language-jobs.js';
import {sampleRun,loadDict} from './balance_sampler.mjs';
import {selfCheck as checkEffects} from './fair_fill_check.mjs';
import {revealFrame} from '../live/multichance.js';
const pairs=JOB_MODULES.find(([name])=>name==='Rust')[2],x=await instantiateJob(fs.readFileSync('live/polyitch/enrichment/rust.wasm')),old={...JOBS},dict=loadDict();
const seeds=[1009,8928,16847,24766],before=seeds.map(seed=>sampleRun(dict,seed,{drops:120})),calls={};let after,failed=[];
try{
 for(const [key,name]of pairs)JOBS[key]=(...args)=>{calls[key]=(calls[key]||0)+1;return x[name](...args);};
 after=seeds.map(seed=>sampleRun(dict,seed,{drops:120}));failed=checkEffects();
 revealFrame({at:0,letter:'A'},0.2);
 for(const key of ['chanceFactor','chanceCount','drought','revealAlive','dingSteps'])if(!calls[key])failed.push('unasked native job '+key);
 if(JSON.stringify(before)!==JSON.stringify(after))failed.push('native graft changed production results');
}finally{Object.assign(JOBS,old);}
const out={failed,seeds,drops:120,identical:JSON.stringify(before)===JSON.stringify(after),calls,before,after};fs.writeFileSync('docs/NATIVE_RUNTIME_2_20.json',JSON.stringify(out,null,2)+'\n');console.log('NATIVE-RUNTIME-'+(failed.length?'FAIL':'OK'),JSON.stringify({failed,calls}));process.exitCode=failed.length?1:0;
