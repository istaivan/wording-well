# Wording Well 1.90 — ember, reserve and vigilance

1.90 = 1.80 + (0.01 x 10): Emberedge; Saltglass; Vigilant; eleven-cell badge art and live counters; production-backed tutorial expansion; two combat voices with a new live GLD route; compiled carving spans; native combat predicates; Polyitch citation correction; Polyasset strict GLD validation.

## The stair

Emberedge binds a striking defender's whetstone and lit lamp for one bone and one relic. Three actual strikes gain one base damage, following the existing ire multiplier; idle steps and a knight's defender-breaking encounter do not spend a strike. The fourth strike is ordinary. Saltglass binds a hexer's phial and unused salt for one ichor and one shard. A bolt that empties the phial consumes one of two reserves and leaves one mana ready. Empty hexers must refill before binding. Rebinding remains refused, even after charges run out. The original gear effects and one-binding limit remain.

Vigilant is a fourth exclusive veteran discipline for one relic. It starts with one ward, regains at most one each four production stair steps, and reduces its next positive incoming blow by one. It works for striking defenders, hexers and banshees. Wards do not accumulate, elapsed time does not advance them, and dead defenders neither advance nor revive. All earlier recipes/disciplines and their prices remain. Word admission, floor/turn controls, scoring, 36 topics, opening-history journals and epoch seeding remain as shipped in 1.80.

Seven real production word clears earn the supplies and marks for all seven bindings plus bound Steadfast, Patient and Vigilant veterans. Isolated combat checks measure exact strengthened/ordinary blows, reserve consumption and no fourth reserve cast, four-step ward cadence across all three role paths, no stacking and dead-state refusal. Real shop clicks verify quotes, exclusive buttons, five-point veteran ember strikes, ward/ember/reserve counters and all eleven badge regions. Normal, missing-format, corrupt-QOI and corrupt-GLD routes pass. All 22 cards remain scrollable at 1024 x 600. Demos use actual craft/train results; no implementation/tool names were added to the glass.

## Brag passes and assets

Baseline, middle and final Polyitch/Polyasset passes leave separate logs. The full-tree baseline counts retained source sweeps repeatedly and reports C as unearned; the canonical source census, which excludes retained duplicates without deleting them, passes at the later checkpoints. Brag reports measure the actual work; no padding, extra language claim or format-only costume was added. Final generated line-count, format and budget boards precede the release freeze.

The new ember cue is an original eight-grain repeated pulse. GLD preserves every PCM sample and plays through the production AudioBuffer route: 933 bytes versus its 7,084-byte WAV twin, an 86.8% reduction with WAV as denominator. The reserve cue is an original rising figure, DOA 3,332 versus WAV 13,274, with independent SNR 20.97 dB. Existing music stays untouched. Every house voice keeps its WAV/live-tone fallback; decoder failure is isolated per voice. Muted probes measure actual 3,520/6,615-frame playback buffers and WAV fallback calls, rather than checking file existence alone.

The production painters bake a 132 x 12 strip with seven binding and four discipline badges. QOI 703, PNG 786, DOI 1,661 and TLD 8,532 bytes: QOI wins by 10.6% against PNG, and the larger candidates remain scratch. The seven adopted stills are pixel-identical to their PNG twins. Eleven DOA voices and the GLD voice retain independent decoder receipts in ASSET_RECEIPT.json. Old unused/rejected files remain preserved rather than being relabeled as new wins.

## Planner and native paths

The optional carving-aware planner compiles stationary valid word spans once per search, deduplicates shared anchors, and evaluates candidate letters against them. It still considers new carved anchors, repeated letters, wildcards, frozen/blocked cells and first-writer projection order. The live floor and shared span cache remain unchanged. Default player rules and default bot behavior are unchanged.

Matched seeds 1009/8928, 160 drops, four branches: full run records are identical before/after, including 116 words, 4.23 mean length, 72.4% four-plus share and 4.5 long theme words per run. Measured runtime falls 48.806 to 39.096 seconds (19.9%); this is a small host measurement, not a human balance or guaranteed speed claim. BALANCE_BEFORE_1_90.json and BALANCE_AFTER_1_90.json retain both records.

Polyitch 0.1.23 generically compiles the real no_std Rust source and optimizes it to 596 bytes, versus direct rustc 769. All eight exports, including ember_hit/reserve_mana, agree with their JS twins over 840 cases before adoption; NATIVE_RECEIPT_1_90.json records the hash. All 8,436 language-job parity cases, the strict Malbolge VM and C# topic hints remain active. No existing kernel ABI is changed; missing WASM still plays through JS.

## Shared tools and release

Polyitch's citation parser now refuses a banner introduced by an ordinary source string; 62 unit, three compiler and one pipeline tests pass. Polyasset's JS/Python GLD decoders now refuse unsupported versions, truncated/extra bodies, invalid indices and oversized decoded outputs, preserving valid PCM and typed-view offsets; twelve shared tests pass. Both tools have dated field notes and verified source snapshots; the game GLD decoder matches the shared copy exactly.

The existing detached owner verifies smoke, three content ZIPs, the extracted itch runtime and 42-opening cache-clear probe, Windows build, three actual portable launches including deletion of isolated opening saves, depot ZIP and all five artifact hashes/CRCs/layouts. RELEASE_1_90.json exists only after verification. Older releases stay. No upload or native Unreal/UBT compilation is claimed.

Next: more earned-resource recipe/talent branches, further bounded planner cost reduction with identical results, and the separate native Unreal module/UBT receipt. The initial recipe branches and compiled carving-span deferrals are delivered here.
