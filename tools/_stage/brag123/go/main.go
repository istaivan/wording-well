package main
// TECHNIQUE: bounded cyclic catalog indexing keeps every range reachable.
//export topic
func topic(round int32,count int32) int32 {
 if count<=0{return 0};if round<1{round=1};return (round-1)%count
}
func main() {}
