# Wording Well

Open `live/index.html` through a local server (the word list and the wasm jobs are fetched). The version is `live/version.js`.

```
python tools/build_lexicon.py
powershell -ExecutionPolicy Bypass -File tools/build_wasm.ps1
powershell -ExecutionPolicy Bypass -File tools/build_enrichment.ps1
node tools/smoke.mjs
python tools/linecount.py
python tools/package_zips.py
powershell -ExecutionPolicy Bypass -File tools/ubt_build.ps1   # native Unreal module, L3 receipt
node tools/native_parity.mjs                                 # MSVC kernel vs JS twin
npm run dist
python tools/package_steam_depot.py
```

`package_zips.py` writes the itch zip, the FULL zip, and the ARCHIVE_FULL zip. `package_steam_depot.py` writes the win-unpacked depot zip and copies the portable exe. Run the zip, then the Electron build, then the depot zip, each alone. Upload the itch zip only.

The living notes are `ROADMAP.md`.

The fail-closed release owner is `python -X utf8 tools/ship.py`; run it after
updating the line count and completing the focused probes. It also boots the
extracted itch ZIP and tests the actual portable EXE before writing its receipt.
The current enrichment account is `docs/DEEPENING_2_40.md`; touch and phone/tablet play is `docs/MOBILE_2_45.md` (gate: `npx electron tools/mobile_probe.cjs`). To compare the bounded
planner with the older bot, run `tools/balance_sampler.mjs` with `--bot planner`
or `--bot speller`, identical `--runs`/`--drops`, and separate `--json` outputs.
