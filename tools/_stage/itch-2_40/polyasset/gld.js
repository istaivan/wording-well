/* GLD decoder — Grain Ledger. Twin of polyasset/formats/gld.py */
(function(root){
  function decodeGLD(buf){
    const b=buf instanceof Uint8Array?buf:new Uint8Array(buf);
    if(b.length<21||b[0]!==71||b[1]!==76||b[2]!==68||b[3]!==49||b[4]!==1)throw Error('invalid GLD1 header');
    const v=new DataView(b.buffer,b.byteOffset,b.byteLength);
    const rate=v.getUint32(5),ch=v.getUint16(9),grain=v.getUint16(11),nunique=v.getUint32(13),nseq=v.getUint32(17);
    const gbytes=grain*ch*2,samples=nseq*grain*ch,expected=21+nunique*gbytes+nseq*4;
    if(!rate||!ch||!grain||nunique>nseq||(nseq&&!nunique)||!Number.isSafeInteger(expected)||expected!==b.length||samples>16777216)throw Error('invalid GLD dimensions or length');
    const pcm=new Int16Array(samples),seqAt=21+nunique*gbytes;
    for(let s=0;s<nseq;s++){
      const idx=v.getUint32(seqAt+s*4);if(idx>=nunique)throw Error('invalid GLD grain index');
      for(let k=0;k<grain*ch;k++)pcm[s*grain*ch+k]=v.getInt16(21+idx*gbytes+k*2,true);
    }
    return {rate,channels:ch,pcm,unique:nunique,grain};
  }
  root.decodeGLD=decodeGLD;
})(typeof window!=='undefined'?window:globalThis);
