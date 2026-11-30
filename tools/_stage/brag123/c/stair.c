/*
 * stair.c — the warden's soak and the censer's mend.
 * A new module. ww_kernel.c and its stamp stay as they are.
 * The JS twin is live/stair.js.
 */
#ifdef __cplusplus
extern "C" {
#endif

int ww_warden_soak(int dmg) {
  if (dmg <= 0) return 0;
  return dmg > 1 ? dmg - 1 : 1;
}

int ww_censer_mend(int hp, int max) {
  if (hp <= 0 || max <= 0) return hp;
  return hp >= max ? max : hp + 1;
}

int ww_can_heal(int hp, int max, int dose) {
  int n;
  if (hp <= 0 || max <= 0 || dose <= 0) return hp;
  n = hp + dose;
  return n >= max ? max : n;
}

int ww_mana_spend(int mana) {
  return mana > 0 ? mana - 1 : 0;
}

int ww_bolt_dmg(int mana, int ire) {
  if (mana <= 0) return 0;
  return ire ? 6 : 3;
}

#ifdef __cplusplus
}
#endif
