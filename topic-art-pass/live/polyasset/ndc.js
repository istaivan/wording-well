/* NDC decoder — N-Dimensional Cube. Twin of polyasset/formats/ndc.py.

   A PNG is rank 2 and a WAV is rank 1. This reads the house hypercube so
   a page can show more than the one slice the PNG twin froze. Rank 1 is a
   vector, 2 a matrix, 3 a cube, 4 a tesseract.

   `ndcToImage` reproduces ndc.to_image(): the first two dimensions are the
   heatmap axes and every other dimension is mean-rolled away. If this
   throws, the PNG twin beside the .ndc is still the answer. */
(function (root) {
  const CELL_U8 = 0;

  function u16be(b, i) { return (b[i] << 8) | b[i + 1]; }

  function decodeNDC(buf) {
    const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    // "NDC1"
    if (b[0] !== 0x4e || b[1] !== 0x44 || b[2] !== 0x43 || b[3] !== 0x31) {
      throw new Error("not NDC1");
    }
    const ver = b[4], rank = b[5], cell = b[6];
    if (ver !== 1) throw new Error("NDC version " + ver + " unsupported");

    let i = 8;
    const dims = [];
    let n = 1;
    for (let d = 0; d < rank; d++) {
      const size = u16be(b, i);
      const nlen = b[i + 2];
      i += 3;
      let name = "";
      for (let k = 0; k < nlen; k++) name += String.fromCharCode(b[i + k]);
      i += nlen;
      dims.push({ name: name, size: size });
      n *= Math.max(1, size);
    }

    let cells;
    if (cell === CELL_U8) {
      cells = new Float64Array(n);
      for (let k = 0; k < n; k++) cells[k] = b[i + k];
    } else {
      // f32 little-endian. byteOffset matters — the buffer may be a view.
      cells = new Float64Array(n);
      const dv = new DataView(b.buffer, b.byteOffset + i, n * 4);
      for (let k = 0; k < n; k++) cells[k] = dv.getFloat32(k * 4, true);
    }
    return { rank: rank, dims: dims, cells: cells, cell: cell, ncells: n };
  }

  function heat(t) {
    if (t < 0) t = 0; else if (t > 1) t = 1;
    // paper -> gold -> kiln. Same curve as ndc._heat.
    return [
      Math.trunc(30 + t * 220),
      Math.trunc(20 + t * 160 * (1 - t) + t * t * 40),
      Math.trunc(40 + (1 - t) * 80),
      255,
    ];
  }

  function ndcToImage(c) {
    const cells = c.cells;
    if (c.rank === 0) throw new Error("rank 0 cube has no image");

    if (c.rank === 1) {
      const w = c.dims[0].size, h = 8;
      const rgba = new Uint8ClampedArray(w * h * 4);
      let mx = -Infinity, mn = Infinity;
      for (let k = 0; k < cells.length; k++) {
        if (cells[k] > mx) mx = cells[k];
        if (cells[k] < mn) mn = cells[k];
      }
      if (!mx) mx = 1.0;              // `max(cells) or 1.0`
      const span = (mx - mn) || 1.0;
      for (let x = 0; x < w; x++) {
        const col = heat((cells[x] - mn) / span);
        for (let y = 0; y < h; y++) {
          const o = (y * w + x) * 4;
          rgba[o] = col[0]; rgba[o + 1] = col[1]; rgba[o + 2] = col[2]; rgba[o + 3] = 255;
        }
      }
      return { width: w, height: h, rgba: rgba, rank: c.rank };
    }

    // Rank >= 2. Keep dims 0 and 1, mean-roll the rest.
    //
    // Successive uniform mean-rollups over separate axes equal one mean
    // over their product, and the layout is row-major, so every cell that
    // shares (i0, i1) sits in one contiguous block. That makes the whole
    // rollup chain a single pass.
    const w = c.dims[0].size, h = c.dims[1].size;
    const block = c.ncells / (w * h);
    const flat = new Float64Array(w * h);
    for (let k = 0; k < w * h; k++) {
      if (block === 1) {
        flat[k] = cells[k];
      } else {
        let acc = 0;
        const base = k * block;
        for (let j = 0; j < block; j++) acc += cells[base + j];
        flat[k] = acc / block;
      }
    }

    let mx = -Infinity, mn = Infinity;
    for (let k = 0; k < flat.length; k++) {
      if (flat[k] > mx) mx = flat[k];
      if (flat[k] < mn) mn = flat[k];
    }
    if (!mx) mx = 1.0;
    const span = (mx - mn) || 1.0;

    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        // cube.get(x, y) is row-major over (dim0, dim1) => x * h + y
        const col = heat((flat[x * h + y] - mn) / span);
        const o = (y * w + x) * 4;
        rgba[o] = col[0]; rgba[o + 1] = col[1]; rgba[o + 2] = col[2]; rgba[o + 3] = 255;
      }
    }
    return { width: w, height: h, rgba: rgba, rank: c.rank };
  }

  /* Convenience: the OLAP verb a page is most likely to want. Fixes one
     dimension by name and drops the rank by one, like ndc.slice_cube. */
  function sliceNDC(c, dimName, index) {
    const di = c.dims.findIndex(function (d) { return d.name === dimName; });
    if (di < 0) throw new Error("no dimension " + dimName);
    const size = c.dims[di].size;
    if (index < 0) index = 0; else if (index >= size) index = size - 1;

    let inner = 1;
    for (let k = di + 1; k < c.rank; k++) inner *= c.dims[k].size;
    let outer = 1;
    for (let k = 0; k < di; k++) outer *= c.dims[k].size;

    const newDims = c.dims.filter(function (_d, k) { return k !== di; });
    const out = new Float64Array(outer * inner);
    let o = 0;
    for (let a = 0; a < outer; a++) {
      const base = (a * size + index) * inner;
      for (let j = 0; j < inner; j++) out[o++] = c.cells[base + j];
    }
    return {
      rank: c.rank - 1, dims: newDims, cells: out,
      cell: c.cell, ncells: out.length,
    };
  }

  root.decodeNDC = decodeNDC;
  root.ndcToImage = ndcToImage;
  root.sliceNDC = sliceNDC;
})(typeof window !== "undefined" ? window : globalThis);
