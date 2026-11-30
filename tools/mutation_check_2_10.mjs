// Scratch-only guard audit. Canonical files are never mutated.
import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url))),stage=fs.mkdtempSync(path.join(root,'tools/_stage/chance-mutations-'));
fs.cpSync(path.join(root,'live'),path.join(stage,'live'),{recursive:true});fs.mkdirSync(path.join(stage,'tools'));fs.copyFileSync(path.join(root,'tools/fair_fill_check.mjs'),path.join(stage,'tools/fair_fill_check.mjs'));fs.writeFileSync(path.join(stage,'package.json'),'{}');
const probe="const {selfCheck:a}=await import('./live/fair-fill.js');const {selfCheck:b}=await import('./live/multichance.js');const {selfCheck:c}=await import('./tools/fair_fill_check.mjs');const failed=[...a(),...b(),...c()];console.log(JSON.stringify(failed));process.exitCode=failed.length?1:0;";
const run=()=>spawnSync(process.execPath,['--input-type=module','-e',probe],{cwd:stage,windowsHide:true,encoding:'utf8',timeout:18000});
const baseline=run();if(baseline.status!==0)throw Error(baseline.stdout+baseline.stderr);
const mutations=[
 ['fourth reading','live/multichance.js','.slice(0,4)','.slice(0,3)'],
 ['bonus','live/multichance.js','return used>0?','return false?'],
 ['rotation','live/pieces.js','({ ...c, x: c.x - minX','({ ...c, alternates:undefined, x: c.x - minX'],
 ['drought release','live/fair-fill.js','RELEASE_AFTER=12','RELEASE_AFTER=120'],
 ['vowel repair','live/fair-fill.js','if(vowels<1&&!VOWELS.includes(c.letter))','if(false&&vowels<1&&!VOWELS.includes(c.letter))'],
 ['reveal expiry','live/multichance.js','age<0||clock>=event.at+0.9','age<0||false&&clock>=event.at+0.9'],
 ['ding pitch','live/multichance.js','Math.min(1.65,Math.pow(2,Math.min(used,6)*2/12))','1'],
 ['complete prefix search','live/multichance.js','for(const ch of options[i])','for(const ch of options[i].slice(0,3))']
],rows=[];
for(const [name,rel,from,to]of mutations){const p=path.join(stage,rel),source=fs.readFileSync(p,'utf8');if(!source.includes(from))throw Error('mutation anchor '+name);fs.writeFileSync(p,source.replace(from,to));let r;try{r=run();}finally{fs.writeFileSync(p,source);}if(r.status!==1)throw Error('guard did not reject '+name+' '+r.stdout+r.stderr);rows.push({name,rejected:true,evidence:r.stdout.trim()||r.stderr.trim()});}
fs.writeFileSync(path.join(root,'docs/MUTATION_2_10.json'),JSON.stringify({baselinePassed:true,rows},null,2)+'\n');console.log('MUTATIONS-OK',rows.length);
