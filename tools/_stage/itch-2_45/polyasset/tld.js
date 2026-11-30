/* TLD decoder — Tile Ledger. Twin of polyasset/formats/tld.py. */
(function(root){
  function decodeTLD(buf){
    const b=ArrayBuffer.isView(buf)?new Uint8Array(buf.buffer,buf.byteOffset,buf.byteLength):new Uint8Array(buf);
    if(b.length<16||b[0]!==84||b[1]!==76||b[2]!==68||b[3]!==49)throw Error('not TLD1');
    const v=new DataView(b.buffer,b.byteOffset,b.byteLength),tileW=b[5],tileH=b[6],tw=v.getUint16(8),th=v.getUint16(10),unique=v.getUint32(12);
    if(b[4]!==1||b[7]!==4||!tileW||!tileH||!tw||!th||!unique||unique>65536)throw Error('invalid TLD header');
    const width=tw*tileW,height=th*tileH,tbytes=tileW*tileH*4,mapStart=16+unique*tbytes;
    if(width*height*4>16777216||b.length!==mapStart+tw*th*2)throw Error('invalid TLD length or output limit');
    for(let i=0;i<tw*th;i++)if(v.getUint16(mapStart+i*2)>=unique)throw Error('invalid TLD tile index');
    const rgba=new Uint8ClampedArray(width*height*4);
    for(let ty=0;ty<th;ty++)for(let tx=0;tx<tw;tx++){
      const at=16+v.getUint16(mapStart+(ty*tw+tx)*2)*tbytes;
      for(let row=0;row<tileH;row++){const src=at+row*tileW*4,dst=((ty*tileH+row)*width+tx*tileW)*4;rgba.set(b.subarray(src,src+tileW*4),dst);}
    }
    return {width,height,rgba,unique,tile:tileW};
  }
  root.decodeTLD=decodeTLD;
})(typeof window!=='undefined'?window:globalThis);
