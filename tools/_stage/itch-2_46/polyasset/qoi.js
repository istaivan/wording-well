/* QOI decoder — Quite OK Image, public spec (Dominic Szablewski, 2021).
   Twin of polyasset/formats/qoi.py.

   `convert` writes stills/*.qoi next to the .doi and the .png, so the
   page needs to be able to read one. If this throws, the PNG twin is
   still the answer — same doctrine as every other decoder here. */
(function (root) {
  const OP_INDEX = 0x00, OP_DIFF = 0x40, OP_LUMA = 0x80, OP_RUN = 0xc0;
  const OP_RGB = 0xfe, OP_RGBA = 0xff;

  function u32(b, i) {
    // >>> 0 keeps it unsigned; a 4-byte width would otherwise go negative.
    return ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
  }

  function hash(r, g, b, a) { return (r * 3 + g * 5 + b * 7 + a * 11) % 64; }

  function decodeQOI(buf) {
    const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    // "qoif"
    if (b[0] !== 0x71 || b[1] !== 0x6f || b[2] !== 0x69 || b[3] !== 0x66) {
      throw new Error("not a QOI file");
    }
    if(b.length<23)throw new Error("short QOI file");
    const w = u32(b, 4), h = u32(b, 8);
    if(!w||!h||![3,4].includes(b[12])||b[13]>1)throw new Error("invalid QOI header");
    if(b[b.length-1]!==1||b.slice(-8,-1).some(v=>v!==0))throw new Error("invalid QOI end marker");
    const channels = b[12];
    let i = 14;
    const index = new Uint8Array(64 * 4);
    let pr = 0, pg = 0, pb = 0, pa = 255;
    const n = w * h;
    const rgba = new Uint8ClampedArray(n * 4);
    let px = 0;
    const end = b.length - 8; // 7 zero bytes + 0x01 end marker

    while (px < n && i < end) {
      const b0 = b[i++];
      const needed=b0===OP_RGB?3:b0===OP_RGBA?4:(b0&0xc0)===OP_LUMA?1:0;
      if(i+needed>end)throw new Error("truncated QOI opcode");
      if (b0 === OP_RGB) {
        pr = b[i]; pg = b[i + 1]; pb = b[i + 2]; i += 3;
      } else if (b0 === OP_RGBA) {
        pr = b[i]; pg = b[i + 1]; pb = b[i + 2]; pa = b[i + 3]; i += 4;
      } else if ((b0 & 0xc0) === OP_INDEX) {
        const at = (b0 & 0x3f) * 4;
        pr = index[at]; pg = index[at+1]; pb = index[at+2]; pa = index[at+3];
      } else if ((b0 & 0xc0) === OP_DIFF) {
        pr = (pr + ((b0 >> 4) & 0x03) - 2) & 255;
        pg = (pg + ((b0 >> 2) & 0x03) - 2) & 255;
        pb = (pb + (b0 & 0x03) - 2) & 255;
      } else if ((b0 & 0xc0) === OP_LUMA) {
        const b1 = b[i++];
        const vg = (b0 & 0x3f) - 32;
        pr = (pr + vg - 8 + ((b1 >> 4) & 0x0f)) & 255;
        pg = (pg + vg) & 255;
        pb = (pb + vg - 8 + (b1 & 0x0f)) & 255;
      } else if ((b0 & 0xc0) === OP_RUN) {
        let run = (b0 & 0x3f) + 1;
        if(run>n-px)throw new Error("QOI run exceeds image");
        while (run-- > 0 && px < n) {
          const o = px * 4;
          rgba[o] = pr; rgba[o + 1] = pg; rgba[o + 2] = pb; rgba[o + 3] = pa;
          px++;
        }
        continue; // a run does not touch the index table
      }
      const at = hash(pr,pg,pb,pa) * 4;
      index[at]=pr;index[at+1]=pg;index[at+2]=pb;index[at+3]=pa;
      const o = px * 4;
      rgba[o] = pr; rgba[o + 1] = pg; rgba[o + 2] = pb; rgba[o + 3] = pa;
      px++;
    }
    if(px!==n||i!==end)throw new Error("incomplete QOI pixels or trailing opcodes");
    return { width: w, height: h, rgba: rgba, channels: channels };
  }

  root.decodeQOI = decodeQOI;
})(typeof window !== "undefined" ? window : globalThis);
