import fs from 'node:fs';import crypto from 'node:crypto';
import {JOBS,JOB_MODULES,SUITES,instantiateJob} from '../live/language-jobs.js';
const candidate='tools/_stage/polyitch-2_20/live/polyitch/pkg-rust/admission.wasm',bytes=fs.readFileSync(candidate),x=await instantiateJob(bytes),pairs=JOB_MODULES.find(([name])=>name==='Rust')[2];let cases=0;
for(const [key,name]of pairs)for(const args of SUITES[key]){if(x[name](...args)!==JOBS[key](...args))throw Error('native parity '+name+' '+args);cases++;}
fs.writeFileSync('live/polyitch/enrichment/rust.wasm',bytes);
fs.writeFileSync('docs/NATIVE_RECEIPT_2_20.json',JSON.stringify({language:'Rust',compiler:'Polyitch freestanding rustc + wasm-opt',candidate,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),exports:pairs.map(p=>p[1]),cases},null,2)+'\n');
console.log('NATIVE-ADOPTED',bytes.length,cases);
