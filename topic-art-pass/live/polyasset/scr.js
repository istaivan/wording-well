/* SCR decoder — ZX Spectrum screenshot (6912 bytes). Twin of
   polyasset/formats/retro.encode_scr. Before this, lith-ice.scr could
   only ever fall back to its PNG twin. */
(function (root) {
  function decodeSCR(buf) {
    const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    if (b.length < 6912) throw new Error("not a 6912-byte .scr");
    const w = 256, h = 192;
    const rgba = new Uint8ClampedArray(w * h * 4);
    const PAL = [
      [0, 0, 0], [0, 0, 192], [192, 0, 0], [192, 0, 192],
      [0, 192, 0], [0, 192, 192], [192, 192, 0], [192, 192, 192],
      [0, 0, 0], [0, 0, 255], [255, 0, 0], [255, 0, 255],
      [0, 255, 0], [0, 255, 255], [255, 255, 0], [255, 255, 255],
    ];
    for (let i = 0; i < 6144; i++) {
      const y = ((i & 0x1800) >> 5) | ((i & 0x00e0) >> 2) | ((i & 0x0700) >> 8);
      const xb = i & 0x1f;
      const attr = b[6144 + ((y >> 3) * 32 + xb)];
      const bright = (attr & 0x40) ? 8 : 0;
      const ink = PAL[(attr & 7) + bright];
      const paper = PAL[((attr >> 3) & 7) + bright];
      const bits = b[i];
      for (let bit = 0; bit < 8; bit++) {
        const on = (bits >> (7 - bit)) & 1;
        const col = on ? ink : paper;
        const o = (y * w + xb * 8 + bit) * 4;
        rgba[o] = col[0]; rgba[o + 1] = col[1]; rgba[o + 2] = col[2]; rgba[o + 3] = 255;
      }
    }
    return { width: w, height: h, rgba: rgba };
  }
  root.decodeSCR = decodeSCR;
})(typeof window !== "undefined" ? window : globalThis);
