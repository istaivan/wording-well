/* polyasset glue — load house-format files in the browser.
   Fail-soft: if a .doi/.tld/.qoi/.ndc/.doa/.gld 404s or throws, the
   PNG/WAV twin (same stem, next to it) is the answer. Same doctrine as
   polyitch. */
(function (root) {
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src;
      s.onload = function () { resolve(src); };
      s.onerror = function () { reject(new Error("missing " + src)); };
      document.head.appendChild(s);
    });
  }

  var base = "./polyasset/";
  // One decoder failing to load must not take the others down, so each is
  // caught on its own. `ready` still resolves; `still`/`sound` fall back to
  // the twin for whichever format did not arrive.
  function optional(src) {
    return loadScript(src).then(function () { return true; },
                               function () { return false; });
  }
  var ready = Promise.all([
    optional(base + "doi.js"),
    optional(base + "tld.js"),
    optional(base + "qoi.js"),
    optional(base + "ndc.js"),
    optional(base + "gld.js"),
    optional(base + "doa.js"),
    optional(base + "pax.js"),
    optional(base + "scr.js"),
    optional(base + "dxf.js"),
    optional(base + "sld.js"),
    // Rider v4.20 / polyasset 1.18 — ILBM WAS NEVER LOADED.
    // ilbm.js (CRNG colour cycling) existed, self-checked, and this list
    // never mentioned it. Regenerating glue from the tool undid the game
    // fix the same way polyitch 0.1.11 glue undid Grain/Odin WASI.
    optional(base + "ilbm.js"),
    // Rider v5.72 / polyasset 1.19 — FlipBook. SLD loses on painterly
    // VFX; GIF is not the canvas path. Four frames, one file.
    optional(base + "fbk.js"),
    // Hidden Warmth v0.10 / polyasset 1.20 — Geothermal Overlay.
    // A PNG per chamber fights the file cap; a heat-field is the scan.
    optional(base + "geo.js"),
  ]).then(function (oks) {
    return oks.some(function (v) { return v; });
  });

  function fetchBuf(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url + " " + r.status);
      return r.arrayBuffer();
    });
  }

  function toCanvas(decoded) {
    var c = document.createElement("canvas");
    c.width = decoded.width;
    c.height = decoded.height;
    var ctx = c.getContext("2d");
    var img = new ImageData(decoded.rgba, decoded.width, decoded.height);
    ctx.putImageData(img, 0, 0);
    return c;
  }

  function toImageBitmap(decoded) {
    return createImageBitmap(new ImageData(decoded.rgba, decoded.width, decoded.height));
  }

  // Dispatch by extension. A .qoi used to be handed to decodeDOI, which
  // could only ever throw — the page then silently fell back to the twin
  // for a format we do ship a decoder for.
  function decodeStill(ext, buf) {
    if (ext === "tld") return root.decodeTLD(buf);
    if (ext === "qoi") return root.decodeQOI(buf);
    if (ext === "ndc") return root.ndcToImage(root.decodeNDC(buf));
    if (ext === "doi") return root.decodeDOI(buf);
    if (ext === "geo" && root.decodeGEO) return root.geoToImage(root.decodeGEO(buf));
    if (ext === "scr" && root.decodeSCR) return root.decodeSCR(buf);
    if ((ext === "iff" || ext === "lbm" || ext === "ilbm") && root.decodeILBM) {
      var img = root.decodeILBM(buf);
      if (!img) throw new Error("bad ILBM");
      var painted = root.paint(img, img.palette);
      painted.ilbm = img;
      return painted;
    }
    if (ext === "fbk" && root.decodeFBKRaw) {
      throw new Error("fbk is async — use polyasset.flipbook");
    }
    throw new Error("no still decoder for ." + ext);
  }

  async function still(url) {
    await ready;
    var ext = (url.split(".").pop() || "").toLowerCase();
    try {
      var buf = await fetchBuf(url);
      var dec = decodeStill(ext, buf);
      return { ok: true, from: ext, decoded: dec, canvas: toCanvas(dec) };
    } catch (err) {
      var twin = url.replace(/\.(doi|tld|qoi|ndc|scr|sld|iff|lbm|ilbm|fbk)$/i, ".png");
      return { ok: false, from: "twin", twin: twin, error: String(err) };
    }
  }

  /* Vectors, not a flattening. DXF/PLT in the cadastre pax are the
     parcel plate; gameplay traces them. Twin PNG if the parser misses. */
  async function vectors(url) {
    await ready;
    try {
      var buf = await fetchBuf(url);
      if (!root.decodeDXF) throw new Error("no dxf decoder");
      return { ok: true, from: "dxf", paths: root.decodeDXF(buf) };
    } catch (err) {
      return { ok: false, from: "twin", error: String(err) };
    }
  }

  async function packedMember(name, paxUrl) {
    await ready;
    var url = paxUrl || (base + "bundle.pax");
    return root.paxMember(url, "house/" + name.split("/").pop());
  }

  /* The cube itself, not its heatmap. Rank 3+ is the reason .ndc exists;
     the PNG twin is only ever one flattening of it. Falls back the same way. */
  /* Need-run muster. One ledger of named stills. Twin is the atlas
     (or the loose PNG). Decode once, then polyasset.sprite(bank, name). */
  async function bank(url) {
    await ready;
    try {
      var buf = await fetchBuf(url);
      if (!root.decodeSLD) throw new Error("no sld decoder");
      var decoded = await root.decodeSLD(buf);
      var names = [];
      decoded.groups.forEach(function (g) {
        g.sprites.forEach(function (s) { names.push(s.name); });
      });
      return { ok: true, from: "sld", bank: decoded, names: names };
    } catch (err) {
      return { ok: false, from: "twin", error: String(err) };
    }
  }

  function sprite(bankObj, name) {
    var b = bankObj && bankObj.bank ? bankObj.bank : bankObj;
    if (!root.blitSLD) throw new Error("no sld decoder");
    return root.blitSLD(b, name);
  }

  async function cube(url) {
    await ready;
    try {
      var buf = await fetchBuf(url);
      return { ok: true, from: "ndc", cube: root.decodeNDC(buf) };
    } catch (err) {
      var twin = url.replace(/\.ndc$/i, ".png");
      return { ok: false, from: "twin", twin: twin, error: String(err) };
    }
  }

  async function sound(url, ctx) {
    await ready;
    var ext = (url.split(".").pop() || "").toLowerCase();
    try {
      var buf = await fetchBuf(url);
      var dec = ext === "gld" ? root.decodeGLD(buf) : root.decodeDOA(buf);
      if (ctx && ctx.createBuffer) {
        var acb = ctx.createBuffer(dec.channels, dec.pcm.length / dec.channels, dec.rate);
        for (var c = 0; c < dec.channels; c++) {
          var ch = acb.getChannelData(c);
          for (var i = 0, s = c; s < dec.pcm.length; i++, s += dec.channels) {
            ch[i] = dec.pcm[s] / 32768;
          }
        }
        dec.audioBuffer = acb;
      }
      return { ok: true, from: ext, decoded: dec };
    } catch (err) {
      var twin = url.replace(/\.(doa|gld)$/i, ".wav");
      return { ok: false, from: "twin", twin: twin, error: String(err) };
    }
  }

  /* `convert --pack` leaves the house files inside bundle.pax to stay under
     itch's ~1000-file cap. Same call shape as still(); the twin is still
     the fallback, and the twin is never packed away.

       polyasset.packedStill("stills/hero.doi")   // twin: stills/hero.png  */
  async function packedStill(name, paxUrl) {
    await ready;
    var url = paxUrl || (base + "bundle.pax");
    var ext = (name.split(".").pop() || "").toLowerCase();
    try {
      var buf = await root.paxMember(url, "house/" + name.split("/").pop());
      var dec = decodeStill(ext, buf);
      return { ok: true, from: ext, packed: true, decoded: dec, canvas: toCanvas(dec) };
    } catch (err) {
      var twin = base + name.replace(/\.(doi|tld|qoi|ndc|scr|sld|iff|lbm|ilbm|fbk)$/i, ".png");
      return { ok: false, from: "twin", twin: twin, error: String(err) };
    }
  }

  /* A scalar FIELD, not a picture.

     `.geo` was the one house format a game could ship and never read, because
     still() hands it back false-coloured through geoToImage() — exactly the
     wrong shape for a format whose whole point is that you can ASK it a cell.
     field() returns the bytes.

       const f = await polyasset.field("./polyasset/crust.geo");
       f.ok ? f.heat[y * f.width + x] : callerOwnFormula(x, y);

     No twin fallback here, on purpose. The PNG twin of a heat field is a
     false-colour render — a picture OF the data from which the data cannot be
     recovered, since the palette folds bands together. So the fallback for a
     field is not an image; it is the caller's own formula, and the caller is
     told plainly it is on its own via ok:false. */
  async function field(url) {
    await ready;
    try {
      if (!root.decodeGEO) throw new Error("no geo decoder");
      var buf = await fetchBuf(url);
      var d = root.decodeGEO(buf);
      if (!d || !d.heat || d.heat.length !== d.width * d.height) {
        throw new Error("short GEO payload");
      }
      return {
        ok: true, from: "geo",
        width: d.width, height: d.height, cell: d.cell, flags: d.flags,
        heat: d.heat,
      };
    } catch (err) {
      return { ok: false, from: "none", error: String(err) };
    }
  }

  async function flipbook(url) {
    await ready;
    try {
      var buf = await fetchBuf(url);
      if (!root.decodeFBK) throw new Error("no fbk decoder");
      var decoded = await root.decodeFBK(buf);
      var canvases = (decoded.frames || []).map(function (fr) {
        return toCanvas(fr);
      });
      return {
        ok: true, from: "fbk", decoded: decoded, frames: canvases,
        fps: decoded.fps, loop: decoded.loop,
        canvas: canvases[0] || null,
      };
    } catch (err) {
      var twin = url.replace(/\.fbk$/i, ".png");
      return { ok: false, from: "twin", twin: twin, error: String(err) };
    }
  }

  root.polyasset = {
    ready: ready,
    still: still,
    sound: sound,
    cube: cube,
    bank: bank,
    sprite: sprite,
    flipbook: flipbook,
    field: field,
    vectors: vectors,
    packedStill: packedStill,
    packedMember: packedMember,
    toCanvas: toCanvas,
    toImageBitmap: toImageBitmap,
  };
})(typeof window !== "undefined" ? window : globalThis);
