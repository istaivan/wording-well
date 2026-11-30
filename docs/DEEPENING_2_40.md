# Wording Well 2.40 — deferrals worked, the stair deepened, the kernel goes native

2.40 = 2.28 + (0.01 × 12). Claude Code, picking up from Codex/Astra's 2.28 (Astra's last diagnosis stands: the "Uncaught (in promise) NotSupportedError: screen.orientation" console line comes from itch.io's own fullscreen script, not this game; turning off the embed's Fullscreen Button avoids it).

| Units | Work | Deferral it answers |
|---:|---|---|
| 2 | Wager preference kept across runs; Ask no longer freezes for twos; prompt names the real longer words; staked stones wear a gold coin | 2.27: preference persistence, wager display polish |
| 1 | Completion assist ranks holes a stone can physically stop on, and longer completions | 2.10: physically reachable completion ranking |
| 2 | Thornsalt binding and Keening discipline, earned, fought, badged, flashed, voiced | 1.60–2.00: further earned recipe/talent branches with visual feedback |
| 2 | Cage, stonefall and blade wheel traps | user steering this sitting (spikes were the only trap) |
| 2 | Veteran ranks I–V with chevrons, rockers, star and a numbered rank square | user steering this sitting |
| 1 | Two diagram cards drawn from the game's tables, plus a traps card | user steering this sitting |
| 1 | Stacked bonus crest | 1.04: stacked bonus choreography |
| 1 | Native Unreal module + UBT receipt, MSVC parity | 0.50: native Unreal module / UBT receipt |

Planner cost (deferred since 1.75) and the Polyitch/Polyasset sweeps ride inside those units: they are tooling, not play.

## Wagers (2.27 deferrals)

- **Preference persists.** Ask, Collect or Stake is saved in the page store and, on the desktop build, beside the scores (`wording-well-wager-mode`); every new run and every launch starts with it. Before 2.40 every run reset to Ask.
- **No freeze for twos.** With the production speller answering each dialog as the clock would, Ask stopped the well **38.1** times per 100 drops in 2.28 (121 of 298 prompts were two-letter words). Twos now take the quiet one-drop growth hold instead: **30.6** per 100 drops, no two ever asks, and words cleared rose 669 → 702 on the same seeds (`docs/ASK_RATE_2_40.json`, `tools/ask_rate.mjs`). This is a bot measure; the "recorded play" in the deferral is still owed to a human.
- **The prompt names the opportunity:** "ROT could grow to ROTE · ROTS · TROT", from the same one-letter test the growth rule uses. The tracker says "aim for …" on each live stake.
- **Staked stones wear a gold coin** with the drops left. The real Electron wager probe checks three coins, the options text, a two that does not freeze, a three that times out at 4.15 s, and the preference surviving a new run.

## Completion ranking (2.10 deferral) and an honest negative

`reachable()` asks whether a part sliding in from some wall would stop on the hole (every square before it empty, the one past it blocked or the edge); `completionWeight()` favours longer words (a five weighs six threes) and halves-and-more an unreachable hole. Eight matched 200-drop seeds: words 1306 → 1303, mean length 2.89 → 2.89, four-plus 25.3% → 25.2%, mean longest dry stretch 7.00 → 6.88 (`docs/REACH_RANK_2_40.json`). **Neutral**: droughts are now short, so the drought-only assist rarely fires. It stays because it is physically correct.

Tried and **rejected**: offering that ranked 4+ completion outside droughts. At 15/30/50% it cut words (961 → 918/946/885) and never raised length (`docs/LONG_ASSIST_REJECTED_2_40.json`); the code was removed. Twos remain about 46–50% of bot clears. The length concern is not solved by supply; the remaining levers are reward and patience, a design call for the user.

## Thornsalt and Keening

Thornsalt (whetstone + unused salt, striking defenders, 1 bone + 1 shard): the next three blows it takes each return one point to the striker before softening. Keening (veteran banshees, 1 relic): starts with one keen, banks another every four stair steps up to one; the cry that spends it drains two more (production cadence 5,3,3,5,3,3,3,5,3). Nine real production clears now fund all nine bindings and six disciplines (ichor was the measured bottleneck: a ninth clear was needed, nothing granted). Badges, green-thorn and violet-keen pips, two new flash rows and two voices.

## Traps (Dwarf Fortress concepts; docs/INFLUENCE.md)

Each is an optional landing field; one of each may stand with spikes. **Cage** (1 bone, 1 relic): the first hero to reach the landing is held three steps — no climb, no blow back, the defenders still strike — then the cage is spent. **Stonefall** (3 bones, 1 ichor): falls once on the strongest hero, `6 + min(6, wave >> 2)`, leaving rubble. **Blade wheel** (2 bones, 1 shard): four turns, cutting every hero on the landing each step. `tools/trap_check.mjs` proves it through the production stair step; the shop, landing line and painters are probed in Electron.

## Veteran ranks

Two scars still make rank I (the old veteran). Further scars raise II/III/IV/V at 4/7/11/16, one more life each; `d.vet` stays the 0/1 blow bonus and the rank lives in `d.tier`. Each rank has its own colour (bronze, silver, gold, ember, violet): chevrons stack to three, rocker arcs appear at IV, a star at V, and a numbered square sits at the shoulder. A promotion rises as "Skeleton rises to III" with the veteran voice; the landing reads "veteran II · 4 scars, III at 7". Grain owns the ladder (`tier`, 21 parity cases).

## Diagrams

"What the stair can make" draws words → four purses → floor-marked wares → nine bindings, with gold part edges and dashed purse edges; a lit chain walks each binding. "The veteran's road" draws two falls → veteran → six disciplines (who may take each) and the rank ladder with real insignia. Both are generated from `RECIPES`, `WARES`, `DISCIPLINES` and the marks, so a new branch appears without editing the chart; `live/chart.js` fails its self-check if any recipe, part, cost, mark or discipline is missing or off the card. A traps card plays the real trap step beat by beat. All 26 cards fit or scroll at 1024×600. Muted renders: `tools/visual_shots.cjs` → `tools/_perf/shot-*.png`.

## Stacked bonus crest

When one drop lands three or more different kinds of reward (points, theme, hidden reading, vessel, parcel, wager, carved, task), the separate rises play staggered by the AssemblyScript delay job and then a gold "Stacked ×N" crest gathers them, one chip per kind.

## Planner cost (1.75 deferral)

The bot's `worth()` re-scanned the whole floor for every candidate. Only the rows and columns of the new stones can hold a hit through them, so `findWords` takes an optional line filter (the page still scans everything). Records are identical in every mode; time falls 3.6× (speller), 2.4× (planner), 2.5× (carve-aware planner) — `docs/PLANNER_COST_2_40.json`.

## Native Unreal (0.50 deferral, closed)

`ue5/WordingWell` is a Core-only runtime module whose `WwKernel.cpp` includes `c/ww_kernel.c` in place — one file for clang→wasm and MSVC/UBT. Build.bat `WordingWellEditor Win64 Development -NoUBA -MaxParallelActions=1`: 8 actions, `Result: Succeeded`, 86 s, a fresh 49,664-byte `UnrealEditor-WordingWell.dll` (`docs/UBT_RECEIPT_2_40.json`, `ue5/BUILD_RECEIPT_L3.txt`). That is L3; the editor was not opened (L4 not claimed). Separately, MSVC `/O2 /W4 /WX` builds the same kernel into a probe whose 5,614 answers all match `live/score.js` (`docs/NATIVE_KERNEL_2_40.json`), now a ship gate. `polyitch tandem` reports UBT kernel true and Electron true with no notes.

## Polyitch and Polyasset

New native jobs: Rust `thorn_back`, `keen_drain` and the ninth `bind_gain` (18 exports, 1,090 bytes), Grain `tier`, Odin `stone_fall` — each adopted only after full JS parity. **polyitch 0.1.26**: `tandem` read only `desktop/main.js`, required a literal `index.html`, looked for Source/ at the game root and wrote `\\?\` paths; fixed with three regressions (67 unit, 3 compiler, 1 pipeline tests). **polyasset 1.26.10**: `doctor` called `doa.js`/`gld.js` unreachable on a game that imports them through `'./polyasset/'+format+'.js'`; bounded computed imports now count (16 tests). Both tools' `snapshot.py` now refuse a flag-shaped label (an accidental `--help` shelf entry, the second in polyitch's history, is kept and noted). Snapshots and field notes are in place.

Assets: the badge sheet (15 cells) and flash atlas (7 rows) rebaked from the painters; SLD bank 1,485 bytes versus 3,034 PNG, QOI 974/1,750 versus PNG 1,019/2,015, DOI/TLD larger and not shipped (`docs/ASSET_BRAG_2_40.json`). Five new voices (cage, stone, blades, thorn, keen) as DOA at 17.4–22.4 dB SNR beside their WAV twins. Normal, missing, corrupt-brag and all-codecs-fail lanes pass (`docs/BRAG_RUNTIME_2_40.json`).

## Still deferred

Human-play samples of the wager rate and word length; a decision on two-letter share (reward or patience, not supply); L4 (opening the editor) for the native module; trap art beyond canvas painters (no house-format sheet yet); further disciplines for wardens/knights. No upload is claimed.
