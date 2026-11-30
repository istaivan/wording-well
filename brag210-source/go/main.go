package main
// TECHNIQUE: bounded cyclic catalog indexing keeps every range reachable.
// TECHNIQUE: a weighted modular hash picks a sentence so neighbours on the stair are not told alike.
//export topic
func topic(round int32,count int32) int32 {
 if count<=0{return 0};if round<1{round=1};return (round-1)%count
}
// Which of the four fall lines the log prints for a hero kind, its landing and the wave.
//export epitaph
func epitaph(kind int32,landing int32,wave int32) int32 {
 if kind<0{kind=0};if landing<0{landing=0};if wave<0{wave=0}
 return (kind*7+landing*3+wave)%4
}
func main() {}
