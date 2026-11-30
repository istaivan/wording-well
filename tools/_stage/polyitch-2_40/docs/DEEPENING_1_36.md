# Wording Well 1.36

1.23 + (0.01 × 13). Thirteen items: two requested fixes, eight game deepenings, a
language sweep, an asset sweep, and two tool fixes. The well, the stair, the controls,
the shop prices and the release shape are unchanged. This sitting was done by Claude
Code, continuing from Astra's 1.23 (Astra's last prompt arrived as its 5-hour limit hit,
so nothing of it had been started).

## The two requested fixes

- **Scroll bars.** Deck cards were centred in a fixed overlay with no height cap, so How
  to play (902 px of text), The well, The tomb, How this was made and the nine demo cards
  ran off a short window with no way to read the rest. Every card, and the pause and end
  panels, now stays inside the window with a bone-coloured scroll bar. Up, Down, Page Up,
  Page Down, Home and End scroll the open card; the wheel over the dark around a card
  scrolls it too. `tools/deck_probe.cjs` walks every card at 1024×600.
- **Reset the high scores.** On The twenty, X twice (or Wipe the stone twice) wipes the
  twenty and the best score, in the page store and the desktop save, since the desktop
  merge keeps the larger of the two. One press only asks; X does nothing on other cards.
  Deeds stay.

## Longer words (the standing request)

Measured, not guessed: `tools/balance_sampler.mjs` plays the production `well.js` headless
with a bot that tries every wall, column and turn and keeps the stair stocked through the
real shop. `docs/BALANCE_1_36.json` replays 1.23's rules and 1.36's on the same seeds:

| | 1.23 | 1.36 |
|---|---:|---:|
| short clears that are not everyday words | 64.7% | 0% |
| words of five letters or more, per run | 7.8 | 20.9 |
| share of clears at five or more | 6.2% | 22.4% |
| stair survives (drops) | 236 | 244 |

What did it, in order of effect:

1. **Everyday short words.** Three- and four-letter words clear alone only when they are
   everyday English (SCOWL 35, the topic words, a hand list; `docs/LEXICON.md`). Junk
   four-letter clears had been wiping the floor before longer words could form.
2. **Held short words.** A three-letter word outside the range's theme stays as stones to
   build on. It leaves when it grows, when it lies on a full line, or once the floor is half
   full. Theme words of three letters still clear, so the cat still comes out.
3. **Growth patience.** A four-letter word that can still grow (an open end and a letter
   that spells longer) waits one stone.
4. **Carved words.** One stone in four may carry the start of a long word of the range, with
   a notch in its corner; the next stone carries the rest.
5. **The length ladder.** A four-letter word pays two bones and each letter past four one
   more; the level follows letters cleared (one level per 28). The HUD and the end screen
   show the longest word and the share that reached four letters.

Honest limits: three-letter words are still about half of all clears for this bot, because
random neighbours spell real three-letter words far more often than longer ones. A sweep
that held every three-letter word forever reached 99% four-plus, and starved the stair (runs
ended 30% sooner); the half-full valve is the measured compromise. Long words of the range's
theme (carved ones among them) are spelled about 2.4 times a run by a bot that aims for
carvings, against none in the 1.23 replay. Fewer, longer words also mean lower scores
than 1.23 for the same play (21.7k vs 38.3k mean in the sample), so the twenty are not
comparable across the versions.

## The stair

- **Remnants.** A fallen hero leaves bones, a fallen defender a broken helm, on the landing
  for four steps (a 1.10 follow-up). As a hero's remnant fades it pays one bone: the stair
  keeps its dead. That salvage, about 25 bones a run, is what pays for the longer-word
  economy.
- **Veterans.** Defenders standing on a landing where two heroes have fallen become
  veterans: two more life, one more blow, a chevron, and "veteran" on the landing line.
- **Voices.** Treasure (a parcel), task, dive (the walls step down), fall, salvage and
  veteran: synthesized by `tools/gen_voices.py`, shipped as DOA with WAV twins and live tones.
- **The red square.** A four-frame menace strip from `tools/gen_devil.py` (horns and fangs
  that grow, ember cracks at the margins, a calm centre); the letter is drawn in bone with a
  dark outline and reads at every menace. The canvas strokes remain its twin.

## Language sweep (polyitch)

1.23 gave nine extra languages one small job each. 1.36 distils this sitting's rules into
them, and the game calls them in play: Rust times growth patience, C++ holds short words and
reads the crowd line, D pays the ladder, Odin ages remnants and pays salvage, Grain ranks
veterans with an exhaustive match, hand-written WAT turns letters into levels, Zig cuts
carved stems, AssemblyScript reckons the ladder share and Go chooses each fallen hero's line.
18 exports in 9 modules; each is adopted only after its whole probe set agrees with the JS
twin (8,204 cases, `docs/LANGUAGE_RECEIPT_1_36.json`). Grain went from 208 KB to 20.7 KB
through `wasm-opt --enable-tail-call`. Malbolge still prints WORDS GROW.

## Asset sweep (polyasset)

The ratio decided each file. Menace strip: DOI 131% of the PNG (shipped, labelled brag).
Remnant strip: QOI 67% of the PNG (adopted, better; DOI 304% and TLD 734% not shipped).
Six voices: DOA about 25% of the WAV at 15.7–26.2 dB SNR (better); GLD about 100% (dropped).
The remnant PNG is baked from the page's own painter, so house file, PNG and canvas agree.
`tools/asset_receipt.py` re-decodes every house file independently (`docs/ASSET_RECEIPT.json`).
With `polyasset/` and `polyitch/` removed, the game plays on PNG, WAV and JS twins
(`tools/deepening_probe.cjs --fallback`).

## Tool fixes, each in the tool and its playbook

- **polyitch 0.1.19:** Zig builds every `zig/*.zig` with an `export fn` as its own module.
  Before, detect accepted the house layout and build only looked for main/game, so this game's
  Zig never had a tool compile (deferred since 1.04). Snapshot shelved after 63 tests passed.
- **polyasset 1.26.2:** doctor and suggest count a game's own imports of `polyasset/*.js` as
  reachable. Before, they reported three false "the glue never loads it" debts here.
- **polyasset 1.26.3:** the brag-board reads `live/version.js`. Before, it looked only in
  `live/src/screens.js`, so this board went unlabelled. A snapshot taken before that fix
  verified is kept and marked mislabeled on the tool's ROADMAP.

Not claimed: no itch upload, no native Unreal build. Still roadmap: deeper crafting, generic
discovery for the remaining hand-built backends (Rust without Cargo.toml), long-session
sampling with a smarter planner bot.
