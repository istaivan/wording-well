// TECHNIQUE: saturating stem split — a carved word always leaves at least two letters for the next stone.
export fn stem(word_len: i32, run: i32) i32 {
    const room = word_len - 2;
    const cut = if (run < room) run else room;
    return if (cut < 0) 0 else cut;
}
