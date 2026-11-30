// TECHNIQUE: half-open intervals preserve crossing words while removing substrings.
extern "C" __attribute__((export_name("contains")))
int contains(int start,int length,int outer,int span) {
  return span > length && outer <= start && outer + span >= start + length;
}
