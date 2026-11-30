// Shapes and the letter bag. The bag string is the Zig job's twin.

export const SHAPES = {
  I: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }],
  O: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }],
  T: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 1 }],
  L: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 }, { x: 1, y: 2 }],
  J: [{ x: 1, y: 0 }, { x: 1, y: 1 }, { x: 1, y: 2 }, { x: 0, y: 2 }],
  S: [{ x: 1, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }],
  Z: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 1 }],
  V: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }],
  Y: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }, { x: 4, y: 0 }],
};

const NAMES = Object.keys(SHAPES);

export function bagString(level) {
  const common = "EEEEEEEEAAAAAAAIIIIIOOOONNNNRRRRSSSSTTTTLLLL";
  const rare = level > 4 ? "JQXZ" : "FYW";
  return common + "BCDGHKMPUV" + rare;
}

export function stepLetter(seed, level) {
  const bag = bagString(level);
  const s = (Math.imul(seed >>> 0, 1664525) + 1013904223) >>> 0;
  return { letter: bag[s % bag.length], seed: s };
}

export function drawLetter(seed, level, n) {
  let s = seed >>> 0;
  let letter = "E";
  for (let i = 0; i <= n; i++) {
    const step = stepLetter(s, level);
    s = step.seed;
    letter = step.letter;
  }
  return { letter, seed: s };
}

export function rotateCells(cells) {
  const out = cells.map((c) => ({ x: -c.y, y: c.x, letter: c.letter, rime: c.rime | 0, devil: !!c.devil, ice: !!c.ice, carved: c.carved || "", cipher: c.cipher | 0 }));
  const minX = Math.min(...out.map((c) => c.x));
  const minY = Math.min(...out.map((c) => c.y));
  return out.map((c) => ({ x: c.x - minX, y: c.y - minY, letter: c.letter, rime: c.rime | 0, devil: !!c.devil, ice: !!c.ice, carved: c.carved || "", cipher: c.cipher | 0 }));
}

export function pullShape(rng) {
  return NAMES[Math.floor(rng() * NAMES.length)];
}
