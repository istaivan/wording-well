/* DXF R12 ASCII — LINE / CIRCLE / POLYLINE. The plate is vectors; the
   PNG twin is one flattening. Gameplay draws the paths, not the thumb. */
(function (root) {
  function decodeDXF(buf) {
    const text = typeof buf === "string"
      ? buf
      : new TextDecoder("ascii").decode(buf instanceof ArrayBuffer ? buf : buf.buffer);
    const lines = text.split(/\r?\n/);
    const pairs = [];
    for (let i = 0; i + 1 < lines.length; i += 2) {
      const code = parseInt(lines[i].trim(), 10);
      if (Number.isNaN(code)) continue;
      pairs.push([code, lines[i + 1].trim()]);
    }
    const out = { lines: [], circles: [], polys: [] };
    let ent = null, verts = null;
    function flush() {
      if (!ent) return;
      if (ent.kind === "LINE" && ent.x1 != null && ent.x2 != null) {
        out.lines.push([ent.x1, ent.y1 || 0, ent.x2, ent.y2 || 0]);
      } else if (ent.kind === "CIRCLE" && ent.cx != null) {
        out.circles.push([ent.cx, ent.cy || 0, ent.r || 1]);
      } else if (ent.kind === "POLYLINE" && verts && verts.length) {
        out.polys.push(verts.slice());
      }
      ent = null; verts = null;
    }
    for (const [code, val] of pairs) {
      if (code === 0) {
        if (val === "VERTEX" && ent && ent.kind === "POLYLINE") {
          verts = verts || [];
          verts.push([null, null]);
          continue;
        }
        flush();
        if (val === "LINE" || val === "CIRCLE" || val === "POLYLINE") {
          ent = { kind: val };
          if (val === "POLYLINE") verts = [];
        }
        continue;
      }
      if (!ent) continue;
      const n = parseFloat(val);
      if (ent.kind === "LINE") {
        if (code === 10) ent.x1 = n;
        else if (code === 20) ent.y1 = n;
        else if (code === 11) ent.x2 = n;
        else if (code === 21) ent.y2 = n;
      } else if (ent.kind === "CIRCLE") {
        if (code === 10) ent.cx = n;
        else if (code === 20) ent.cy = n;
        else if (code === 40) ent.r = n;
      } else if (ent.kind === "POLYLINE" && verts && verts.length) {
        const last = verts[verts.length - 1];
        if (code === 10) last[0] = n;
        else if (code === 20) last[1] = n;
      }
    }
    flush();
    return out;
  }
  root.decodeDXF = decodeDXF;
})(typeof window !== "undefined" ? window : globalThis);
