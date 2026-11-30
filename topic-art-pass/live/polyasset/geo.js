/* GEO decoder — Geothermal Overlay. Twin of polyasset/formats/geo.py. */
(function (root) {
  function decodeGEO(buf) {
    var b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    if (b[0] !== 0x47 || b[1] !== 0x45 || b[2] !== 0x4F || b[3] !== 0x31) {
      throw new Error("not GEO1");
    }
    var ver = b[4];
    var w = (b[5] << 8) | b[6];
    var h = (b[7] << 8) | b[8];
    var cell = b[9];
    if (ver !== 1) throw new Error("GEO version " + ver);
    var heat = b.subarray(11, 11 + w * h);
    return { width: w, height: h, cell: cell, flags: b[10], heat: heat };
  }

  function geoToImage(decoded) {
    var w = decoded.width, h = decoded.height, heat = decoded.heat;
    var rgba = new Uint8ClampedArray(w * h * 4);
    for (var i = 0; i < w * h; i++) {
      var v = heat[i];
      var r, g, b;
      if (v < 48) { r = 140; g = 200; b = 230; }
      else if (v > 200) { r = 232; g = 194; b = 104; }
      else if (v > 150) { r = 255; g = 138; b = 60; }
      else { r = 26 + (v >> 2); g = 36; b = 48; }
      var o = i * 4;
      rgba[o] = r; rgba[o + 1] = g; rgba[o + 2] = b; rgba[o + 3] = 255;
    }
    return { width: w, height: h, rgba: rgba };
  }

  root.decodeGEO = decodeGEO;
  root.geoToImage = geoToImage;
})(typeof window !== "undefined" ? window : globalThis);
