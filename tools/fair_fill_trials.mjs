import fs from 'node:fs';
import {loadDict,sampleRun,summarize} from './balance_sampler.mjs';
import {playableWord as oldPolicy} from './fixtures/word-policy-2_00.js';
const status=new URL('./_perf/SWEEP_STATUS.txt',import.meta.url);
const old=loadDict(oldPolicy),current=loadDict(),arms={};
function stats(runs){const gaps=runs.flatMap(r=>[...r.droughts,r.finalDry]).sort((a,b)=>a-b),maxes=runs.map(r=>r.maxDry),first=runs.filter(r=>r.clearDrops.length).map(r=>r.clearDrops[0]);return {...summarize(runs),firstClearMean:first.length?+(first.reduce((n,v)=>n+v,0)/first.length).toFixed(2):null,noClearRuns:runs.length-first.length,droughtP95:gaps[Math.floor((gaps.length-1)*0.95)]||0,meanMaxDry:+(maxes.reduce((n,v)=>n+v,0)/runs.length).toFixed(2),worstDry:Math.max(...maxes),stretchesAtLeast24:gaps.filter(n=>n>=24).length,completedDrops:runs.reduce((n,r)=>n+r.drops,0)};}
for(const [name,dict,fairFill,multichance]of [['baseline',old,false,false],['composite',current,true,false],['compositeChance',current,true,true]]){
  const runs=[];for(let i=0;i<12;i++){const seed=1009+i*7919;fs.writeFileSync(status,name+' '+i+'/12\n');runs.push(sampleRun(dict,seed,{drops:240,fairFill,multichance,bot:'speller'}));console.log(name,i+1,runs.at(-1).words,runs.at(-1).maxDry);}
  arms[name]={summary:stats(runs),runs};fs.writeFileSync(new URL('../docs/FAIR_FILL_RESULTS.json',import.meta.url),JSON.stringify({complete:false,arms},null,2)+'\n');
}
const failed=[];
if(arms.composite.summary.words<=arms.baseline.summary.words)failed.push('no improvement in actual word clears');
if(arms.composite.summary.meanMaxDry>=arms.baseline.summary.meanMaxDry)failed.push('typical longest drought did not improve');
if(arms.composite.summary.meanLength<3.5||arms.composite.summary.fourPlusShare<0.35)failed.push('long-word opportunity collapsed');
const report={complete:true,failed,method:'12 paired seeds per arm, 240-drop cap, production one-stone speller and real commits/shop; lexical baseline frozen from verified v2.00; same mechanics, fair fill and rare tiles separately switched',arms};
fs.writeFileSync(new URL('../docs/FAIR_FILL_RESULTS.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log('FAIR-TRIALS-'+(failed.length?'FAIL':'OK'),JSON.stringify(Object.fromEntries(Object.entries(arms).map(([k,v])=>[k,v.summary]))));fs.writeFileSync(status,failed.length?'FAIR-TRIALS-FAIL\n':'FAIR-TRIALS-OK\n');process.exitCode=failed.length?1:0;
