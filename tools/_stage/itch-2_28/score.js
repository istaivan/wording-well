// JS twin of c/ww_kernel.c. polyglot.js swaps these for the wasm exports
// only after a probe set agrees.

export function letterValue(ch) {
  const c = String(ch || "").toUpperCase();
  if ("AEIOULNSTR".includes(c)) return 1;
  if (c === "D" || c === "G") return 2;
  if ("BCMP".includes(c)) return 3;
  if ("FHVWY".includes(c)) return 4;
  if (c === "K") return 5;
  if (c === "J" || c === "X") return 8;
  if (c === "Q" || c === "Z") return 10;
  return 0;
}

export function wwScore(letterSum, length, level, wordsInClear, fullLines) {
  let s = letterSum * length * level;
  if (wordsInClear >= 2) s += 25 * wordsInClear * level;
  s += 100 * fullLines * level;
  return s;
}

export function wwHighBonus(highCells, level) {
  return 10 * highCells * level;
}

// Layers peeled by one adjacent word. A longer word finishes a deeper seal.
export function wwPeel(layers, wordLen) {
  if (layers <= 0 || wordLen <= 0) return 0;
  return layers < wordLen ? layers : wordLen;
}

// Word-weight on a clear. A factor of 1 or less leaves the score alone.
export function wwScale(score, factor) {
  if (factor <= 1) return score;
  return score * factor;
}
