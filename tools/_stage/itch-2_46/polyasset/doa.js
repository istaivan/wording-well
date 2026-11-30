/* DOA decoder — IMA ADPCM + grain. Twin of polyasset/formats/doa.py */
(function (root) {
  const STEP = [
    7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,
    107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,
    724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,
    3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,
    15289,16818,18500,20350,22385,24623,27086,29794,32767
  ];
  const IIDX = [-1,-1,-1,-1,2,4,6,8];
  function u16(b, i) { return (b[i] << 8) | b[i + 1]; }
  function u32(b, i) { return (b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]; }
  function i16(b, i) { const v = u16(b, i); return v > 32767 ? v - 65536 : v; }

  function ima(packed, n, pred, idx) {
    const out = new Int16Array(n);
    for (let i = 0; i < n; i++) {
      const byte = packed[i >> 1];
      const nib = (i & 1) ? (byte >> 4) : (byte & 15);
      const step = STEP[idx];
      let diffq = step >> 3;
      if (nib & 4) diffq += step;
      if (nib & 2) diffq += step >> 1;
      if (nib & 1) diffq += step >> 2;
      pred += (nib & 8) ? -diffq : diffq;
      if (pred < -32768) pred = -32768;
      if (pred > 32767) pred = 32767;
      idx += IIDX[nib & 7];
      if (idx < 0) idx = 0;
      if (idx > 88) idx = 88;
      out[i] = pred;
    }
    return out;
  }

  function decodeDOA(buf) {
    const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    if (b[0] !== 0x44 || b[1] !== 0x4F || b[2] !== 0x41 || b[3] !== 0x31) {
      throw new Error("not DOA1");
    }
    const mode = b[5], ch = u16(b, 6), rate = u32(b, 8), n = u32(b, 12);
    let i = 16;
    if (mode === 1) {
      const plen = u32(b, i); i += 4;
      if (typeof root.decodeGLD !== "function") throw new Error("gld.js not loaded");
      return root.decodeGLD(b.subarray(i, i + plen));
    }
    const chans = [];
    for (let c = 0; c < ch; c++) {
      const pred = i16(b, i), idx = i16(b, i + 2), plen = u32(b, i + 4);
      i += 8;
      chans.push(ima(b.subarray(i, i + plen), n, pred, idx));
      i += plen;
    }
    const interleaved = new Int16Array(n * ch);
    for (let s = 0; s < n; s++) {
      for (let c = 0; c < ch; c++) interleaved[s * ch + c] = chans[c][s];
    }
    return { rate: rate, channels: ch, pcm: interleaved };
  }

  root.decodeDOA = decodeDOA;
})(typeof window !== "undefined" ? window : globalThis);
