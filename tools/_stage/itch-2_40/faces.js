// Two house faces for the rising numbers.
// The square face is the 3×5 party-panel alphabet. Columns sit in bits 1, 2, 3.
// The mask is 8 >> col, so a glyph is not mirrored.
// The numeral face is the squeezed 5×7 digit set. Its zero has no slash.

export const SQUARE = {
  0: [0xe, 0xa, 0xa, 0xa, 0xe], 1: [0x4, 0xc, 0x4, 0x4, 0xe],
  2: [0xe, 0x2, 0xe, 0x8, 0xe], 3: [0xe, 0x2, 0x6, 0x2, 0xe],
  4: [0xa, 0xa, 0xe, 0x2, 0x2], 5: [0xe, 0x8, 0xe, 0x2, 0xe],
  6: [0xe, 0x8, 0xe, 0xa, 0xe], 7: [0xe, 0x2, 0x2, 0x2, 0x2],
  8: [0xe, 0xa, 0xe, 0xa, 0xe], 9: [0xe, 0xa, 0xe, 0x2, 0xe],
  A: [0x4, 0xa, 0xe, 0xa, 0xa], B: [0xc, 0xa, 0xc, 0xa, 0xc],
  C: [0x6, 0x8, 0x8, 0x8, 0x6], D: [0xc, 0xa, 0xa, 0xa, 0xc],
  E: [0xe, 0x8, 0xc, 0x8, 0xe], F: [0xe, 0x8, 0xc, 0x8, 0x8],
  G: [0xe, 0x8, 0xb, 0xa, 0xe], H: [0xa, 0xa, 0xe, 0xa, 0xa],
  I: [0xe, 0x4, 0x4, 0x4, 0xe], J: [0x8, 0x8, 0x8, 0xa, 0xe],
  K: [0xa, 0xa, 0xc, 0xa, 0xa], L: [0x8, 0x8, 0x8, 0x8, 0xe],
  M: [0xa, 0xe, 0xe, 0xa, 0xa], N: [0xa, 0xe, 0xe, 0xe, 0xa],
  O: [0x4, 0xa, 0xa, 0xa, 0x4], P: [0xc, 0xa, 0xc, 0x8, 0x8],
  Q: [0x4, 0xa, 0xa, 0xc, 0x6], R: [0xc, 0xa, 0xc, 0xa, 0xa],
  S: [0xe, 0x8, 0xe, 0x2, 0xe], T: [0xe, 0x4, 0x4, 0x4, 0x4],
  U: [0xa, 0xa, 0xa, 0xa, 0xe], V: [0xa, 0xa, 0xa, 0xa, 0x4],
  W: [0xa, 0xa, 0xe, 0xe, 0xa], X: [0xa, 0xa, 0x4, 0xa, 0xa],
  Y: [0xa, 0xa, 0x4, 0x4, 0x4], Z: [0xe, 0x2, 0x4, 0x8, 0xe],
  " ": [0, 0, 0, 0, 0],
  "+": [0, 0x4, 0xe, 0x4, 0], "-": [0, 0, 0xe, 0, 0],
  ".": [0, 0, 0, 0, 0x4], ":": [0, 0x4, 0, 0x4, 0],
};

const NUMERALS = {
  0: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  1: ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  2: ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  3: ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  4: ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  5: ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  6: ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  7: ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  8: ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  9: ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

export const SQUEEZE = 0.8;

export function drawSquare(ctx, text, x, y, px, color, glow) {
  const s = String(text == null ? "" : text).toUpperCase();
  let cx = x;
  for (let i = 0; i < s.length; i++) {
    const bits = SQUARE[s[i]] || SQUARE[" "];
    if (glow) {
      ctx.fillStyle = glow;
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 3; col++) {
          if (bits[row] & (8 >> col)) ctx.fillRect(cx + col * px - 1, y + row * px - 1, px + 2, px + 2);
        }
      }
    }
    ctx.fillStyle = color;
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 3; col++) {
        if (bits[row] & (8 >> col)) ctx.fillRect(cx + col * px, y + row * px, px, px);
      }
    }
    cx += 4 * px;
  }
  return cx - x;
}

export function drawNumerals(ctx, text, x, y, scale, color) {
  const s = String(text);
  const cw = scale * SQUEEZE;
  const advance = 6 * cw;
  const total = (s.length * 6 - 1) * cw;
  let ox = x - total / 2;
  ctx.fillStyle = "rgba(20,16,28,0.92)";
  for (let i = 0; i < s.length; i++) {
    const rows = NUMERALS[s[i]];
    if (!rows) continue;
    const gx = ox + i * advance;
    for (let ry = 0; ry < 7; ry++) {
      for (let rx = 0; rx < 5; rx++) {
        if (rows[ry][rx] !== "1") continue;
        ctx.fillRect(gx + rx * cw - 1, y + ry * scale - 1, cw + 2, scale + 2);
      }
    }
  }
  ctx.fillStyle = color;
  for (let i = 0; i < s.length; i++) {
    const rows = NUMERALS[s[i]];
    if (!rows) continue;
    const gx = ox + i * advance;
    for (let ry = 0; ry < 7; ry++) {
      for (let rx = 0; rx < 5; rx++) {
        if (rows[ry][rx] !== "1") continue;
        ctx.fillRect(gx + rx * cw, y + ry * scale, Math.ceil(cw), Math.ceil(scale));
      }
    }
  }
}

export function selfCheckFaces() {
  const problems = [];
  const zero = NUMERALS["0"];
  if (zero[3][2] === "1") problems.push("the numeral zero grew a slash");
  const a = SQUARE.A;
  if (!(a[0] & (8 >> 1))) problems.push("A lost its top, so the square mask is mirrored");
  if (SQUEEZE >= 1) problems.push("the numeral squeeze does not narrow");
  return problems;
}
