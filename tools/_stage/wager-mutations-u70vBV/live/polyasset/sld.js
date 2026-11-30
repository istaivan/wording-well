/* SLD decoder — Sprite Ledger. Twin of polyasset/formats/sld.py.
   Payload may be zlib (RFC 1950). Browser: DecompressionStream("deflate").
   decodeSLD is async. decodeSLDRaw takes an already-inflated payload. */
(function (root) {
  function u16(b, i) { return (b[i] << 8) | b[i + 1]; }
  function u32(b, i) {
    return ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
  }
  function readName(b, i) {
    var n = b[i++];
    var s = "";
    for (var k = 0; k < n; k++) s += String.fromCharCode(b[i++]);
    return { name: s, i: i };
  }

  function parseDir(buf) {
    var b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    if (b[0] !== 0x53 || b[1] !== 0x4C || b[2] !== 0x44 || b[3] !== 0x31) {
      throw new Error("not SLD1");
    }
    var ver = b[4], flags = b[5], tile = b[6], nGroups = u16(b, 8);
    if (ver !== 1) throw new Error("SLD version " + ver);
    if (tile !== 8) throw new Error("SLD tile " + tile);
    var i = 10;
    var groups = [];
    for (var g = 0; g < nGroups; g++) {
      var gn = readName(b, i); i = gn.i;
      var nColors = u16(b, i); i += 2;
      var colors = [];
      for (var c = 0; c < nColors; c++, i += 4) {
        colors.push([b[i], b[i + 1], b[i + 2], b[i + 3]]);
      }
      var nSprites = u16(b, i); i += 2;
      var nTiles = u32(b, i); i += 4;
      var bpp = b[i]; i += 2;
      var sprites = [];
      for (var s = 0; s < nSprites; s++) {
        var sn = readName(b, i); i = sn.i;
        var w = u16(b, i), h = u16(b, i + 2), tw = u16(b, i + 4), th = u16(b, i + 6);
        i += 8;
        sprites.push({ name: sn.name, w: w, h: h, tw: tw, th: th });
      }
      groups.push({
        name: gn.name, colors: colors, bpp: bpp,
        nTiles: nTiles, sprites: sprites,
      });
    }
    var payloadLen = u32(b, i); i += 4;
    return {
      flags: flags, tile: tile, groups: groups,
      payload: b.subarray(i, i + payloadLen),
    };
  }

  function unpackTiles(payload, i, n, bpp) {
    var tiles = [];
    var step = bpp === 4 ? 32 : 64;
    for (var t = 0; t < n; t++) {
      var chunk = payload.subarray(i, i + step);
      i += step;
      if (bpp === 4) {
        var cell = new Uint8Array(64);
        for (var k = 0; k < 32; k++) {
          cell[k * 2] = chunk[k] >> 4;
          cell[k * 2 + 1] = chunk[k] & 0x0f;
        }
        tiles.push(cell);
      } else {
        tiles.push(new Uint8Array(chunk));
      }
    }
    return { tiles: tiles, i: i };
  }

  function assemble(dir, payload) {
    var i = 0;
    var lookup = Object.create(null);
    var groups = [];
    for (var gi = 0; gi < dir.groups.length; gi++) {
      var g = dir.groups[gi];
      var up = unpackTiles(payload, i, g.nTiles, g.bpp);
      i = up.i;
      var sprites = [];
      for (var si = 0; si < g.sprites.length; si++) {
        var s = g.sprites[si];
        var n = s.tw * s.th;
        var map = new Array(n);
        for (var m = 0; m < n; m++, i += 2) map[m] = u16(payload, i);
        var rec = {
          name: s.name, w: s.w, h: s.h, tw: s.tw, th: s.th, map: map,
        };
        sprites.push(rec);
        lookup[s.name] = { gi: gi, si: si };
      }
      groups.push({
        name: g.name, colors: g.colors, bpp: g.bpp, tiles: up.tiles, sprites: sprites,
      });
    }
    return { groups: groups, lookup: lookup, tile: dir.tile };
  }

  function blitSLD(bank, name) {
    var loc = bank.lookup[name];
    if (!loc) throw new Error("SLD has no " + name);
    var g = bank.groups[loc.gi];
    var s = g.sprites[loc.si];
    var rgba = new Uint8ClampedArray(s.w * s.h * 4);
    var TILE = 8;
    for (var ty = 0; ty < s.th; ty++) {
      for (var tx = 0; tx < s.tw; tx++) {
        var cell = g.tiles[s.map[ty * s.tw + tx]];
        for (var row = 0; row < TILE; row++) {
          var yy = ty * TILE + row;
          if (yy >= s.h) continue;
          for (var col = 0; col < TILE; col++) {
            var xx = tx * TILE + col;
            if (xx >= s.w) continue;
            var pal = g.colors[cell[row * TILE + col]];
            var o = (yy * s.w + xx) * 4;
            rgba[o] = pal[0]; rgba[o + 1] = pal[1];
            rgba[o + 2] = pal[2]; rgba[o + 3] = pal[3];
          }
        }
      }
    }
    return { width: s.w, height: s.h, rgba: rgba };
  }

  async function inflateZlib(u8) {
    if (typeof DecompressionStream === "function") {
      var ds = new DecompressionStream("deflate");
      var ab = await new Response(new Blob([u8]).stream().pipeThrough(ds)).arrayBuffer();
      return new Uint8Array(ab);
    }
    throw new Error("SLD zlib payload needs DecompressionStream");
  }

  async function decodeSLD(buf) {
    var dir = parseDir(buf);
    var payload = dir.payload;
    if (dir.flags & 1) payload = await inflateZlib(payload);
    return assemble(dir, payload);
  }

  root.parseSLD = parseDir;
  root.assembleSLD = assemble;
  root.blitSLD = blitSLD;
  root.decodeSLD = decodeSLD;
})(typeof window !== "undefined" ? window : globalThis);
