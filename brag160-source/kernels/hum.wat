;; hum_low / hum_high return centihertz for the stair bed.
;; floors = max(1, span). n = the nearest living hero, clamped into the stair.
;; low = 116.00 Hz at the throne and falls as the hero stands higher.
;; high = 169.00 Hz on the same span.
(module
  (func $floors (param $span i32) (result i32)
    (if (result i32) (i32.lt_s (local.get $span) (i32.const 1))
      (then (i32.const 1))
      (else (local.get $span))))
  (func $clamped (param $near i32) (param $floors i32) (result i32)
    (local $n i32)
    (local.set $n (local.get $near))
    (if (i32.lt_s (local.get $n) (i32.const 0))
      (then (local.set $n (i32.const 0))))
    (if (i32.ge_s (local.get $n) (local.get $floors))
      (then (local.set $n (i32.sub (local.get $floors) (i32.const 1)))))
    (local.get $n))
  (func (export "hum_low") (param $near i32) (param $span i32) (result i32)
    (local $floors i32)
    (local $n i32)
    (local.set $floors (call $floors (local.get $span)))
    (local.set $n (call $clamped (local.get $near) (local.get $floors)))
    (i32.sub
      (i32.const 11600)
      (i32.div_s (i32.mul (i32.const 1800) (local.get $n)) (local.get $floors))))
  (func (export "hum_high") (param $near i32) (param $span i32) (result i32)
    (local $floors i32)
    (local $n i32)
    (local.set $floors (call $floors (local.get $span)))
    (local.set $n (call $clamped (local.get $near) (local.get $floors)))
    (i32.sub
      (i32.const 16900)
      (i32.div_s (i32.mul (i32.const 2200) (local.get $n)) (local.get $floors))))
)
