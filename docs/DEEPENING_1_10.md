# Wording Well 1.10

1.07 + (0.01 × 3): hazard presentation, stair combat feedback, and cat detailing.
No scoring, combat, parcel, dictionary, input or timer rules changed.

The fatal iron boundary now uses a canvas-painted riveted band on all four walls.
The quiet displays its remaining seconds. Red floor stones report time until the
iron line returns only while that mechanic is active; pale stones on floor or
walls report their earliest frost deadline. Urgent warnings change color at four
seconds. The readout uses the existing game clock, so pausing freezes it. A cache
avoids scanning the well on every idle frame; state revisions and clock ticks
refresh it. The small band texture is created once and reused.

Surviving stair actors now show damage, healing and mana deltas for 1.25 seconds
of game time. The observer neither mutates combat state nor awards resources.
It keeps at most three marks per actor in a WeakMap, does not flash on spawn,
does not duplicate marks while paused, and expires them when play advances.
Actors removed by a fatal hit do not retain a floating mark in this pass.

The cat retains its existing summon, pawing, frizz and dust choreography, with
four paws, tabby markings, muzzle, nose, whiskers, ear lining and a tail tip.
Meshes reuse materials and geometries by color and dimensions. This is authored
procedural detail, not a new external asset or a change to theme-word rewards.

Verification includes selfCheckEnrichment and its smoke checks entry; production
canvas text for damage, healing and mana; all four textured iron bands; real HUD
countdowns; the cat's moving paw, four legs and exit. Normal and missing-optional-
format Electron probes run muted. Existing eight wasm jobs, 4,155 detail parity
cases and six independent decoded asset hashes remain passing. The actual portable
EXE gate and five-artifact hashes are recorded by the detached release owner.

Remaining deferrals: richer floor-devil artwork, stacked bonus choreography,
expanded missions, treasure/dive voices, crafting/talents, generic Polyitch Zig
entry discovery and native Unreal. No itch upload is claimed.
