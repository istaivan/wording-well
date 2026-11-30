/*
 * ww_kernel.c — Wording Well scoring kernel. One file, two compilers:
 *   clang --target=wasm32  -> live/polyitch/pkg-clang/ww_kernel.wasm
 *   (UE5 twin is the next gate; this file is the source it will compile)
 * The JS twin is live/score.js. tools/smoke.mjs probes them.
 *
 * Freestanding: no libc. Integer arithmetic only.
 *
 * ww_score        letterSum * length * level, plus a multi-word bonus and a full-line bonus
 * ww_scale        apply one word's weight. factor <= 1 leaves the score alone
 * ww_high_bonus   stones cleared far from the low edge
 * ww_peel         how many rime layers one adjacent word strips
 * ww_letter_value the stone's worth
 *
 * The stamp stays 50. ww_scale is a new export on the same stamp.
 */
#ifdef __cplusplus
extern "C" {
#endif

int ww_kernel_version(void) { return 50; }

int ww_letter_value(int ch) {
  if (ch >= 'a' && ch <= 'z') ch -= 32;
  switch (ch) {
    case 'A': case 'E': case 'I': case 'O': case 'U':
    case 'L': case 'N': case 'S': case 'T': case 'R':
      return 1;
    case 'D': case 'G':
      return 2;
    case 'B': case 'C': case 'M': case 'P':
      return 3;
    case 'F': case 'H': case 'V': case 'W': case 'Y':
      return 4;
    case 'K':
      return 5;
    case 'J': case 'X':
      return 8;
    case 'Q': case 'Z':
      return 10;
    default:
      return 0;
  }
}

int ww_score(int letterSum, int length, int level, int wordsInClear, int fullLines) {
  int s = letterSum * length * level;
  if (wordsInClear >= 2) s += 25 * wordsInClear * level;
  s += 100 * fullLines * level;
  return s;
}

int ww_scale(int score, int factor) {
  if (factor <= 1) return score;
  return score * factor;
}

int ww_high_bonus(int highCells, int level) {
  return 10 * highCells * level;
}

int ww_peel(int layers, int wordLen) {
  if (layers <= 0 || wordLen <= 0) return 0;
  return layers < wordLen ? layers : wordLen;
}

#ifdef __cplusplus
}
#endif
