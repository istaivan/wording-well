// TECHNIQUE: bounded stagger keeps simultaneous task and parcel awards legible.
// TECHNIQUE: floored integer percent for a HUD row, typed i32 end to end.
export function delay(index:i32):i32 {
 return min(7,max(0,index))*180;
}
// Whole percent of words that reached four letters, for the ladder line.
export function share(part:i32, all:i32):i32 {
 if (all <= 0) return 0;
 return max(0, part) * 100 / all;
}
