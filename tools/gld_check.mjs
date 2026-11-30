import '../live/polyasset/gld.js';
export function selfCheck(){
  const failed=[];
  const make=(grain=2,nseq=4)=>{
    const b=new Uint8Array(21+grain*2+nseq*4),v=new DataView(b.buffer);
    b.set([71,76,68,49,1]);v.setUint32(5,22050);v.setUint16(9,1);v.setUint16(11,grain);v.setUint32(13,1);v.setUint32(17,nseq);
    v.setInt16(21,123,true);v.setInt16(23,-456,true);return b;
  };
  const good=make();
  if([...globalThis.decodeGLD(good).pcm].join()!==[123,-456,123,-456,123,-456,123,-456].join())failed.push('GLD repeated PCM changed');
  const padded=new Uint8Array(good.length+7);padded.set(good,3);
  if([...globalThis.decodeGLD(padded.subarray(3,3+good.length)).pcm].join()!==[...globalThis.decodeGLD(good).pcm].join())failed.push('GLD view offset');
  const bad=[good.slice(0,20),good.slice(0,-1),new Uint8Array([...good,0]),make(65535,512)];
  for(const [offset,value]of [[4,2],[9,0],[11,0],[13,0]]){const b=good.slice(),v=new DataView(b.buffer);if(offset===4)b[offset]=value;else if(offset===13)v.setUint32(offset,value);else v.setUint16(offset,value);bad.push(b);}
  const idx=good.slice();new DataView(idx.buffer).setUint32(25,1);bad.push(idx);
  for(let i=0;i<bad.length;i++){let refused=false;try{globalThis.decodeGLD(bad[i]);}catch{refused=true;}if(!refused)failed.push('corrupt GLD accepted '+i);}
  return failed;
}
if(process.argv[1]?.endsWith('gld_check.mjs')){const failed=selfCheck();console.log('GLD-CHECK',JSON.stringify({failed}));process.exitCode=failed.length?1:0;}
