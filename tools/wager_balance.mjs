// Paired before/after seeds, not a human study. No imported proprietary word lists.
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';
import {loadDict,sampleRun,summarize} from './balance_sampler.mjs';
const stage=path.resolve('tools/_stage/wager-baseline-2_20');fs.mkdirSync(path.join(stage,'tools'),{recursive:true});fs.cpSync('tools/_stage/itch-2_20',path.join(stage,'live'),{recursive:true});fs.copyFileSync('tools/balance_sampler.mjs',path.join(stage,'tools/balance_sampler.mjs'));
const previous=await import(pathToFileURL(path.join(stage,'tools/balance_sampler.mjs')).href),arms={};
for(const [name,run,dict,mode]of [['before',previous.sampleRun,previous.loadDict(),null],['bounded',sampleRun,loadDict(),'grow'],['stake',sampleRun,loadDict(),'stake']]){
 const runs=[];for(const seed of [1009,8928,16847,24766]){fs.writeFileSync('tools/_perf/SWEEP_STATUS.txt',name+' '+seed+'\n');runs.push(run(dict,seed,{drops:160,...(mode?{wagerMode:mode}:{})}));}
 const max=runs.map(r=>r.maxDry);arms[name]={summary:{...summarize(runs),meanMaxDry:max.reduce((a,b)=>a+b,0)/max.length,worstDry:Math.max(...max)},runs};fs.writeFileSync('docs/WAGER_BALANCE.json',JSON.stringify({complete:false,arms},null,2)+'\n');
}
const failed=[];if(arms.bounded.summary.words<=arms.before.summary.words)failed.push('no extra word feedback');if(arms.bounded.summary.meanMaxDry>=arms.before.summary.meanMaxDry)failed.push('drought did not improve');if((arms.bounded.summary.share[5]||0)+(arms.bounded.summary.share[6]||0)<0.1)failed.push('longer opportunities lost');
fs.writeFileSync('docs/WAGER_BALANCE.json',JSON.stringify({complete:true,failed,method:'4 matched seeds, 160-drop cap; production speller and commits, fixed fixture opening, no real-time hazard clock; automatic stake arm evaluates the wager option separately',arms},null,2)+'\n');console.log('WAGER-BALANCE-'+(failed.length?'FAIL':'OK'),JSON.stringify(Object.fromEntries(Object.entries(arms).map(([k,v])=>[k,v.summary]))));process.exitCode=failed.length?1:0;
