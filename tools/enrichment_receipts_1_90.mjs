import fs from 'node:fs';
import crypto from 'node:crypto';
import {JOBS,JOB_MODULES,SUITES,instantiateJob} from '../live/language-jobs.js';
const candidate='tools/_stage/polyitch-1_90/live/polyitch/pkg-rust/admission.wasm';
const bytes=fs.readFileSync(candidate),x=await instantiateJob(bytes),pairs=JOB_MODULES.find(([name])=>name==='Rust')[2];
let cases=0;
for(const [key,name]of pairs)for(const args of SUITES[key]){if(x[name](...args)!==JOBS[key](...args))throw Error('native parity '+name);cases++;}
fs.writeFileSync('live/polyitch/enrichment/rust.wasm',bytes);
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const gld=fs.readFileSync('live/polyasset/gld.js'),shared=fs.readFileSync('D:/DPS Polyasset UE5 Tool/polyasset/js/gld.js');
if(!gld.equals(shared))throw Error('GLD decoder copies differ');
fs.writeFileSync('docs/NATIVE_RECEIPT_1_90.json',JSON.stringify({language:'Rust',compiler:'polyitch 0.1.23 freestanding rustc + wasm-opt',candidate,bytes:bytes.length,sha256:hash(bytes),exports:pairs.map(p=>p[1]),cases,gldDecoderSha256:hash(gld)},null,2)+'\n');
console.log('NATIVE-ADOPTED',bytes.length,cases);
