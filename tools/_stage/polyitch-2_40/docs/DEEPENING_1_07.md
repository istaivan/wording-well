# Wording Well 1.07

Version arithmetic: 1.04 + (0.01 × 3). The three changes are conservative
three-letter filtering, varied resource parcels, and replenishing blessing layouts.

The floor starts with eight parcels: two each of bone, ichor, relic and shard.
Removing their letters through a word or full line pays one resource per parcel,
once per layout. Overlapping words cannot double-collect; multipliers and deep-rime
penalties do not change these small grants. Ordinary resource awards remain intact.
Spent parcels disappear from both floor and letter stamps until the next layout.

After eight clear waves anywhere on the floor or four walls, all noncentral
blessings reshuffle and parcels refill. A simultaneous word/line combo counts once;
separate chain waves count separately. A floor cascade settles on its existing
layout before shuffling. All blessing counts, the center keystone's spent state,
and the fifteen shop marks are preserved. Reserved cells include every rotated
shop-mark position, so later round turns remain safe. Shuffling has its own
deterministic state and does not consume the letter/dungeon RNG.

The resource regression uses the real filtered dictionary and production scorer:
short-word fixtures earned 20 bones, 2 ichor, 2 relics and 2 shards, then bought a
knight, banshee and hexer (earning the wick unlock through its actual floor mark).
Separate shape-only floor and wall fixtures prove awards and refill; 100 layouts
check conservation and shop-mark exclusion. Turning spent parcels does not refill
them. Browser checks exercise spent-tile hiding, shuffled mesh positions and the
live dictionary. These are deterministic fixtures, not a long-session balance study.

Existing Polyitch/Polyasset paths remain active: eight wasm jobs, 4,155 C detail
parity cases, six independent decoded asset hashes, live DOI/TLD/DOA consumers and
the WAV fallback for the warden. No extra format or kernel was added for its count.
The four parcel stamps extend the existing canvas-painted blessing system.

Release tooling now recognizes Electron Builder's normalized portable filename,
fails if that executable is missing, writes version-specific receipts, and runs a
muted actual-portable smoke with isolated saves before producing the depot ZIP.
The runtime receipt checks displayed game version, self-checks, Play and the fetched
word policy. `docs/RELEASE_1_07.json` is written only after all five artifacts verify.

Still deferred: dedicated iron-rim/quiet art, expanded missions, stacked bonus
animation, treasure/dive voices, a modeled cat, deeper part crafting/talents,
generic Polyitch Zig entry discovery, and native Unreal compilation. Existing
mechanics and prices remain; further long-word pacing changes need play evidence.
