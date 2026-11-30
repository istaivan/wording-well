// Optional codecs are imported dynamically: deleting polyasset still plays.
export const artReceipt = {};
let decoder;
async function doi() {
  if (!decoder) decoder = import('./polyasset/doi.js').then(() => globalThis.decodeDOI);
  return decoder;
}
export async function loadHouseArt(name, twin, width, height, format = 'doi') {
  try {
    const decode = format === 'tld' ? await import('./polyasset/tld.js').then(() => globalThis.decodeTLD)
      : format === 'qoi' ? await import('./polyasset/qoi.js').then(() => globalThis.decodeQOI) : await doi();
    const res = await fetch(new URL('./polyasset/stills/' + name + '.' + format, import.meta.url));
    if (!res.ok) throw new Error('missing house image');
    const out = decode(await res.arrayBuffer());
    if (out.width !== width || out.height !== height || out.rgba.length !== width * height * 4) throw new Error('image dimensions');
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    canvas.getContext('2d').putImageData(new ImageData(out.rgba, width, height), 0, 0);
    artReceipt[name] = format.toUpperCase(); return canvas;
  } catch (_) {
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
