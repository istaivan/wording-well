/* PAX reader — pull house files back out of bundle.pax in the browser.

   Why this exists: itch's Kind=HTML build has a ~1000 file ceiling, and a
   naive convert writes four files per still. `convert --pack` puts every
   house file inside one bundle.pax instead, taking N files down to 1. The
   page then needs to read members out of that zip — so this does it with
   DecompressionStream("deflate-raw"), which is native. No JSZip, no
   dependency, nothing to add to the file count.

   Fail-soft as ever: if the pax is missing or a member will not inflate,
   the caller falls back to the PNG/WAV twin, which is never packed away. */
(function (root) {
  function u16(b, i) { return b[i] | (b[i + 1] << 8); }
  function u32(b, i) {
    return (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;
  }

  /* Zip end-of-central-directory, then the central directory. We read the
     central directory rather than scanning local headers because only the
     central directory is authoritative about sizes and offsets. */
  function readIndex(bytes) {
    const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    let eocd = -1;
    const floor = Math.max(0, b.length - 66000); // 64K comment + header
    for (let i = b.length - 22; i >= floor; i--) {
      if (b[i] === 0x50 && b[i + 1] === 0x4b && b[i + 2] === 0x05 && b[i + 3] === 0x06) {
        eocd = i;
        break;
      }
    }
    if (eocd < 0) throw new Error("not a zip (no end-of-central-directory)");

    const count = u16(b, eocd + 10);
    let p = u32(b, eocd + 16);
    const entries = new Map();
    for (let n = 0; n < count; n++) {
      if (b[p] !== 0x50 || b[p + 1] !== 0x4b || b[p + 2] !== 0x01 || b[p + 3] !== 0x02) {
        break;
      }
      const method = u16(b, p + 10);
      const compSize = u32(b, p + 20);
      const rawSize = u32(b, p + 24);
      const nameLen = u16(b, p + 28);
      const extraLen = u16(b, p + 30);
      const commentLen = u16(b, p + 32);
      const localOff = u32(b, p + 42);
      let name = "";
      for (let k = 0; k < nameLen; k++) name += String.fromCharCode(b[p + 46 + k]);
      entries.set(name, { method, compSize, rawSize, localOff });
      p += 46 + nameLen + extraLen + commentLen;
    }
    return { bytes: b, entries: entries };
  }

  async function inflateRaw(slice) {
    if (typeof DecompressionStream === "undefined") {
      throw new Error("DecompressionStream unavailable");
    }
    const ds = new DecompressionStream("deflate-raw");
    const stream = new Blob([slice]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  async function member(idx, name) {
    const e = idx.entries.get(name);
    if (!e) throw new Error("no member " + name + " in pax");
    const b = idx.bytes;
    // Local header: name and extra lengths can differ from the central one.
    const lo = e.localOff;
    if (b[lo] !== 0x50 || b[lo + 1] !== 0x4b || b[lo + 2] !== 0x03 || b[lo + 3] !== 0x04) {
      throw new Error("bad local header for " + name);
    }
    const start = lo + 30 + u16(b, lo + 26) + u16(b, lo + 28);
    const slice = b.subarray(start, start + e.compSize);
    if (e.method === 0) return slice.slice();       // stored
    if (e.method === 8) return await inflateRaw(slice);
    throw new Error("unsupported zip method " + e.method + " for " + name);
  }

  /* Open once, reuse. A page with fifty packed stills should fetch
     bundle.pax a single time, not fifty times. */
  const cache = new Map();
  function openPax(url) {
    if (!cache.has(url)) {
      cache.set(url, fetch(url).then(function (r) {
        if (!r.ok) throw new Error(url + " " + r.status);
        return r.arrayBuffer();
      }).then(readIndex));
    }
    return cache.get(url);
  }

  async function paxMember(url, name) {
    return await member(await openPax(url), name);
  }

  async function paxList(url) {
    return Array.from((await openPax(url)).entries.keys());
  }

  root.openPax = openPax;
  root.paxMember = paxMember;
  root.paxList = paxList;
})(typeof window !== "undefined" ? window : globalThis);
