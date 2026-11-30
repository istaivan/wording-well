/* DOI decoder — DPS OK Image. Twin of polyasset/formats/doi.py + qoi.py */
(function (root) {
  function u16(b, i) { return (b[i] << 8) | b[i + 1]; }
  function u32(b, i) { return (b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]; }
  function hash(r, g, b, a) { return (r * 3 + g * 5 + b * 7 + a * 11) % 64; }

  function qoiPixels(data, off, len, w, h, channels) {
    const out = new Uint8ClampedArray(w * h * 4);
    const index = new Array(64).fill(0).map(() => [0, 0, 0, 0]);
    let pr = 0, pg = 0, pb = 0, pa = 255, px = 0, i = off;
    const end = off + len;
    const n = w * h;
    while (px < n && i < end) {
      const b0 = data[i++];
      if (b0 === 0xFE) { pr = data[i++]; pg = data[i++]; pb = data[i++]; }
      else if (b0 === 0xFF) { pr = data[i++]; pg = data[i++]; pb = data[i++]; pa = data[i++]; }
      else if ((b0 & 0xC0) === 0x00) { const p = index[b0 & 63]; pr = p[0]; pg = p[1]; pb = p[2]; pa = p[3]; }
      else if ((b0 & 0xC0) === 0x40) {
        pr = (pr + ((b0 >> 4) & 3) - 2) & 255;
        pg = (pg + ((b0 >> 2) & 3) - 2) & 255;
        pb = (pb + (b0 & 3) - 2) & 255;
      } else if ((b0 & 0xC0) === 0x80) {
        const b1 = data[i++];
        const vg = (b0 & 63) - 32;
        pr = (pr + vg - 8 + ((b1 >> 4) & 15)) & 255;
        pg = (pg + vg) & 255;
        pb = (pb + vg - 8 + (b1 & 15)) & 255;
      } else if ((b0 & 0xC0) === 0xC0) {
        const run = (b0 & 63) + 1;
        for (let k = 0; k < run && px < n; k++, px++) {
          const o = px * 4;
          out[o] = pr; out[o + 1] = pg; out[o + 2] = pb; out[o + 3] = pa;
        }
        continue;
      }
      index[hash(pr, pg, pb, pa)] = [pr, pg, pb, pa];
      const o = px * 4;
      out[o] = pr; out[o + 1] = pg; out[o + 2] = pb; out[o + 3] = pa;
      px++;
    }
    return out;
  }

  function decodeDOI(buf) {
    const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    if (b[0] !== 0x44 || b[1] !== 0x4F || b[2] !== 0x49 || b[3] !== 0x31) {
      throw new Error("not DOI1");
    }
    const w = u32(b, 6), h = u32(b, 10), flags = b[15];
    let i = 16;
    let pal = null;
    if (flags & 1) {
      const n = u16(b, i); i += 2;
      pal = [];
      for (let k = 0; k < n; k++, i += 4) pal.push([b[i], b[i + 1], b[i + 2], b[i + 3]]);
    }
    const nframes = u16(b, i); i += 2;
    const frames = [];
    const delays = [];
    for (let f = 0; f < nframes; f++) {
      delays.push(u16(b, i)); i += 2;
      const plen = u32(b, i); i += 4;
      let rgba = qoiPixels(b, i, plen, w, h, pal ? 3 : 4);
      i += plen;
      if (pal) {
        const exp = new Uint8ClampedArray(w * h * 4);
        for (let p = 0; p < w * h; p++) {
          const idx = rgba[p * 4];
          const c = pal[idx] || [0, 0, 0, 0];
          exp[p * 4] = c[0]; exp[p * 4 + 1] = c[1]; exp[p * 4 + 2] = c[2]; exp[p * 4 + 3] = c[3];
        }
        rgba = exp;
      }
      frames.push(rgba);
    }
    return { width: w, height: h, frames: frames, delays: delays, rgba: frames[0] };
  }

  root.decodeDOI = decodeDOI;
})(typeof window !== "undefined" ? window : globalThis);
