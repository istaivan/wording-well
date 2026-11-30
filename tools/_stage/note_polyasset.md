
## FIELD NOTE — Wording Well 1.36: the game's own loader is a graft; QOI wins on sparse strips (polyasset 1.26.2, Claude Code)
- **False debt removed.** Doctor's honesty check and `suggest` only trusted `polyasset_glue.js`. A game that imports
  `./polyasset/doi.js` itself (Wording Well's `house-art.js`, `arcade.js`) was told three decoders were unreachable
  and that it had no graft, while a browser probe decoded DOI, TLD, QOI and DOA at play sites.
  `paths.game_loader_text()` now reads the game's own scripts; a decoder named nowhere is still flagged.
- **Let the ratio decide, per still.** A dense 256x64 menace strip: DOI 131% of the PNG (shipped, labelled brag).
  A sparse 96x8 remnant strip: QOI 67% of the PNG (adopted, better), DOI 304% and TLD 734% (not shipped).
  Six synthesized voices: DOA ~25% of the WAV at 15.7–26.2 dB SNR (better); GLD ~100% (dropped as brag).
- **Bake the twin from the runtime painter.** The remnant strip's PNG is drawn by the page's own `paintRemnant`
  in an Electron bake step, so the house file, the PNG and the canvas fallback are the same art by construction.
