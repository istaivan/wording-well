// A landing's hold. Same arithmetic as threatMark in live/stair.js.
export fn ww_threat(defenders: i32, spike: i32, censer: i32) i32 {
    var t: i32 = defenders * 2;
    if (spike > 0) t += spike;
    if (censer > 0) t += 1;
    return t;
}
