package main
// TECHNIQUE: saturating countdown prevents unsigned wrap in the parcel HUD.
// TECHNIQUE: the same saturating countdown ages a remnant; the bone pays on the step it reaches zero.
@(export)
countdown :: proc "c" (waves: i32) -> i32 {
 n := waves
 if n < 0 { n = 0 }
 if n > 8 { n = 8 }
 return 8 - n
}
REMNANT_STEPS :: 4
@(export)
remnant_left :: proc "c" (age: i32) -> i32 {
 n := age
 if n < 0 { n = 0 }
 if n > REMNANT_STEPS { n = REMNANT_STEPS }
 return REMNANT_STEPS - n
}
@(export)
salvage :: proc "c" (hero: i32, age: i32) -> i32 {
 if hero != 0 && age >= REMNANT_STEPS { return 1 }
 return 0
}
// TECHNIQUE: shift-and-clamp ladder; a stone weighs six, one more each fourth wave, at most twelve (2.40).
@(export)
stone_fall :: proc "c" (wave: i32) -> i32 {
 w := wave
 if w < 0 { w = 0 }
 extra := w >> 2
 if extra > 6 { extra = 6 }
 return 6 + extra
}
