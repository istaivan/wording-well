/* Native parity probe: the page's c/ww_kernel.c compiled by MSVC (UBT's compiler), printing
   every answer of the probe set. tools/native_parity.mjs compares it with live/score.js. */
#include <stdio.h>
#include "../../c/ww_kernel.c"
int main(void) {
  printf("version %d\n", ww_kernel_version());
  for (int c = 0; c < 128; c++) printf("letter %d %d\n", c, ww_letter_value(c));
  for (int a = 0; a < 30; a += 3) for (int n = 2; n <= 15; n++) for (int l = 1; l <= 9; l += 4) for (int w = 0; w <= 3; w++) for (int f = 0; f <= 2; f++)
    printf("score %d %d %d %d %d %d\n", a, n, l, w, f, ww_score(a, n, l, w, f));
  for (int s = 0; s < 200; s += 7) for (int f = -1; f <= 6; f++) printf("scale %d %d %d\n", s, f, ww_scale(s, f));
  for (int h = 0; h < 12; h++) for (int l = 1; l <= 9; l += 2) printf("high %d %d %d\n", h, l, ww_high_bonus(h, l));
  for (int y = -1; y < 8; y++) for (int n = -1; n < 16; n++) printf("peel %d %d %d\n", y, n, ww_peel(y, n));
  return 0;
}
