// ============================================================================
// IFF ILBM — Deluxe Paint, and the thing nothing ever replaced.
//
// v3.66. Of all the tools artists still lament, Deluxe Paint is the one named
// most often, and the specific loss is not the brush engine or the interface.
// It is COLOUR CYCLING: a palette range that rotates on a clock, so water
// flows, lava creeps, rain falls and torches gutter — all of it animation with
// **no extra frames at all**. One image, a handful of palette indices, and a
// rate. Mark Ferrari's cycling landscapes are still passed around thirty years
// later because nothing since does this, and nothing since does it because
// everything since assumed truecolour and threw the palette away.
//
// A game that draws its world out of an indexed palette can have it back for
// the cost of one decoder. This is that decoder.
//
// ── WHAT IS IMPLEMENTED ───────────────────────────────────────────────────
//   FORM/ILBM    the container, walked chunk by chunk
//   BMHD         dimensions, planes, masking, compression
//   CMAP         the palette
//   CRNG         **the Deluxe Paint colour-range chunk** — low, high, rate,
//                flags. This is the whole point of the file.
//   BODY         planar bitplanes, raw or ByteRun1 (PackBits) compressed
//   CAMG         the Amiga display mode, read and reported for provenance
//
// ── WHY PLANAR IS THE INTERESTING PART ────────────────────────────────────
// ILBM stores an image as BITPLANES: plane 0 holds bit 0 of every pixel, plane
// 1 holds bit 1, and so on. A 5-plane image is five 1-bit images stacked, and
// a pixel's palette index is assembled by reading one bit from each. That is
// not a quirk — it is how the hardware scanned out, and it is why a 32-colour
// image cost 5/8 of a byte per pixel in 1985. Reassembling it is the small
// piece of archaeology that makes the rest work.
//
// ── FAIL-SOFT, like every polyasset decoder ───────────────────────────────
// Anything malformed returns null. The caller keeps whatever it was already
// drawing. A dead format must never be able to take a live game down.
// ============================================================================

(function () {
  'use strict';

  function u16(b, o) { return (b[o] << 8) | b[o + 1]; }
  function u32(b, o) { return ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0; }
  function tag(b, o) {
    return String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);
  }

  /**
   * ByteRun1, which the rest of the world calls PackBits.
   *
   * n in 0..127   copy the next n+1 bytes literally
   * n in -1..-127 repeat the next byte 1-n times
   * n === -128    a no-op, and the reason a naive decoder loops forever
   */
  function unpack(src, at, end, want) {
    const out = new Uint8Array(want);
    let o = 0;
    let i = at;
    while (o < want && i < end) {
      let n = src[i++];
      if (n > 128) {
        n = 257 - n;
        const v = src[i++];
        for (let k = 0; k < n && o < want; k++) out[o++] = v;
      } else if (n < 128) {
        n = n + 1;
        for (let k = 0; k < n && o < want && i < end; k++) out[o++] = src[i++];
      }
      // n === 128 is a no-op. Skipping it is what stops the infinite loop.
    }
    return out;
  }

  /** Decode an ILBM. Returns null on anything it does not understand. */
  function decodeILBM(buf) {
    try {
      const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
      if (b.length < 12 || tag(b, 0) !== 'FORM') return null;
      const form = tag(b, 8);
      if (form !== 'ILBM' && form !== 'PBM ') return null;

      let hdr = null;
      let cmap = null;
      let camg = 0;
      const ranges = [];
      let bodyAt = -1;
      let bodyLen = 0;

      let p = 12;
      while (p + 8 <= b.length) {
        const id = tag(b, p);
        const len = u32(b, p + 4);
        const data = p + 8;
        if (data + len > b.length) break;
        if (id === 'BMHD') {
          hdr = {
            w: u16(b, data), h: u16(b, data + 2),
            planes: b[data + 8],
            masking: b[data + 9],
            compression: b[data + 10],
            transparent: u16(b, data + 12),
          };
        } else if (id === 'CMAP') {
          const n = Math.floor(len / 3);
          cmap = new Array(n);
          for (let i = 0; i < n; i++) {
            cmap[i] = [b[data + i * 3], b[data + i * 3 + 1], b[data + i * 3 + 2]];
          }
        } else if (id === 'CAMG') {
          camg = u32(b, data);
        } else if (id === 'CRNG') {
          // THE CHUNK THIS FILE EXISTS FOR.
          // pad(2) rate(2) flags(2) low(1) high(1)
          const rate = u16(b, data + 2);
          const flags = u16(b, data + 4);
          const low = b[data + 6];
          const high = b[data + 7];
          if (high > low && (flags & 1)) {
            ranges.push({
              low, high, rate,
              // flag bit 1 set means cycle the other way.
              reverse: !!(flags & 2),
              // Deluxe Paint's clock: 16384 is once per frame at 60Hz.
              hz: (rate / 16384) * 60,
            });
          }
        } else if (id === 'BODY') {
          bodyAt = data;
          bodyLen = len;
        }
        p = data + len + (len & 1); // chunks are word-aligned
      }
      if (!hdr || bodyAt < 0) return null;

      const { w, h, planes, compression } = hdr;
      if (w <= 0 || h <= 0 || planes < 1 || planes > 8) return null;

      const rowBytes = (((w + 15) >> 4) << 1);   // words, per plane, per row
      const planesTotal = planes + (hdr.masking === 1 ? 1 : 0);
      const want = rowBytes * planesTotal * h;
      const body = compression === 1
        ? unpack(b, bodyAt, bodyAt + bodyLen, want)
        : b.subarray(bodyAt, bodyAt + want);

      // ---- planar -> indices ------------------------------------------
      const idx = new Uint8Array(w * h);
      let off = 0;
      for (let y = 0; y < h; y++) {
        for (let pl = 0; pl < planesTotal; pl++) {
          const row = off + pl * rowBytes;
          if (pl >= planes) continue;               // the mask plane, ignored
          for (let x = 0; x < w; x++) {
            const byte = body[row + (x >> 3)];
            if (byte === undefined) continue;
            const bit = (byte >> (7 - (x & 7))) & 1;
            if (bit) idx[y * w + x] |= (1 << pl);
          }
        }
        off += rowBytes * planesTotal;
      }

      return {
        width: w, height: h, planes,
        palette: cmap || [],
        indices: idx,
        ranges,
        camg,
        from: 'ilbm',
      };
    } catch (_) {
      return null;
    }
  }

  /**
   * Paint indices through a palette into RGBA. Separated from the decode on
   * purpose: cycling means calling this repeatedly with a rotated palette,
   * and re-decoding the file every frame would be absurd.
   */
  function paint(img, palette) {
    const pal = palette || img.palette;
    const out = new Uint8ClampedArray(img.width * img.height * 4);
    for (let i = 0; i < img.indices.length; i++) {
      const c = pal[img.indices[i]] || [0, 0, 0];
      out[i * 4] = c[0];
      out[i * 4 + 1] = c[1];
      out[i * 4 + 2] = c[2];
      out[i * 4 + 3] = 255;
    }
    return { rgba: out, width: img.width, height: img.height };
  }

  /**
   * THE CYCLE ITSELF. Rotate each CRNG range by where the clock has got to.
   *
   * `t` is seconds. Returns a NEW palette; the original is never touched, so
   * a caller can cycle two things at different rates off one decode.
   */
  function cycle(img, t) {
    const pal = img.palette.map((c) => c.slice());
    for (const r of img.ranges || []) {
      const span = r.high - r.low + 1;
      if (span < 2 || !r.hz) continue;
      let shift = Math.floor(t * r.hz) % span;
      if (shift < 0) shift += span;
      if (r.reverse) shift = span - shift;
      const src = img.palette.slice(r.low, r.high + 1);
      for (let i = 0; i < span; i++) {
        pal[r.low + i] = src[(i + shift) % span].slice();
      }
    }
    return pal;
  }

  /** Does this image actually cycle? Cheap enough to ask every frame. */
  function cycles(img) {
    return !!(img && img.ranges && img.ranges.length);
  }

  // -------------------------------------------------------------------------
  // SELF-CHECK, run on load in the console build. A decoder nobody has watched
  // fail is a decoder nobody should trust.
  // -------------------------------------------------------------------------
  function selfCheck() {
    const problems = [];
    // A hand-built 4x1, 1-plane ILBM with a two-colour cycling range.
    const bytes = [];
    const push4 = (s) => { for (let i = 0; i < 4; i++) bytes.push(s.charCodeAt(i)); };
    const push32 = (n) => bytes.push((n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255);
    const push16 = (n) => bytes.push((n >>> 8) & 255, n & 255);
    push4('FORM'); push32(0); push4('ILBM');
    push4('BMHD'); push32(20);
    push16(4); push16(1); push16(0); push16(0);
    bytes.push(1, 0, 0, 0);
    push16(0); bytes.push(1, 1); push16(4); push16(1);
    push4('CMAP'); push32(6);
    bytes.push(255, 0, 0, 0, 0, 255);
    push4('CRNG'); push32(8);
    push16(0); push16(16384); push16(1); bytes.push(0, 1);
    push4('BODY'); push32(2);
    bytes.push(0b10100000, 0);   // pixels 1,0,1,0 in one plane, word-padded

    const img = decodeILBM(new Uint8Array(bytes));
    if (!img) { problems.push('a valid ILBM did not decode'); return problems; }
    if (img.width !== 4 || img.height !== 1) problems.push('wrong dimensions');
    if (img.indices[0] !== 1 || img.indices[1] !== 0) problems.push('planar unpacking is wrong');
    if (!cycles(img)) problems.push('the CRNG range was not read — the whole point of the file');
    const a = cycle(img, 0);
    const b = cycle(img, 1 / 60 + 0.001);
    if (a[0][0] === b[0][0] && a[1][0] === b[1][0]) problems.push('the palette did not cycle');
    if (img.palette[0][0] !== 255) problems.push('cycling mutated the source palette');
    if (decodeILBM(new Uint8Array([1, 2, 3])) !== null) problems.push('rubbish was accepted');
    return problems;
  }

  const api = { decodeILBM, paint, cycle, cycles, selfCheck };
  if (typeof window !== 'undefined') {
    window.polyasset = window.polyasset || {};
    Object.assign(window.polyasset, api);
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
