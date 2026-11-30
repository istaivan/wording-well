module missions;
// TECHNIQUE: immutable compile-time mission requirements, no runtime allocation.
// TECHNIQUE: a compile-time ladder table pays a word by its letters, not by its count.
extern(C) export int need(int kind) nothrow @nogc {
 immutable int[6] requirements=[2,1,1,3,2,3];
 if(kind<0)kind=0;if(kind>5)kind=5;return requirements[kind];
}
// One word's pay on the length ladder. kind 0 bones, 1 ichor, 2 relics.
extern(C) export int ladder(int length, int kind) nothrow @nogc {
 immutable int[3] from=[1,5,7];
 if(kind==2)return length>=from[2];
 if(kind==1)return length>=from[1];
 if(length>=5)return length-4;
 if(length==4)return 2;
 return length>=1?1:0;
}
