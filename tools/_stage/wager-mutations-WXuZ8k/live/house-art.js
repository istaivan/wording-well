// Optional codecs are imported dynamically: deleting polyasset still plays.
export const artReceipt = {};
let decoder;
let spriteBank;
async function doi() {
  if (!decoder) decoder = import('./polyasset/doi.js').then(() => globalThis.decodeDOI);
  return decoder;
}
export async function loadHouseArt(name, twin, width, height, format = 'doi') {
  for(const choice of Array.isArray(format)?format:[format])try {
    let out;
    if(choice==='sld'){
      if(!spriteBank)spriteBank=(async()=>{await import('./polyasset/sld.js');const r=await fetch(new URL('./polyasset/stills/stair-ledger.sld',import.meta.url));if(!r.ok)throw Error('missing sprite ledger');return globalThis.decodeSLD(await r.arrayBuffer());})();
      const bank=await spriteBank;
      out=globalThis.blitSLD(bank,name);
    }else{
    const decode = choice === 'tld' ? await import('./polyasset/tld.js').then(() => globalThis.decodeTLD)
      : choice === 'qoi' ? await import('./polyasset/qoi.js').then(() => globalThis.decodeQOI) : await doi();
    const res = await fetch(new URL('./polyasset/stills/' + name + '.' + choice, import.meta.url));
    if (!res.ok) throw new Error('missing house image');
    out = decode(await res.arrayBuffer());
    }
    if (out.width !== width || out.height !== height || out.rgba.length !== width * height * 4) throw new Error('image dimensions');
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    canvas.getContext('2d').putImageData(new ImageData(out.rgba, width, height), 0, 0);
    artReceipt[name] = choice.toUpperCase(); return canvas;
  } catch (_) { /* try the next optional codec */ }
  {
    return new Promise(resolve => {
      const image = new Image();
      image.onload = () => {
        if (image.naturalWidth === width && image.naturalHeight === height) { artReceipt[name] = 'PNG'; resolve(image); }
        else { artReceipt[name] = 'canvas'; resolve(null); }
      };
      image.onerror = () => { artReceipt[name] = 'canvas'; resolve(null); };
      image.src = new URL(twin, import.meta.url).href;
    });
  }
}
