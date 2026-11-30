import fs from 'node:fs';
import crypto from 'node:crypto';
import { meter, pulse, selfCheckDetail } from '../live/detail.js';
import '../live/polyasset/doi.js';
import '../live/polyasset/tld.js';
import '../live/polyasset/doa.js';
import '../live/polyasset/qoi.js';
import '../live/polyasset/gld.js';
import '../live/polyasset/sld.js';
const root = new URL('../', import.meta.url);
export async function checkDetails() {
  const failed = selfCheckDetail();
  const {instance} = await WebAssembly.instantiate(fs.readFileSync(new URL('live/polyitch/pkg-clang/detail_kernel.wasm', root)));
  let cases = 0;
  for (let hp = -1; hp <= 24; hp++) for (let max = 0; max <= 24; max++) for (const w of [0,12,256,300]) {
    if (instance.exports.ww_meter(hp,max,w)!==meter(hp,max,w)) failed.push('C meter'); cases++;
  }
  for (let tick=-10;tick<=300;tick++) for(const p of [0,2,24,60,99]) {
    if(instance.exports.ww_pulse(tick,p)!==pulse(tick,p)) failed.push('C pulse'); cases++;
  }
  const rows=JSON.parse(fs.readFileSync(new URL('docs/ASSET_RECEIPT.json',root),'utf8'));
  // The newest brag receipt owns the current house files (2.40 rebaked the SLD bank).
  const bragFile=fs.readdirSync(new URL('docs/',root)).filter(f=>/^ASSET_BRAG_\d+_\d+\.json$/.test(f)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).pop();
  const brag=JSON.parse(fs.readFileSync(new URL('docs/'+bragFile,root),'utf8'));rows.push(...brag.rows);
  for(const row of rows) {
    const file='live/polyasset/'+(row.channels!=null?'sound/':'stills/')+(row.file||row.name+'.'+row.format);
    const decoded=await globalThis['decode'+row.format.toUpperCase()](fs.readFileSync(new URL(file,root)));
    const data=row.format==='sld'?globalThis.blitSLD(decoded,row.name):decoded;
    const raw=data.rgba || new Uint8Array(data.pcm.buffer,data.pcm.byteOffset,data.pcm.byteLength);
    const hash=crypto.createHash('sha256').update(raw).digest('hex');
    if(hash!==row.decoded_sha256) failed.push(row.name+' decoder differs from Python oracle');
  }
  return {failed,cases,assets:rows.length};
}
if (process.argv[1] && new URL('file:///' + process.argv[1].replaceAll('\\','/')).href === import.meta.url) {
  const result=await checkDetails(); console.log('DETAIL-'+(result.failed.length?'FAIL':'OK'),JSON.stringify(result)); process.exitCode=result.failed.length?1:0;
}
