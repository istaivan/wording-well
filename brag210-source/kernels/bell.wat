;; bell_pull(milli) pulls a hero back 350 thousandths of a landing, and not below 0.
(module
  (func (export "bell_pull") (param $milli i32) (result i32)
    (if (i32.gt_s (local.get $milli) (i32.const 350))
      (then (return (i32.sub (local.get $milli) (i32.const 350)))))
    (i32.const 0)
  )
)
