# Wording Well 1.44

1.36 + (0.01 × 8). A pass sized at about 37/63 of 1.36's (13 × 37/63 ≈ 7.6 items), as asked, plus the
Malbolge departure the user asked for in the same breath. Structure, controls and prices unchanged.

## The cipher stone (Malbolge, departing from every prior DPS use)

Earlier DPS games, and 1.23 here, used Malbolge to print an inscription: text on a seal or a splash.
Here it decides a playable letter. A violet cipher stone (one stone in thirty from level two) hides its
letter inside one of 26 strict Malbolge programs (`tools/malbolge_cipher.py`, the same bounded strict
search as the 1.23 inscription, a fixed shuffle so a program's index does not give its letter away).
It is sealed with three layers, the same as rime. Each layer peeled beside it runs its program further in
the page's Malbolge VM, and its face shows the cell under the instruction pointer, which Malbolge
re-encrypts after executing it: the program visibly eating itself is the stone. When the last layer goes,
the program has printed, and that byte is the letter. It fits because rime was already "a letter hidden
under layers that spelling peels"; Malbolge is now what is under the layers.

The VM answers only after all 26 programs print exactly the twin table's letter in the twin's step count
(`live/cipher.js`, 1,660 steps in all; checked in node by `tools/language_check.mjs` and in the page by
`tools/deepening_probe.cjs`). Without the VM the stone plays the same letter from `live/cipher-table.js`
and shows a hashed face.

## The other seven

- Carved word spelled whole pays a relic (two at eight letters), an award line and a carve voice.
- The HUD names the carved word in play: "Carved: KITTEN. Lay the rest at the open end."
- Four deeds: Seven letters, Carved whole, A veteran, The stair keeps its dead (`docs/ACHIEVEMENTS.md`).
- A fallen veteran leaves a banner that pays a relic as it fades, not a bone.
- Rust distils the carve pay (`carve_pay`, parity-gated beside `admit` and `patience`).
- The carve voice: `tools/gen_voices.py`, DOA with WAV twin and live tone (receipt in `docs/ASSET_RECEIPT.json`).
- Topic hints list the range's longest words first, pointing at five letters and more.

Smoke, the deck probe, the deepening probe (normal and with `polyasset/` and `polyitch/` removed) and the
1.23 presentation probe pass. Shipped by `tools/ship.py`; `docs/RELEASE_1_44.json` is the artifact receipt.
