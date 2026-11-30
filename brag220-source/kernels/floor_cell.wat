;; floor_cell(wall, col, inward) -> x | (z << 8), or -1 if the stone misses the floor.
;; North 0: x = col, z = inward. East 1: z = col, x = 14-inward.
;; South 2: x = 14-col, z = 14-inward. West 3: z = 14-col, x = inward.
(module
  (func (export "floor_cell") (param $wall i32) (param $col i32) (param $inward i32) (result i32)
    (if (i32.or (i32.lt_s (local.get $col) (i32.const 0)) (i32.gt_s (local.get $col) (i32.const 14)))
      (then (return (i32.const -1))))
    (if (i32.or (i32.lt_s (local.get $inward) (i32.const 0)) (i32.gt_s (local.get $inward) (i32.const 14)))
      (then (return (i32.const -1))))
    (if (i32.eq (local.get $wall) (i32.const 0))
      (then (return (i32.or (local.get $col) (i32.shl (local.get $inward) (i32.const 8))))))
    (if (i32.eq (local.get $wall) (i32.const 1))
      (then (return (i32.or
        (i32.sub (i32.const 14) (local.get $inward))
        (i32.shl (local.get $col) (i32.const 8))))))
    (if (i32.eq (local.get $wall) (i32.const 2))
      (then (return (i32.or
        (i32.sub (i32.const 14) (local.get $col))
        (i32.shl (i32.sub (i32.const 14) (local.get $inward)) (i32.const 8))))))
    (if (i32.eq (local.get $wall) (i32.const 3))
      (then (return (i32.or
        (local.get $inward)
        (i32.shl (i32.sub (i32.const 14) (local.get $col)) (i32.const 8))))))
    (i32.const -1)
  )
)
