# Wording Well 1.75 — Lampmail, Patient, and carved continuations

1.75 = 1.68 + (0.01 × 7). Seven units, versus eight in the preceding pass,
implements the requested roughly 90% increment: Lampmail; Patient; eight-cell
craftwork art and counters; the updated tutorial animation; carved-word planning;
Polyitch census traversal; Polyasset decoder allocation reduction.

## The stair

**Lampmail** binds mail and a lit lamp for one bone and one ichor. It adds two
lamp uses, so a freshly equipped lamp softens four blows instead of two. The
existing lamp effect, floor marks and one-binding limit apply. Banshees refuse
this recipe because their damage path does not use the lamp's protection.
The fifth blow pays ordinary damage; a spent lamp cannot be rebound.

**Patient** is a third exclusive veteran discipline, costing one relic. A living
defender mends one life every four stair steps, capped at its maximum; it never
revives the dead. The countdown advances through production `stepTomb`, not
elapsed time or rendering, so pause does not advance it. Patient may coexist
with a binding, and the landing names the remaining steps. Rust's new
`patient_tick` predicate and expanded recipe match have JS twins and parity suites.

Tests buy every recipe, including Lampmail, and train a bound Patient veteran
using only resources and marks earned from real production clears. Combat checks
measure four protected blows and the ordinary fifth, the first three unhealed
steps, the fourth-step mend, full-health capping and refusal to revive. Browser
probes click the actual shop and inspect those counters and all eight badge blits.

The 96×12 sheet is baked from the production binding/discipline painters. PNG is
608 bytes and QOI 486, a 20.1% size reduction with identical RGBA. Larger DOI/TLD
candidates remain in scratch. Existing seven-still/ten-voice independent decoder
receipts remain active. The veteran attract animation now includes Patient's
before/after values obtained through real training and four stair steps; the tomb
and attract copy teach both additions. Twenty-two cards retain their scrolling.

## Carved-word planning

`--carve-aware` rewards placements that advance a known carved word already on
the floor. It considers forward horizontal/vertical spans, repeated-letter
anchors, blank stones and newly placed letters; plugs, sealed/pinned letters,
wrong letters and edges block the candidate. A completed carving earns a larger
hint. The helper is pure; production `commit` still decides what clears.
The default planner and actual spelling rules remain unchanged.

Same seeds 1009/8928, four branches, 160-drop cap, identical shopkeeper/rules:

| Measure | Baseline | Carving-aware |
|---|---:|---:|
| Words | 137 | 116 |
| Mean length | 4.14 | 4.23 |
| Four-plus share | 70.1% | 72.4% |
| Five-plus share | 37.9% | 41.5% |
| Long theme words/run | 3.5 | 4.5 |
| Runtime | 13.0 s | 43.1 s |

Both runs reach the cap. This small bot comparison improves its targeted measure
while reducing total clears and adding cost; the option stays explicit. It uses
no wider beam or hidden future piece. Baseline is `BALANCE_BEAM4_1_68.json` and
the new receipt is `BALANCE_CARVES_1_75.json`; neither is a human-play claim.

## Sweeps

Polyitch **0.1.22** prunes excluded trees during `WalkDir` traversal instead of
descending into them and rejecting their files afterwards. Paths remain relative
to the surveyed root; source/tooling classification and the citation gate are
unchanged. All 61 unit tests, three compiler tests and the pipeline test pass.
The freshly compiled Rust module is adopted only after export parity.

Polyasset **1.26.6** replaces the QOI decoder's nested tuple cache with one
256-byte typed table. Each decoded pixel updates that table without allocating
a new four-element array. Pixel semantics and strict malformed-stream refusal
remain unchanged. Indexed-color round trips, corrupt inputs, independent hashes
and actual normal/missing/corrupt-art browser playback verify the change. All ten
shared tests pass; the game and tool decoder copies match byte for byte.
Both tools retain verified source snapshots and field notes.

## Release and next work

The existing detached ship owner freezes sources and verifies smoke, the three
content ZIPs, the extracted itch runtime, Windows packaging, the actual silent
portable runtime, the depot ZIP and five artifact hashes/layouts/CRCs. The final
receipt is `RELEASE_1_75.json`; older artifacts remain untouched.

Further recipe/talent branches, less expensive carved-word planning and native
Unreal compilation remain roadmap work. This pass delivers the requested smaller
increment without claiming an itch upload or a native module.
