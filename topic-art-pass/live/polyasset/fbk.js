/* FBK decoder — FlipBook. Twin of polyasset/formats/fbk.py.
   Payload may be zlib (RFC 1950). Browser: DecompressionStream("deflate").
   decodeFBK is async. Twin: first-frame PNG. */
(function (root) {
  function u16(b, i) { return (b[i] << 8) | b[i + 1]; }
  function u32(b, i) {
    return ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
  }

  function parseDir(buf) {
    var b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    if (b[0] !== 0x46 || b[1] !== 0x42 || b[2] !== 0x4B || b[3] !== 0x31) {
      throw new Error("not FBK1");
    }
    var ver = b[4], flags = b[5], fps = b[6], nFrames = b[7];
    var w = u16(b, 8), h = u16(b, 10), nColors = u16(b, 12);
    if (ver !== 1) throw new Error("FBK version " + ver);
    var i = 14;
    var pal = [];
    for (var c = 0; c < nColors; c++, i += 4) {
      pal.push([b[i], b[i + 1], b[i + 2], b[i + 3]]);
    }
    var payloadLen = u32(b, i); i += 4;
    return {
      flags: flags, fps: fps, nFrames: nFrames, w: w, h: h, pal: pal,
      payload: b.subarray(i, i + payloadLen),
    };
  }

  function inflate(bytes) {
    if (typeof DecompressionStream !== "function") {
      return Promise.reject(new Error("no DecompressionStream"));
    }
    var ds = new DecompressionStream("deflate");
    var stream = new Blob([bytes]).stream().pipeThrough(ds);
    return new Response(stream).arrayBuffer().then(function (ab) {
      return new Uint8Array(ab);
    });
  }

  function assemble(dir, payload) {
    var want = dir.w * dir.h;
    var frames = [];
    for (var f = 0; f < dir.nFrames; f++) {
      var rgba = new Uint8ClampedArray(want * 4);
      var idx = payload.subarray(f * want, (f + 1) * want);
      for (var p = 0; p < want; p++) {
        var c = dir.pal[idx[p]] || [0, 0, 0, 255];
        var o = p * 4;
        rgba[o] = c[0]; rgba[o + 1] = c[1]; rgba[o + 2] = c[2]; rgba[o + 3] = c[3];
      }
      frames.push({ rgba: rgba, width: dir.w, height: dir.h });
    }
    var first = frames[0] || { rgba: new Uint8ClampedArray(0), width: dir.w, height: dir.h };
    return {
      width: dir.w,
      height: dir.h,
      fps: dir.fps,
      loop: !!(dir.flags & 2),
      frames: frames,
      rgba: first.rgba,
    };
  }

  function decodeFBKRaw(buf, payload) {
    var dir = parseDir(buf);
    return assemble(dir, payload);
  }

  function decodeFBK(buf) {
    var dir = parseDir(buf);
    if (dir.flags & 1) {
      return inflate(dir.payload).then(function (raw) {
        return assemble(dir, raw);
      });
    }
    return Promise.resolve(assemble(dir, dir.payload));
  }

  root.decodeFBK = decodeFBK;
  root.decodeFBKRaw = decodeFBKRaw;
})(typeof window !== "undefined" ? window : globalThis);
