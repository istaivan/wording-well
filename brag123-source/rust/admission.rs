#![no_std]
// TECHNIQUE: exhaustive predicate — admission is independent of scoring and clocks.
#[panic_handler] fn panic(_: &core::panic::PanicInfo) -> ! { loop {} }
#[no_mangle] pub extern "C" fn admit(length:i32, age:i32, full:i32)->i32 {
    (length > 3 || age >= 2 || full != 0) as i32
}
