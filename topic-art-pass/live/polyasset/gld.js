/* GLD decoder — Grain Ledger. Twin of polyasset/formats/gld.py */
(function (root) {
  function u16(b, i) { return (b[i] << 8) | b[i + 1]; }
  function u32(b, i) { return (b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]; }

  function decodeGLD(buf) {
    const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    if (b[0] !== 0x47 || b[1] !== 0x4C || b[2] !== 0x44 || b[3] !== 0x31) {
      throw new Error("not GLD1");
    }
    const rate = u32(b, 5), ch = u16(b, 9), grain = u16(b, 11);
    const nunique = u32(b, 13), nseq = u32(b, 17);
    let i = 21;
    const gbytes = grain * ch * 2;
    const grains = [];
    for (let g = 0; g < nunique; g++, i += gbytes) grains.push(b.subarray(i, i + gbytes));
    const pcm = new Int16Array(nseq * grain * ch);
    let o = 0;
    for (let s = 0; s < nseq; s++, i += 4) {
      const idx = u32(b, i);
      const g = grains[idx];
      for (let k = 0; k < gbytes; k += 2) {
        let v = g[k] | (g[k + 1] << 8);
        if (v > 32767) v -= 65536;
        pcm[o++] = v;
      }
    }
    return { rate: rate, channels: ch, pcm: pcm, unique: nunique, grain: grain };
  }

  root.decodeGLD = decodeGLD;
})(typeof window !== "undefined" ? window : globalThis);
