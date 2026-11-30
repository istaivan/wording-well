// TECHNIQUE: half-open intervals preserve crossing words while removing substrings.
// TECHNIQUE: integer cross-multiplication compares a fill fraction with no division or float.
extern "C" __attribute__((export_name("contains")))
int contains(int start,int length,int outer,int span) {
  return span > length && outer <= start && outer + span >= start + length;
}
// A three-letter word off a full line and outside the theme is held as material.
extern "C" __attribute__((export_name("held")))
int held(int length,int onLine,int theme) {
  return length == 3 && !onLine && !theme;
}
// filled/all >= permille/1000, asked without a divide.
extern "C" __attribute__((export_name("crowded")))
int crowded(int filled,int all,int permille) {
  return all > 0 && filled * 1000 >= all * permille;
}
