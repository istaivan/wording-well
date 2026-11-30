# PLAYTHROUGH LEARNINGS — Wording Well (`v2.46`)

- **Native `?probe=1` Hook (`window.__WW`):** Exposes `game`, `view`, `ambience`, `mascot`, `pg`, `runSelfCheck`, `redraw`, `drawShaft`, `hud`, `landings`, and `answerWordChoice` cleanly with zero game-code edits.
- **Production Lookahead Speller:** Importing `live/well.js`, `live/words.js`, `live/rules.js`, and `live/geom.js` directly inside the browser lets the pilot evaluate every wall × column × rotation against Wording Well's real 315k+ lexicon and steer falling stones smoothly with real keyboard events (`KeyA`/`KeyD`/`KeyQ`/`KeyZ`/`Space`).
- **Simultaneous Well + Stair Showcase:** Opening `[B]` pauses falling stones cleanly so viewers see Dwarf-Fortress trap placement (`Spikes`, `Cage`, `Stonefall`, `Blade wheel`) and defender recruitment (`Skeleton`, `Warden`, `Hexer`), followed by live combat ink on `#shaft` alongside 3D word spelling.
- **Original Audio Mix (`-16 LUFS`):** Built exclusively from Wording Well's own `well.wav` drone and milestone voice cues (`chime`, `treasure`, `task`, `censer`, `spike`, `blades`, `bell`, `veteran`, `carve`), respecting the Super Free AI Game Jam #1 original-audio ethos.
