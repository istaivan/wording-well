// The letter bag. Same string and same wrapping multiply as live/pieces.js.
const common = "EEEEEEEEAAAAAAAIIIIIOOOONNNNRRRRSSSSTTTTLLLL";
const mid = "BCDGHKMPUV";
const rare_hi = "JQXZ";
const rare_lo = "FYW";

export fn ww_draw_letter(seed: u32, level: u32, n: u32) u32 {
    var bag: [64]u8 = undefined;
    var len: usize = 0;
    for (common) |ch| {
        bag[len] = ch;
        len += 1;
    }
    for (mid) |ch| {
        bag[len] = ch;
        len += 1;
    }
    const rare = if (level > 4) rare_hi else rare_lo;
    for (rare) |ch| {
        bag[len] = ch;
        len += 1;
    }
    var s: u32 = seed;
    var ch: u8 = 'E';
    var i: u32 = 0;
    while (i <= n) : (i += 1) {
        s = s *% 1664525 +% 1013904223;
        ch = bag[s % len];
    }
    return ch;
}
