// TECHNIQUE: bounded stagger keeps simultaneous task and parcel awards legible.
export function delay(index:i32):i32 {
 return min(7,max(0,index))*180;
}
