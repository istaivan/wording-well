/* Presentation twin of live/detail.js; no score/combat state. */
int ww_meter(int value, int max, int width) {
    if (width < 0) width = 0;
    if (width > 256) width = 256;
    if (max <= 0) return 0;
    if (value < 0) value = 0;
    if (value > max) value = max;
    return (int)(((long long)value * width) / max);
}
int ww_pulse(int tick, int period) {
    if (period < 2) period = 2;
    if (period > 4096) period = 4096;
    int t = (tick % period + period) % period;
    int near = t < period - t ? t : period - t;
    return near * 2000 / period;
}
