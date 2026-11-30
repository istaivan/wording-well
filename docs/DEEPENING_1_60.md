# Wording Well 1.60 — bound parts and a planning sampler

1.60 = 1.52 + (0.01 × 8): graveplate; wickglass; truthful shop quotes and aimed
binding feedback; badge art and codec selection; an animated binding tutorial;
bounded next-stone planning; generic Rust discovery and compiler optimization;
the shared asset audit correction. Existing controls, spelling rules, shop prices,
36 topics, cipher programs, score reset and archaic/Old English supplements stay.

## Equipment grows into two bindings

A striking defender wearing mail and a whetstone can take **graveplate** for
two bones and one relic: two more current/max life and one more edge. Banshees
and hexers cannot take it because their attacks do not use the striking edge.
A hexer with a lit lamp can take **wickglass** for one ichor and one shard:
maximum mana rises from four to six, filled once; later ordinary phials refill
the larger capacity. Both parts' existing floor marks must have been scored.
Each defender bears one binding, and equipped parts keep their existing effects.
The displayed quote and the purchase share one refusal path; invalid aims,
closed marks, missing parts, repeat bindings and an empty purse spend nothing.

The landing line names the binding; its badge is drawn beside the actual defender.
The new attract demonstration obtains its before/after numbers from production
equipment and binding functions. The tomb card explains the costs and commands.
The short credits template remains intact.

The crafting self-check measures a harder blow through `stepTomb` and a larger
refill through `buyWare`. A second smoke check clears QUARTZES over the real floor
marks, then buys, equips and binds both defenders using only awarded supplies.
The browser probe clicks the actual shop buttons and checks stats, repeat-button
state, landing text and changed stair pixels, with and without optional formats.

## A bounded planner, with a fair comparison

`node tools/balance_sampler.mjs --bot planner --runs 6 --drops 400 --json ...`
branches four promising placements, resolves each through production `commit`,
then aims the visible next stone. It does not inspect a third stone. Branches own
their random stream, grids, bank and short-word identity/wait state. A smoke check
asserts planning leaves the live game unchanged, including its next random draw.
The CLI checkpoints each completed run and writes progress every 25 drops.

Same six seeds, same current rules, same shopkeeper and a 400-drop cap:

| Measure | Existing speller | Planner |
|---|---:|---:|
| Words cleared | 593 | 652 |
| Mean word length | 3.64 | 3.90 |
| Four-plus share | 41.5% | 59.4% |
| Five-plus share | 20.4% | 26.4% |
| Mean drops survived | 261.7 | 272.3 |
| Long theme words/run | 2.2 | 2.0 |
| Runtime | 12.6 s | 194.7 s |

Evidence: `BALANCE_SPELLER.json` and `BALANCE_PLANNER.json`. This is a different
measurement bot, not a gameplay balance change or a promise about human play.
All runs ended from stones at the rim. The planner is deliberately bounded and
still approximates the next move with the existing evaluator; carved theme hits
did not improve. More planner breadth is not assumed to be worth its cost.

## Sweeps that serve the game

Rust's new `bind_gain` export rejects unknown recipe ids and pays the two binding
gains. Its JS twin and exhaustive recipe-id suite remain the fallback. The roster
still has 18 authored languages; no language-count increase is claimed.

Polyitch **0.1.20** now detects and freshly compiles exported `#![no_std]` files
in `rust/` without requiring Cargo or wasm-bindgen. Helpers are excluded; Cargo
projects retain their existing path. The isolated four-backend sweep proved that
D, Odin and Grain already discover this game's named sources, so that part of the
old deferral needed evidence rather than another implementation. Grain's generic
output initially measured 208,439 bytes: its backend now invokes the optimizer
with its producer-specific tail-call feature, including sibling artifacts.
Final export parity and compiler receipts are in `GENERIC_LANGUAGE_RECEIPT_1_60.json`.
The shared tool's 60 unit tests, three language build tests and pipeline test pass.
Brag reads one canonical source census via `tools/brag_census.py`; the root scan
also sees retained `polyitch-pass` and `brag123-source` copies and falsely triples
the C volume. The canonical census passes without changing its citation gate.

Polyasset **1.26.4** distinguishes actual literal imports/script sources from
decoder names inside comments or quoted help text. Static detection remains an
audit aid: computed imports and real runtime adoption still need a page probe.
Its nine regression tests pass; tool changes and field notes are also kept in
the resident tools, with verified source snapshots on their prior-version shelves.

The 24×12 badge sheet is baked from the production canvas painter. QOI is 166 bytes,
PNG 299, DOI 1,189 and TLD 1,564. QOI ships (44.5% smaller); the larger candidates
stay in scratch. Independent Python RGBA decoding and the actual JS decoder agree
pixel for pixel. Seven stills and ten voices now have decoder receipts. Existing
larger DOI/TLD showcases stay honestly labeled as brag rather than size wins.

## Release and remaining work

`tools/ship.py` owns the fail-closed release: smoke, streaming content ZIPs,
an actual browser boot of the extracted itch archive, Windows build,
the actual silent portable runtime, depot ZIP, then CRC/layout/version/hash checks.
`RELEASE_1_60.json` is written only when all four ZIPs and the EXE verify. Sources
are frozen during packaging; previous releases remain on disk.

Further recipes and talent choices, broader planner search, and the separate
native Unreal module remain open. The old generic Rust/D/Odin/Grain discovery
deferral is closed by this pass's fresh compiler and parity evidence. No upload
to itch or native Unreal compilation is claimed.
