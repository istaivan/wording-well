/* TLD decoder — Tile Ledger. Twin of polyasset/formats/tld.py */
(function (root) {
  function u16(b, i) { return (b[i] << 8) | b[i + 1]; }
  function u32(b, i) { return (b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]; }

  function decodeTLD(buf) {
    const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    if (b[0] !== 0x54 || b[1] !== 0x4C || b[2] !== 0x44 || b[3] !== 0x31) {
      throw new Error("not TLD1");
    }
    const tileW = b[5], tileH = b[6];
    const tw = u16(b, 8), th = u16(b, 10), nunique = u32(b, 12);
    let i = 16;
    const tbytes = tileW * tileH * 4;
    const tiles = [];
    for (let t = 0; t < nunique; t++, i += tbytes) tiles.push(b.subarray(i, i + tbytes));
    const map = [];
    for (let k = 0; k < tw * th; k++, i += 2) map.push(u16(b, i));
    const w = tw * tileW, h = th * tileH;
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let ty = 0; ty < th; ty++) {
      for (let tx = 0; tx < tw; tx++) {
        const cell = tiles[map[ty * tw + tx]];
        let di = 0;
        for (let row = 0; row < tileH; row++) {
          const dst = ((ty * tileH + row) * w + tx * tileW) * 4;
          rgba.set(cell.subarray(di, di + tileW * 4), dst);
          di += tileW * 4;
        }
      }
    }
    return { width: w, height: h, rgba: rgba, unique: nunique, tile: tileW };
  }

  root.decodeTLD = decodeTLD;
})(typeof window !== "undefined" ? window : globalThis);
