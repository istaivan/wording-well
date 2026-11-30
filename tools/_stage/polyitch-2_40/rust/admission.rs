#![no_std]
// TECHNIQUE: half-unit multiplier encodes the existing alternate-letter award without integer rounding drift.
#[no_mangle] pub extern "C" fn chance_factor(used:f64)->f64 {if used>0.0 {2.0+if used<4.0 {used}else{4.0}}else{0.0}}
// TECHNIQUE: floating threshold matching preserves all seeded hidden-count boundaries.
#[no_mangle] pub extern "C" fn chance_count(roll:f64)->i32 {if roll<0.65 {1}else if roll<0.9 {2}else if roll<0.98 {3}else{4}}
// TECHNIQUE: widening before subtraction preserves the entire signed counter domain.
#[no_mangle] pub extern "C" fn drought(drops:i32,last:i32)->f64 {let gap=drops as f64-last as f64;if gap>0.0 {gap}else{0.0}}
// TECHNIQUE: absolute float endpoint prevents a final-frame subtraction rounding leak.
#[no_mangle] pub extern "C" fn reveal_alive(clock:f64,start:f64)->i32 {(clock>=start && clock<start+0.9) as i32}
// TECHNIQUE: capped semitone arithmetic leaves synthesis and playback with the existing JS voice.
#[no_mangle] pub extern "C" fn ding_steps(used:f64)->f64 {if used.is_nan(){f64::NAN}else{(if used<6.0 {used}else{6.0})*2.0}}
// TECHNIQUE: exhaustive recipe match rejects unknown bindings before awarding stats.
#[no_mangle] pub extern "C" fn bind_gain(kind:i32)->i32 {
    match kind { 0 | 1 | 4 | 6 | 7 => 2, 2 | 3 | 5 | 8 => 3, _ => 0 }
}
// TECHNIQUE: a returned point exists only for a real blow on a charged Thornsalt (2.40).
#[no_mangle] pub extern "C" fn thorn_back(blow:i32,charges:i32)->i32 {(charges>0 && blow>0) as i32}
// TECHNIQUE: saturating cry arithmetic; a banked keen adds two without a negative drain (2.40).
#[no_mangle] pub extern "C" fn keen_drain(drain:i32,banked:i32)->i32 {drain.max(0)+if banked>0 {2}else{0}}
// TECHNIQUE: lethal-hit predicate separates charged survival from ordinary salt.
#[no_mangle] pub extern "C" fn last_stand(hp:i32,blow:i32,charges:i32)->i32 {(charges>0 && blow>0 && hp-blow<=0) as i32}
// TECHNIQUE: bounded recovery never increases a veteran beyond its phial capacity.
#[no_mangle] pub extern "C" fn study_mana(mana:i32,max:i32)->i32 {max.max(0).min(mana.max(0)+1)}
// TECHNIQUE: integer frame selection makes the visible flash share the JS clock.
#[no_mangle] pub extern "C" fn flash_frame(age:i32,duration:i32,frames:i32)->i32 {(frames-1).max(0).min(age.max(0)*frames.max(1)/duration.max(1))}
// TECHNIQUE: positive-hit saturation spends an ember only on an actual strike.
#[no_mangle] pub extern "C" fn ember_hit(blow:i32,charges:i32)->i32 {
    blow.max(0)+(charges>0 && blow>0) as i32
}
// TECHNIQUE: an empty-phial predicate keeps reserve consumption in the combat path.
#[no_mangle] pub extern "C" fn reserve_mana(mana:i32,reserve:i32)->i32 {
    (mana==0 && reserve>0) as i32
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
