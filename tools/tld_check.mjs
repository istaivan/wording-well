import '../live/polyasset/tld.js';
export function selfCheck(){
 const failed=[],bytes=new Uint8Array(34),v=new DataView(bytes.buffer);bytes.set([84,76,68,49,1,2,2,4]);v.setUint16(8,1);v.setUint16(10,1);v.setUint32(12,1);for(let i=16;i<32;i++)bytes[i]=i%4===3?255:10;
 const good=decodeTLD(bytes);if(good.width!==2||good.rgba.length!==16)failed.push('TLD round trip');
 const offset=new Uint8Array(40);offset.set(bytes,3);if(decodeTLD(new DataView(offset.buffer,3,34)).rgba[0]!==10)failed.push('TLD typed view offset');
 const bad=[bytes.slice(0,15),bytes.slice(0,-1),new Uint8Array([...bytes,0])];
 for(const [at,value]of [[4,2],[5,0],[7,3],[33,1],[12,128]]){const b=bytes.slice();b[at]=value;bad.push(b);}
 for(const b of bad){let refused=false;try{decodeTLD(b);}catch{refused=true;}if(!refused)failed.push('bad TLD accepted');}return failed;
}
