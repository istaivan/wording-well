import '../live/polyasset/qoi.js';
export function selfCheck(){
 const failed=[],header=[113,111,105,102,0,0,0,1,0,0,0,1,4,0],end=[0,0,0,0,0,0,0,1];
 const valid=new Uint8Array([...header,255,1,2,3,4,...end]);
 if([...globalThis.decodeQOI(valid).rgba].join(',')!=='1,2,3,4')failed.push('valid QOI pixel');
 const h=header.slice();h[7]=3;const indexed=new Uint8Array([...h,255,1,2,3,4,255,5,6,7,8,14,...end]);
 if([...globalThis.decodeQOI(indexed).rgba].join(',')!=='1,2,3,4,5,6,7,8,1,2,3,4')failed.push('QOI index round trip');
 const bad=[valid.slice(0,12),new Uint8Array([...header,255,1,2,3,...end]),new Uint8Array([...header,193,...end]),new Uint8Array([...header,...end]),new Uint8Array([...header,255,1,2,3,4,0,...end])];
 const marker=valid.slice();marker[marker.length-1]=0;bad.push(marker);
 for(let i=0;i<bad.length;i++){let refused=false;try{globalThis.decodeQOI(bad[i]);}catch{refused=true;}if(!refused)failed.push('corrupt QOI accepted '+i);}
 return failed;
}
if(process.argv[1]?.endsWith('codec_check.mjs')){const failed=selfCheck();console.log('CODEC',JSON.stringify({failed}));process.exitCode=failed.length?1:0;}
