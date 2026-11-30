// How often Ask stops the well: production speller, matched seeds, prompts answered as the clock would.
// Compares the 2.28 rule (every growable 2-4 letter word asks) with 2.40 (twos take the quiet one-drop hold).
import fs from 'node:fs';
import {loadDict,sampleRun,summarize} from './balance_sampler.mjs';
const dict=loadDict(),seeds=[1009,8928,16847,24766],arms={};
for(const [name,min]of [['ask-all-2_28',2],['ask-three-plus-2_40',3]]){
 const runs=[];for(const seed of seeds){runs.push(sampleRun(dict,seed,{drops:160,wagerMode:'ask',askMin:min}));}
 const batches=runs.reduce((n,r)=>n+r.prompts.batches,0),drops=runs.reduce((n,r)=>n+r.drops,0),byLength={};
 for(const r of runs)for(const [k,v]of Object.entries(r.prompts.byLength))byLength[k]=(byLength[k]||0)+v;
 arms[name]={freezesPer100Drops:+(batches*100/drops).toFixed(1),batches,drops,byLength,summary:summarize(runs)};
}
const failed=[];if(!(arms['ask-three-plus-2_40'].freezesPer100Drops<arms['ask-all-2_28'].freezesPer100Drops))failed.push('no fewer freezes');
if(arms['ask-three-plus-2_40'].byLength[2])failed.push('a two still asked');
fs.writeFileSync('docs/ASK_RATE_2_40.json',JSON.stringify({method:'4 matched seeds, 160-drop cap, production speller; each Ask batch answered Collect as the four-second clock does',failed,arms},null,1)+'\n');
console.log('ASK-RATE-'+(failed.length?'FAIL':'OK'),JSON.stringify(Object.fromEntries(Object.entries(arms).map(([k,v])=>[k,{freezes:v.freezesPer100Drops,byLength:v.byLength,words:v.summary.words,mean:v.summary.meanLength}]))));
process.exitCode=failed.length?1:0;
