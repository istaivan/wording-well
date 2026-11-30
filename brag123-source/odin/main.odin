package main
// TECHNIQUE: saturating countdown prevents unsigned wrap in the parcel HUD.
@(export)
countdown :: proc "c" (waves: i32) -> i32 {
 n := waves
 if n < 0 { n = 0 }
 if n > 8 { n = 8 }
 return 8 - n
}
