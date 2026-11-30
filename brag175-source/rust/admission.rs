#![no_std]
// TECHNIQUE: exhaustive recipe match rejects unknown bindings before awarding stats.
#[no_mangle] pub extern "C" fn bind_gain(kind:i32)->i32 {
    match kind { 0 | 1 | 4 => 2, 2 | 3 => 3, _ => 0 }
}
// TECHNIQUE: a stair-step predicate keeps Patient independent of wall-clock time.
#[no_mangle] pub extern "C" fn patient_tick(ticks:i32)->i32 { (ticks >= 4) as i32 }
// TECHNIQUE: saturating ward arithmetic cannot heal a defender on a zero blow.
#[no_mangle] pub extern "C" fn ward_blow(blow:i32, charges:i32)->i32 {
    (blow - ((charges > 0 && blow > 0) as i32)).max(0)
}
// TECHNIQUE: exhaustive predicate — admission is independent of scoring and clocks.
// TECHNIQUE: growth patience — a match on (length, can-grow) gives each short word its wait in locks.
#[panic_handler] fn panic(_: &core::panic::PanicInfo) -> ! { loop {} }
#[no_mangle] pub extern "C" fn admit(length:i32, age:i32, full:i32)->i32 {
    (length > 3 || age >= 2 || full != 0) as i32
}
/// waited: locks since the word was first seen. grows: an open end takes a letter that spells longer.
#[no_mangle] pub extern "C" fn patience(length:i32, waited:i32, full:i32, grows:i32, grace:i32)->i32 {
    if full != 0 || length >= 5 { return 1; }
    let need = match (length, grows != 0) {
        (4, true) => 1,
        (4, false) => 0,
        (_, true) => grace,
        (_, false) => 1,
    };
    (waited >= need) as i32
}
/// Relics for a carved word spelled whole: one, and a second at eight letters.
#[no_mangle] pub extern "C" fn carve_pay(carved:i32, length:i32)->i32 {
    match (carved != 0, length >= 8) { (false, _) => 0, (true, false) => 1, (true, true) => 2 }
}
