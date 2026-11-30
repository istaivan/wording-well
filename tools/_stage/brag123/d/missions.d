module missions;
// TECHNIQUE: immutable compile-time mission requirements, no runtime allocation.
extern(C) export int need(int kind) nothrow @nogc {
 immutable int[6] requirements=[2,1,1,3,2,3];
 if(kind<0)kind=0;if(kind>5)kind=5;return requirements[kind];
}
