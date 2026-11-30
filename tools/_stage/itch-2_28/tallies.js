// Floor marks that are not blessings. They do not weigh a score.
// A word or a full line that takes a stone off a mark counts that mark once.
// The shop ware of that mark stays shut until the count reaches its need.

export const MARKS = [
  { id: "ash", x: 0, z: 0, ware: "hound", need: 1, glyph: "▴", ink: "#8a5a3a" },
  { id: "wick", x: 0, z: 14, ware: "hexer", need: 1, glyph: "※", ink: "#6a4a8a" },
  { id: "shroud", x: 14, z: 0, ware: "wight", need: 1, glyph: "░", ink: "#9aa0a8" },
  { id: "crumb", x: 14, z: 14, ware: "rat", need: 1, glyph: "∙", ink: "#6a5a4a" },
  { id: "rivet", x: 0, z: 7, ware: "mail", need: 1, glyph: "□", ink: "#c4b49a" },
  { id: "edge", x: 7, z: 0, ware: "whet", need: 1, glyph: "/", ink: "#e8b84a" },
  { id: "tin", x: 7, z: 14, ware: "can", need: 1, glyph: "○", ink: "#8f3b3b" },
  { id: "phial", x: 14, z: 7, ware: "phial", need: 1, glyph: "◊", ink: "#7a8ab8" },
  { id: "grit", x: 0, z: 2, ware: "oil", need: 1, glyph: "▾", ink: "#a85a4a" },
  { id: "post", x: 2, z: 0, ware: "banner", need: 1, glyph: "+", ink: "#f3e2a4" },
  { id: "brand", x: 14, z: 2, ware: "brand", need: 1, glyph: "✶", ink: "#c4784a" },
  { id: "nail", x: 2, z: 14, ware: "nail", need: 1, glyph: "†", ink: "#efe6d6" },
  { id: "lamp", x: 12, z: 0, ware: "lamp", need: 1, glyph: "◉", ink: "#f3e2a4" },
  { id: "salt", x: 0, z: 12, ware: "salt", need: 1, glyph: "❖", ink: "#d7e4ea" },
  { id: "crown", x: 14, z: 12, ware: "crown", need: 1, glyph: "♦", ink: "#e8b84a" },
];

export function createMarks() {
  const cells = new Map();
  for (const m of MARKS) cells.set(m.x + "," + m.z, m.id);
  return { cells };
}

export function gateFor(ware) {
  for (const m of MARKS) if (m.ware === ware) return m;
  return null;
}

export function gateOpen(tallies, ware) {
  const g = gateFor(ware);
  if (!g) return true;
  return ((tallies && tallies[g.id]) | 0) >= g.need;
}

export function noteTallies(g, removed) {
  if (!g || !g.marks || !g.marks.cells || !removed) return;
  if (!g.tallies) g.tallies = {};
  const seen = new Set();
  for (const c of removed) {
    const key = c.x + "," + c.z;
    if (seen.has(key)) continue;
    seen.add(key);
    const id = g.marks.cells.get(key);
    if (!id) continue;
    g.tallies[id] = (g.tallies[id] | 0) + 1;
  }
}

export function paintTally(ctx, mark, x, y, size) {
  if (!mark) return;
  ctx.strokeStyle = mark.ink;
  ctx.lineWidth = Math.max(2, size / 16);
  const inset = Math.max(3, size * 0.22);
  ctx.strokeRect(x + inset, y + inset, size - inset * 2, size - inset * 2);
  ctx.fillStyle = mark.ink;
  ctx.font = "bold " + Math.max(11, Math.floor(size * 0.34)) + "px Georgia";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(mark.glyph, x + size / 2, y + size / 2 + 1);
}
