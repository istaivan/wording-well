// Reachable, longer completion ranking (2.40) against the 2.28 ranking: matched seeds, production speller.
import fs from 'node:fs';
import {loadDict,sampleRun,summarize} from './balance_sampler.mjs';
const dict=loadDict(),arms={},seeds=Array.from({length:8},(_,i)=>1009+i*7919);
const stats=runs=>{const maxes=runs.map(r=>r.maxDry);return {...summarize(runs),meanMaxDry:+(maxes.reduce((a,b)=>a+b,0)/runs.length).toFixed(2),worstDry:Math.max(...maxes),fivePlus:runs.reduce((n,r)=>n+Object.entries(r.lengths).filter(([k])=>+k>=5).reduce((m,[,v])=>m+v,0),0)};};
for(const [name,reachRank]of [['rank-2_28',false],['reach-2_40',true]]){
 const runs=[];for(const seed of seeds){fs.writeFileSync('tools/_perf/SWEEP_STATUS.txt','reach '+name+' '+seed+'\n');runs.push(sampleRun(dict,seed,{drops:200,reachRank}));}
 arms[name]={summary:stats(runs),runs:runs.map(r=>({seed:r.seed,drops:r.drops,words:r.words,lengths:r.lengths,maxDry:r.maxDry,over:r.over}))};
}
const a=arms['rank-2_28'].summary,b=arms['reach-2_40'].summary,failed=[];
if(b.meanMaxDry>a.meanMaxDry+1)failed.push('droughts lengthened');
if(b.fourPlusShare+0.01<a.fourPlusShare)failed.push('four-plus share fell');
fs.writeFileSync('docs/REACH_RANK_2_40.json',JSON.stringify({method:'8 matched seeds, 200-drop cap, production speller, same mechanics; only the completion ranking differs',failed,arms},null,1)+'\n');
console.log('REACH-'+(failed.length?'FAIL':'OK'),JSON.stringify({before:{words:a.words,mean:a.meanLength,four:a.fourPlusShare,five:a.fivePlus,maxDry:a.meanMaxDry,worst:a.worstDry},after:{words:b.words,mean:b.meanLength,four:b.fourPlusShare,five:b.fivePlus,maxDry:b.meanMaxDry,worst:b.worstDry}}));
process.exitCode=failed.length?1:0;
