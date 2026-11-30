;; TECHNIQUE: arbitration by hand-written WAT — i32.div_u is the one floor every twin must match.
;; level_of: 1 + letters / per, letters and per clamped so the divide is always defined.
(module
  (func (export "level_of") (param $letters i32) (param $per i32) (result i32)
    (local $l i32)
    (local $p i32)
    (local.set $l (select (local.get $letters) (i32.const 0) (i32.gt_s (local.get $letters) (i32.const 0))))
    (local.set $p (select (local.get $per) (i32.const 1) (i32.gt_s (local.get $per) (i32.const 1))))
    (i32.add (i32.const 1) (i32.div_u (local.get $l) (local.get $p))))
)
