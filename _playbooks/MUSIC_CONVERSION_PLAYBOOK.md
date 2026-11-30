# MUSIC CONVERSION PLAYBOOK — Stoothoff streaming-catalogue Music System

---

Related extra: · `POLYASSET_PLAYBOOK` (polyasset — extra file formats in the itch HTML zip)
Related extra: · `POLYGLOT_ITCH_PLAYBOOK` (polyitch — extra languages in the itch HTML zip)

## Release numbers and remasters (every DPS game)

Douglas P. Stoothoff. **These are two different numbers and they were being
conflated in every game.**

### The four sources of truth

| # | Path | What it gives |
|---|---|---|
| **1** | `…\SoundCloud tracks\320 for COBY` | the **catalogue serial** + full title (~1,150 base, ~59 remasters) |
| **2** | `…\Desktop\OST-JAM` | jam submissions, same filespec |
| **3** | `…\SoundCloud tracks\Enlarged for Bandcamp` | **THE RELEASE NUMBER** — it leads the art filename |
| **4** | OST-JAM track-art squares | the same, for jam releases |

Plus a fifth, and the best of all where it exists: **the oldest DPS games'
music DBs, whose release numbers and URLs were done painstakingly by hand.**
Those are ground truth. Check new work against them.

### The two numbers are NOT the same, and NOT a formula apart

```
320 for COBY          0577_Doug Stoothoff_Whimsy #1.mp3          ← serial
Enlarged for Bandcamp 04- Whimsy Number 1 - JPG.jpg              ← RELEASE 4
```

- **The CATALOGUE SERIAL** (`NNNN`, `0xxx`/`1xxx`) counts **files**, and
  includes reference material that is not Douglas's at all — `0572` is a
  10cc track; `0573` (Eärendillinwë) is where the Stoothoff catalogue
  begins. **It is a serial, not an ordinal. Never romanise it.** Show it
  as `#0949`. Romanising it produced `CMXLIX` for The Crystal Castle —
  a numeral that meant nothing about anything.
- **The RELEASE NUMBER** counts **releases**, and it is what the Roman
  numeral is for. `#0577` is release **IV**.

**They drift, so no `catalogue − N` rule is correct.** `0575 ShogunFave`
and `0576 ShogunFaveHorn` share release **03**; the observed gap runs
**570–573** across one game and down to **569** in older work. Anyone who
"fixes" this with a subtraction will be wrong on a different track than
the last person was.

> **The release number is a LOOKUP. Read it from source 3 or 4, per track.**

### How to resolve a track (mechanical, ~a minute each)

1. Take the catalogue serial from the game's DB.
2. Find that serial in **320 for COBY** → full title.
3. Find the matching **Enlarged for Bandcamp** art whose shortened hint
   matches that title (`241 - DarkForestWalk`, `01 - Earendillinwe`).
   The leading number **is** the release number.
4. **Sanity-check the gap**: `serial − release` must land in ~**569–575**.
   Outside that band the art match is a false positive, not a discovery —
   *Barozek T**rain**s* matching the art for `52 - Rain` implies a gap of
   942, which is nonsense.
5. Cross-check against a hand-done old game if the track appears in one.

**A track you cannot resolve shows its catalogue serial and NO numeral.**
An invented numeral is worse than none, and it will be copied forward.

### Remasters — A / B / C → α / β / γ

The suffix letters are **consecutive**, verified in the catalogue:

```
0643A  Ars Goetica … (Alpha Remaster)      → α
0643B  Ars Goetica … (VocalZap Beta)       → β
0757C  Supremely Poised … (Akai Gamma)     → γ
```

**Not `G` for gamma.** Every DPS game shipped `{ A:'α', B:'β', G:'γ' }`,
which can never match, because no file is ever numbered `G`. Gamma
remasters rendered as a bare `C` or vanished. Corrected in **10 shipping
copies** on 2026-08-13.

### Greek readability (house standard)

α/β/γ are small-x-height glyphs and disappear at UI size in a monospace
face. Never render one at body size. Give it:

```css
font-family: 'Segoe UI Symbol','Cambria Math','DejaVu Sans','Noto Sans Symbols 2',serif;
font-size: 1.35em;  line-height: 1;  vertical-align: -0.06em;
margin-left: .28em; font-weight: 600;
```

…and a `title=` tooltip spelling out *Alpha / Beta / Gamma remaster*, so
the letter is identifiable even where the font stack falls through.

### Display order

```
<title>  #0949  [IV]  α
 title · catalogue serial · release numeral (only if real) · remaster letter
```

**Cross-index, do not guess.** When adding or auditing a game's music DB,
match each track's catalogue serial against the `320 for COBY` filenames
and read the ordinal out of the filespec. If the filespec has no ordinal,
the track has no numeral. That check is mechanical and takes a minute; a
guessed numeral is wrong forever.

---

Polyasset does **not** replace this playbook. The 32-track Stoothoff
catalogue, the HUD, and the streaming buttons stay here. Polyasset is
for game SFX, tracker/chip modules, and house formats (DOI/DOA/TLD/GLD).
A `.mod` may get a WAV twin. `MusicManager.js` is not rewritten.

## ⛔ THE KEEP-FOREVER RULE — never delete a shipped build

**Every version ever packaged stays on disk, side by side, forever.**

Do not delete, overwrite, prune, "tidy up", "clean up", or otherwise remove a
prior version's artifacts. This covers:

- `*-itch.zip` and `*_FULL.zip` for every version ever built
- frozen reference trees (`Reference/WebSource/`, the original export folder)
- per-version `BATCH_NOTE_v*.md`
- `_playbooks/` copies carried inside a project

**Packaging is ADDITIVE.** A new version writes a NEW filename beside the old
ones. A packaging script should *refuse to overwrite* an existing zip without an
explicit `--force`, and should print the builds already on disk every run so the
history stays visible.

**Never do this:**

```bash
rm -f mygame-v*.zip && python tools/package_zips.py    # ← NO
```

`rm` from git-bash on Windows **hard-deletes and bypasses the Recycle Bin**.
There is no undo.

**Why this rule exists (2026-08-11, Riders of the Nine Planes):** an agent ran
`rm -f rider-of-the-nine-planes-v0_*.zip` before each repackage as routine
hygiene. It destroyed the shipped v0.75, v0.80 and v0.84 builds. They were
unrecoverable — not in the Recycle Bin, and not rebuildable because the source
tree had already advanced three versions past them. Douglas: *"never ever do
that again."*

If disk space is genuinely a problem, **that is a conversation, not a cleanup.**

This is the packaging half of the project-wide **additive philosophy**: the same
reason agents do not delete modules, data tables, mechanics or assets applies to
the builds those things shipped in.

---


How to add the shared **Music System** to a DPS Phaser game that lacks one. This is
the single reference the per-game `BATCH_NOTE`s assume. The system: a self-contained
`MusicManager.js` (`window.MUSIC_DATABASE`, 32 tracks) + a transparent "now playing"
HUD (5 streaming-service buttons + mute + MUSIC/SFX sliders + shuffle), driven by the
game's live phase, with all audio bundled locally.

> The music is **Douglas P. Stoothoff's own instrumental catalogue** (the user).
> Only his own, **no-vocal** tracks — never other/commercial artists. "Stoothoff" in
> a game is his copyright name, in *every* game — do NOT use it as a "has-music"
> marker; detect `MUSIC_DATABASE` / `MusicManager.js` / bundled `assets/music/*.mp3`.

## 0. Is it actually a conversion target?
Genuinely-silent game (no `assets/music` mp3s, no `MUSIC_DATABASE`) whose live tree
is real (not a template / not another artist). Games with bespoke music keep it unless
asked. Confirm the game boots first.

**Ship note (all AI styles):** bundling ~30–70 local mp3s makes the dual zip
**heavy**. After a music conversion, package **alone** and avoid stacking other
heavy work — same freeze class as the 2026-08-05 Glacier packaging freezes.
See `AGENTIC_SESSION_HYGIENE_PLAYBOOK.md`.

## 1. Source the tracklist (reuse verified entries first)
The 5 HUD buttons need **real per-service URLs**. Two sources, in order:

1. **Reuse already-converted games' DBs.** Cask, Spiracle, Life of Rixlor, Archipelago
   Zero, Kernogram, Necromilk, Faithful, Penguin, Meaty each ship a curated 32-track
   `MusicManager.js` with verified URLs + the matching `assets/music/*.mp3`. Pick a
   thematically-close game, **copy its `assets/music/` folder**, and adapt its DB. This
   is the reliable path (no fabricated URLs).
2. **New tracks from the desktop library** (`OneDrive\Desktop\OST-JAM`,
   `OneDrive\Desktop\SoundCloud tracks`): instrumental/no-vocal only. To get their
   streaming URLs, use **the metadata decoder** ↓ — do NOT hand-type or guess URLs.

### 🍞 The metadata trick — feature.fm + hearthis.at decoder (USE THIS)
`FEATURE_FM_DECODER.md` + `docs/scripts/feature_fm_decoder.py` (in the Life Of Rixlor
tree; promote a copy to root when convenient). It gets **all platform URLs at once**
without auth:
- **feature.fm smart links** — `https://ffm.to/<slug>` (slug = album name lowercased
  or a distinctive track keyword). Each service button's href is
  `https://api.ffm.to/sl/e/c/<slug>?cd=<base64>`; the base64 blob decodes to JSON with
  a `destUrl` — that's the real platform URL. No redirect-follow needed.
- **hearthis.at descriptions** — the artist posts on hearthis.at and each track's
  description text carries a **full cross-platform URL list** (Spotify/Tidal/Amazon/
  Apple/SoundCloud/Bandcamp + an ffm.to slug). The decoder scrapes these verbatim, so
  even with no usable slug you still get a clean URL table. Usernames to try:
  `doug-stoothoff`, `dougstoothoff`, `douglas-p-stoothoff`, `exedexes1`.
- Modes: `--slug <s>` (direct), `--discover "<title>"` (find slug, walks
  exedexes1.com / audio.com / hearthis.at), or paste-HTML fallback when Cloudflare
  blocks the sandbox (use Claude's WebFetch to get the page, paste into `HTML_PASTES`).

Whenever manual music-URL entry looms, **offer the decoder proactively** — the user
should not have to remember it exists.

## 2. Curate to the game's theme
32 slots: `title`, `hiscore`, `bgm01..bgm30`. Match tone (cozy/whimsical, gothic,
romantic-soft, nautical-calm, energetic…). For **soft/ambient** games, default the
music volume low and pick gentle cuts so it sits under SFX/voice.

## 3. Write `MusicManager.js`
Copy a recent one (e.g. Kernogram/Archipelago) verbatim and swap the `DB` object +
the header/theme + the global name + the bridge name. Structure:
- URL helpers `sp/sc/td/az/ap`; `DB` entries `{title, release, album, file, urls:{spotify,soundcloud,tidal,amazon,apple}}` (empty string allowed per service).
- `class MusicManager`: `play/updateUI/setVolume/toggleMute/resumeCurrent/shuffleGameplay`, `toRoman` (release → Roman numeral; an `A/B/G` suffix → Greek `α/β/γ`).
- `boot()`: instantiate `window.<Game>Music`, wire HUD controls, first-gesture unlock, `Shift+M` shuffle, and a `requestAnimationFrame` **drive loop** that reads the phase bridge → title / gameplay-shuffle / hiscore / hold-on-pause.

## 4. Bundle assets
Copy 32 mp3s into `live/assets/music/` as `titlebgm.mp3`, `hiscore.mp3`, `bgm01..30.mp3`
(short asset names; full names live only in the DB). ~230–255 MB per game.

## 5. Add the HUD + wire the bridge
- **HUD**: inline `<style>` + a `#music-hud` block in `index.html` (copy from a done
  game; re-theme colors to the game). Required IDs: `track-title`, `music-album`,
  `music-{spotify,soundcloud,tidal,amazon,apple}`, `music-shuffle`, `music-mute`,
  `music-vol`, `sfx-vol`. Load `MusicManager.js` (defer / after the game script).
- **Bridge**: expose `window.<GAME>.getState()` → `SPLASH|PLAYING|GAMEOVER|PAUSED`
  (plain-script games: a global object reading the game's flags; ES-module/Phaser
  games: derive from the active Scene key). Also `setSfxVolume(v)` (route to the
  game's SFX master — add a master gain / multiplier if none) and `unlock()` (resume
  the AudioContext). First pointer/key press calls `resumeCurrent()` + `unlock()`.

## 6. Version + verify + package
- Bump the game version (minor bump for the new subsystem) in title + kernel/version const.
- **Verify in a real browser** (Playwright + system Chrome; see `TOOLCHAIN_REGISTRY.md`):
  boots, phase→track follows state, HUD renders, a track HEADs 200, **0 console / 0 page
  errors**. `node --check` the JS. A stubbed-DOM node smoke of the DB (32 entries,
  every entry has 5 url fields, files exist, `toRoman` correct) is a good pre-check.
- Write a `BATCH_NOTE_v<ver>.md`; re-package the itch/FULL zips.

## Reference implementations
`Kernogram Smashers/live/MusicManager.js` (cyber), `Archipelago Zero/js/MusicManager.js`
(calm/nautical), `Faithful Or Fickle/live/MusicManager.js` (gothic; layered over
bespoke ambient), `Token Jam .../live/` (plain-script bridge `SQUISHGAME`).

## Field notes

- **2026-08-13 — every game is a recursion; console over GUI.** Two
  standing rules Douglas states for **both** house tools (`polyitch`,
  `polyasset`):
  **(1)** They are **agentically, recursively improved on every game they
  are used with** — the first time and all subsequent times, not only
  when something breaks. A real game finds what a fixture cannot. Expect
  a tool change per go-polyglot / go-polyasset; a sitting that shipped a
  game and left the tool folder untouched is the suspicious one.
  **(2) Console over GUI, always.** "Do not open Mixcraft / Photoshop /
  Unity / the UE editor" generalises: if a job has a command-line
  version, run that. Heavy desktop UIs eat RAM, are slow to drive, and
  push pixels instead of information. The CLI is sleek, quiet,
  low-bandwidth, and it leaves a log. Host-health rule — see this
  playbook's own RAM guidance.
  Full text: `POLYASSET_PLAYBOOK` / `POLYGLOT_ITCH_PLAYBOOK`
  §The playbook and the tool grow together · §Console over GUI.

- **2026-08-13 — two tools, one file budget.** polyitch and polyasset
  graft into the **same** runnable itch build, which has two hard-ish
  ceilings: **~1000 files** (warn at 800) and **500 MB** (warn at 400).
  polyasset is the expensive one — a naive convert writes four files per
  still, so a 200-still game is +800 files by itself. Both tools now keep
  a shared, additive ledger at `.polybudget.json` beside `index.html` and
  report the **combined** headroom, nagging early on either ceiling.
  Room is bought with `polyasset convert --pack` (all house files ride
  inside one `bundle.pax`, read back via the browser's native
  `DecompressionStream` — N files become 1), `--best` (only the format
  that wins), `--why better`, and automatic twin reuse. The PNG/WAV twin
  is never packed away or skipped. **`_ARCHIVE_FULL.zip` is not
  Kind=HTML and may blossom — it cannot hurt the `-itch.zip` or the
  `_FULL.zip`, because it is built from a different file set** — but say
  that only after verifying the overflow really sits outside the web
  root; both tools check before offering the reassurance.
  Full doctrine: `POLYASSET_PLAYBOOK` / `POLYGLOT_ITCH_PLAYBOOK`
  §Two tools, one file budget.

- **2026-08-13 — prior versions of the tools, and dating one.** The
  counterweight to "improve the tool on every game": both `polyitch` and
  `polyasset` now keep `prior versions\` exactly the way the games do
  (`tools\snapshot.py` in each). Snapshot **after** the tests pass —
  the shelf holds verified-good states — never overwrite, never delete
  one to tidy up. Without this, enough eager self-improvement in a row
  gives you *"these tools used to work great, now there's a runaway
  worsening"* with nothing to diff against.
  **Paleontology:** `POLYASSET_PLAYBOOK` `ROADMAP.md` §1 and
  `polyitch/CHANGELOG.md` are stratigraphic columns, newest layer on top.
  Every entry must say what changed **and what was wrong before it** —
  that second half is the fossil that lets a future agent *date* a tool
  it did not build, from the behaviour it observes, and pick the right
  snapshot. A layer that says only "added X" has no fossils in it. The
  same habit is worth keeping in a game's ROADMAP.
  See §Prior versions (and how to date a tool you find) in both
  playbooks.

- **2026-08-12 — we talk in JS because the frame is a web game.**
  Douglas: JS is the chat / front-foot language *because* the shipping
  frame is a browser zip. Exception: the jam says no web game, it has
  to be an EXE — then the front-foot is the native trunk. Do not invent
  a JS client to keep the loop. Doctrine:
  `POLYGLOT_ITCH_PLAYBOOK` §The peristaltic loop.

- **2026-08-13 — polyasset (extra file formats, still a browser zip).**
  Sibling of polyitch. Niche / retro / house formats (DOI, DOA, TLD, GLD)
  ride inside the Kind=HTML zip with a PNG/WAV twin. Tool:
  `D:\DPS Polyasset UE5 Tool` (`tools\polyasset.ps1`). Doctrine:
  `POLYASSET_PLAYBOOK.md`. Agents: run `suggest` and *ask* before a
  convert. Do not replace the Music System. Installs on D:\toolchains.

- **2026-08-13 — the polyasset brag-board, under the line count.** House
  convention for **every** DPS game, current and upcoming. If a game has
  had a go-polyasset, its **main `ROADMAP.md`** carries a second generated
  block **directly beneath the line-count totals** — right after
  `<!-- LINECOUNT:END -->`, between `<!-- POLYASSET:START -->` and
  `<!-- POLYASSET:END -->`. It lists the **unusual formats** actually in
  the zip, one row per extension with a leading dot (`.doa`, `.tld`,
  `.ndc`, `.dxf`, `.mdl`, …), file counts, bytes, and a sentence on **why
  each was worth making**; then what polyasset **derived rather than
  converted** (ornaments with the track and notes they quote, accents with
  coverage, 9-patches with the shrink factor), each with its honest ratio;
  then **what was dropped as brag**. Keep that last part — a board that
  only lists wins is an advertisement, one that shows what was thrown away
  is a record.
  Generated by `polyasset inventory --path <game> --write`, regenerated
  every version, **never hand-edited and never moved**, exactly like the
  line-count block above it. **Code first, then the formats** — that
  ordering is deliberate. A game that never ran polyasset gets no block at
  all rather than an empty one.
  Full doctrine: `POLYASSET_PLAYBOOK` §The brag-board ·
  `POLYGLOT_ITCH_PLAYBOOK` §Line count (every DPS game).

- **2026-08-13 — the compression menu, and making the advice outlive the
  chat.** When a build nears itch's ~1000-file / 500 MB Kind=HTML ceilings,
  room is bought **in this order**: `convert --pack` (every house file inside
  **one** `bundle.pax`, read back with the browser's native
  `DecompressionStream` — **N files become 1**, by far the biggest saving) ·
  `convert --best` (only the format that wins, ~3→1) · `--why better` (drop
  pure brag) · twin reuse (an already-shipping `.png` IS the twin — free) ·
  `--nineslice` (a UI frame at ~1% of its size) · `cycle` / `--mood`
  (animation with no new frames; a new creature from a remap) ·
  `polyasset_archive\` (outside the web root, ships in the uncapped
  `_ARCHIVE_FULL.zip`).
  **And the advice gets written down, not said.** A recommendation that lives
  only in a chat log is already lost, so `polyasset budget --path <game>
  --write` splices the ceilings and that menu into the game's **main
  `ROADMAP.md`**, between `<!-- POLYBUDGET:START/END -->`, directly under the
  brag-board — regenerated, never hand-edited. **Standing rule: any pass that
  pushes a game past 800 files or 400 MB ends with `budget --write`**, so the
  next person to open the ROADMAP gets the reminder whether or not anyone
  remembered to give it.
  Full doctrine: `POLYASSET_PLAYBOOK` §Buying room (the compression menu).

- **2026-08-15 — need vs brag.** A need run is not a brag run. Brag
  picks costumes off the shelf. Need may **invent** a file format —
  tokenization or another compression trick — drawn from stale or
  current internet (a data-scientist post or preprint examining
  something just found) or from a rare niche advantage of a strange
  existing format. Need is the sitting; better is the file verdict
  after. `--why need` is the next tool sitting (v1.16); until it
  ships, the agent researches by hand, writes spec + Python + JS +
  twin, and names the motive. Do not invent a format to have invented
  one. Full doctrine: `POLYASSET_PLAYBOOK` §Need vs brag.



## 2026-09-19 — THE MASTER MUSIC FILE (Riders v7.98): one table, every track, every URL

**Standing rule.** `D:\DPS Phaser Projects\DPS_MUSIC_MASTER.txt` (tab-separated,
one header, columns `release_no · catalogue · suffix · title · album ·
release_date · isrc · spotify · soundcloud · tidal · amazon · apple · youtube ·
bandcamp · featurefm · hearthis · musescore · sources`) is the ONE place every
DPS track's streaming links, release number and album live. **Whenever new
tracks exist that are not in it — a new release, a new jam submission, a new
game's music DB — rebuild it in the same sitting:**

    .\tools\polyasset.ps1 musicdb --path "<game>"            # harvest + write
    .\tools\polyasset.ps1 musicdb --path "<game>" --apply    # and fill live/MusicManager.js

A copy lands in the game root, in `D:\DPS Phaser Projects\`, and in `_out/`.
The game-local twin is `tools/music_master.py` in Riders.

**The reminder rule (Douglas, 2026-09-19).** When DPS music is integrated into
a game and its music database shows a lot of blankness — service buttons that
redirect to the ARTIST page rather than the track because no per-track URL
was on file, `—` albums, no release number — **ask Douglas whether he wants
the metadata fixed now**, and offer `musicdb --apply`. A button that opens the
artist profile is the fallback, not the answer; the point of the buttons is
that every one spawns for the right track. Read the coverage line the tool
prints (`spotify N/M …`) back to him.

**What the harvest learned about scraping (so the next pass starts here):**

- **The Desktop texts come first.** `MysticAdventure Texts\*.txt` hold the
  MUSIC SCHEME blocks (`song title / spotify URL / … / release number /
  album`), the Instagram post texts (`NNN : Title  released Month D, YYYY`
  + labelled links) and `bgmNN: title` / `bgmNN: url` lists — 998 labelled
  links in one read. Parse the five shapes; do not regex URLs blind.
- **hearthis.at is an open API** (`api-v2.hearthis.at/doug-stoothoff/?type=
  tracks&page=N&count=50`, 498 tracks) and every description is the same
  Instagram post text. hearthis TRUNCATES the middle of long URLs (`head…tail`)
  — but a Tidal id and an Amazon ASIN sit at the head and survive, and a
  Spotify id is exact whenever head+tail = 22 characters.
- **SoundCloud api-v2 works with the site's own client_id**, read from the
  last few `a-v2.sndcdn.com/assets/*.js` bundles (`client_id:"…"`); user
  1197917080; `linked_partitioning=1` pages 646 tracks with full descriptions
  (full URLs) and `publisher_metadata.isrc`. **ISRC is the join key** between
  SoundCloud and Apple when the title drifted.
- **iTunes Lookup is the Apple spine**: `lookup?id=1687430940&entity=album&
  limit=200&offset=N` pages the artist's albums (stop when a page adds no
  new collectionId), then `lookup?id=<collectionId>&entity=song` per album
  gives trackViewUrl, collectionName, releaseDate, isrc. ~3 s between calls.
- **oEmbed names an orphan id** (open.spotify.com/oembed, soundcloud.com/
  oembed, oembed.tidal.com) — a title for a bare URL, no auth.
- **Dead ends, recorded:** Odesli/song.link's public API answers 401
  `PUBLIC_API_ACCESS_DEPRECATED`; the song.link page's server render carries
  only the origin platform's link (the rest load client-side); Instagram's
  `web_profile_info` endpoint answers `require_login` and stays shut. The tiles
  are a different door: §2026-10-09 — Instagram tiles. MuseScore's
  search answers 403 to a plain client. Spotify's anonymous web-player
  token endpoint is blocked. Amazon has no public catalogue call — its ASINs
  come from the texts and the hearthis heads only.
- **Local ground truth beats all of it:** `D:\SoundCloud tracks\320 for COBY`
  (recursive) is `NNNN[S]_Doug Stoothoff_<title>.mp3` with ID3 TALB (album)
  — 1,012 files; `Enlarged for Bandcamp\NN - <hint>.jpg` carries release
  numbers in the art filename; OST-JAM holds the jam submissions.
- **A release number is a lookup, never a formula** — and the sanity filter
  is the gap: every honest `catalogue − release` sits in 540..600. The
  master's numbers agreed with all 23 hand-verified entries in Riders'
  table before 381 more were added; anything outside the band (six zeros
  from a "00 - …" sleeve) was rejected and reported, not written.
- **Merge by normalised title, fold jam suffixes onto the catalogue title**
  (cut at " submission for ", " hosted by", " for itch") but NEVER fold a
  versioned tail (alpha/beta remaster, acoustic, synth, draft, cover, mix…)
  onto its original — those are different tracks.
- **Bash heredocs eat backslashes here.** A regex patched through a heredoc
  turned `\b` into a literal backspace byte and matched nothing; the
  duplicate-guard silently failed twice. Patch regexes with the Edit tool or
  a script file, and `cat -A` the line when a guard "does nothing".

## Budget-aware shipping and boot labels (pointer) — 2026-09-26
See MIGRATION_BATCHING_PLAYBOOK §Budget-aware shipping (Codex/Astra reads its own usage meter via `tools/budget_gate.py`; ships through `tools/ship_detached.ps1`) and §Boot labels, the dump, and failing fast (`fotf-trace.js` § lines, `tools/_perf/boot_dump.txt`, `esm_check.mjs`; `node --check` misses ES-module errors).

## Closer to real (pointer) — 2026-09-26
See POLYASSET_PLAYBOOK §Closer to real: stills AND sounds (polyasset v1.24): `photo`/`record` for license-clean real photographs and recordings with provenance, `pbr` maps, a path-traced bake + `finish`, `master`/`radio`, `ir`/`raytrace` impulse responses (ray-traced through your own geometry), and `calls` for real animal-call voices. Offer them unprompted when the triggers there fit.

## Itch tree-shaking before media trimming (pointer) — 2026-09-26
When an itch zip nears its ceiling, run `polyasset shake` first (POLYASSET_PLAYBOOK §Asset tree-shaking): it ships only the assets the game's code can load, sets the rest aside for FULL, ARCHIVE_FULL and the EXE (nothing is deleted; the itch zip carries `itch-shake.json`), and is proven by booting the extracted itch build. FOTF v26.51: 489.8 MB to 398.6 MB with every music track kept. Never drop music unasked.

## Hull livery and running lights (pointer) — 2026-09-26
Any space game with ships: lights ON the body, all hull lettering (name, prefix, registry) ON the hull and conforming (flat / arc / band, mixed by class in the spirit of classic starship livery; never bridging gaps; omit rather than float). See MIGRATION_BATCHING_PLAYBOOK §Hull livery and running lights; FOTF reference `live/hull-conform.js`, gate `tools/probe_hull_conform.js`.


<!-- DPS:GEMINI-RELAY:2026-09-27 -->
## Gemini production relay — 2026-09-27

Gemini: read [GEMINI_PLAYBOOK.md](GEMINI_PLAYBOOK.md) before continuing this workflow.
Preserve requested music and source provenance; verify decoding with muted probes and inspect the runtime route.
Discover this host's actual tools and permissions; a chat payload is not a local execution receipt.
Follow this playbook's specific gates and current project instructions; the relay adds no waiver.

<!-- HARVEST 2026-09-29 (Castle of Fortune): sections below existed only in sibling copies; unioned so no layer is lost. -->

## 2026-09-19 — the three music-only releases (Riders 7.98, Glacier 8.17, FoF 12.21)

Same ritual in all three: `DPS_MUSIC_MASTER.txt` → `polyasset musicdb` applier →
`node --check` → version bump (+0.01 × magnitude) → all zips → electron exe → asar
payload check → sha256. Riders used the `t()` shape (126 URLs, 506 RELEASE
entries, 98 interpolated roman numerals); Glacier the object shape (72 track
links, kernel AC_VERSION 817); FoF the object shape (one Amazon fix). Public
routes only (feature.fm smart-link pages, iTunes Lookup, Spotify/SoundCloud
oEmbed, hearthis public API); no borrowed client ids, no Instagram private
endpoints, no MuseScore probing. Official SoundCloud listing waits on Douglas's
own `SOUNDCLOUD_OAUTH_TOKEN`.


<!-- DPS:GEMINI-RELAY:2026-09-27 -->
## 2026-09-19 — v12.21, music-only release from the master file

- Source of truth for every DPS track link is `D:\DPS Phaser Projects\DPS_MUSIC_MASTER.txt`
  (927 rows; also at each game root that has been reconciled). Apply with
  `polyasset musicdb --apply-object-db "live/MusicManager.js"` (object shape
  `{title, release, album, urls}`; `release` here is the DPS release NUMBER, not
  the catalogue serial — the applier matches by title first, release number only
  when unique).
- FoF result: 22 tracks, all five buttons already existed, exactly one value
  changed (bgm27 Amazon artist page → track B0FX1NQCNJ). Turn Of The Screw's
  blanks stay blank: the only ids on offer were Encomium Uxoribus's (copy-paste
  from the Cask DB, caught by Spotify oEmbed `verify_ids`). Never fill a blank
  with a link the service itself attributes to another song.
- FoF has no `az()` helper; the applier writes a plain URL string when the
  helper is undefined. Check `node --check live/MusicManager.js` after every apply.
- Release ritual for a music-only bump (+0.01 per change magnitude): stamps in
  package.json / live/index.html (title + `?v=`) / live/ffx-core.js GAME_VERSION /
  tools/package_ffx_zips.py (names + BATCH_NOTE list) / tools/build_soundtrack.py,
  BATCH_NOTE_v<ver>.md, `python tools/package_ffx_zips.py`, `python tools/build_soundtrack.py`,
  `node node_modules/electron-builder/out/cli/cli.js --win portable dir` (≈4 min),
  asar check (`@electron/asar extractFile live/ffx-core.js`), sha256 → `_out/release-v<ver>.sha256`.
- Rule (standing): whenever new DPS tracks exist, update the master first, then
  re-apply to every game DB. If a game's DB is mostly blank or its buttons land on
  artist pages, ask Douglas whether to fix the metadata before shipping.

## 2026-09-19 — v12.24, shuffle button + music/SFX sliders

- The HUD had `setVolume`/`shuffleGameplay` with no controls attached. Added
  `#music-controls` (Shuffle, ♫ range, SFX range) between the album line and the
  streaming buttons; `MusicManager.setupControls` + `shuffleNext` (never repeats
  the current bgm); one line in `ffx-game.js playSfx` multiplies by
  `window.FOF_SFX_GAIN`. Persist keys `fof_music_volume`, `fof_sfx_volume`.
- Range inputs eat arrow keys: stopPropagation on keydown/keyup inside the
  controls row, blur on pointerup, or the slider steals Orthon's controls.
- Smoke on the packaged app via CDP (`_out/smoke_controls_v12_24.mjs`, remote
  debugging port on `win-unpacked/Faithful or Fickle.exe`): controls present,
  shuffle changes track, sliders drive Audio.volume / FOF_SFX_GAIN, no exceptions.
  Restore defaults at the end so the depot's storage is clean.
- +0.01 × 3 controls → 12.24. Artefacts hashed in `_out/release-v12_24.sha256`.


Related extra: · `POLYASSET_PLAYBOOK` (polyasset — extra file formats in the itch HTML zip)


<!-- BROWSER-KEYS -->

## The glass keeps the keys while the match is on

While the match is on screen, pause included, swallow the browser actions that leave the game or steal the keys the match is using. Attract and title may keep the keys they use on purpose.

Space must not scroll the page and must not activate a focused button. Arrow keys, Page Up, Page Down, Home, and End must not scroll. Tab must not move focus out of the playfield. Backspace and Alt+Left must not walk history. Alt must not open the browser menu. A right-click must not open a context menu. A middle-click must not start autoscroll. The wheel over the playfield must not scroll the page.

Call preventDefault for those, and focus the playfield when play begins, so a leftover button cannot eat the first Space. The click that only exists to take focus must not also start a choice. Once the playfield holds focus and the player can see that, a click may choose.

Do not blanket-block operating-system shortcuts. Ctrl+R, F12, and Alt-Tab stay with the machine. This is a standing section. It is not a new migration rule.

## 2026-10-09 — Instagram tiles (the login wall is the wrong door)

Agents fail this because the first HTTP 200 has no pictures. Three doors. Two of them open.

**Stays shut.** `https://www.instagram.com/api/v1/users/web_profile_info/?username=exedexes1` answers `require_login`. Recorded 2026-09-19. Still shut on 2026-10-09. Do not retry it.

**Looks open, contains nothing.** A plain HTTP GET of `https://www.instagram.com/exedexes1/` (urllib or requests, no browser) returns HTTP 200 and a ~600 KB shell whose embedded JSON says `"pageID":"httpErrorPage"`. That body has zero `scontent` urls and zero `/p/` shortcodes. A browser-grade fetch of the same URL returns the first grid only: about a dozen `/exedexes1/p/{shortcode}/` links and CDN jpgs, and no `end_cursor`. The live grid is a peek at the newest tiles. CDN urls expire (`oe=`). Do not store them.

**One known post, plain GET.** With a shortcode in hand:

    https://www.instagram.com/p/{shortcode}/media/?size=l

Verified 2026-10-09, stock user-agent, no cookie. Status 200, final host `scontent`, body begins `FF D8` (JPEG). `size=l` is the large square. This fetches a tile you already named. It does not list the grid.

**Every tile, from the download already on disk.** Do not unzip it. Five parts, about 11 GB:

    D:\DPS Phaser Projects\Instagram Info Dump suspension 2027-03-27\exedexes1_20260327_part_1.zip
    through part_5.zip (same folder, same prefix).
    The original download also remains at D:\Instagram Info Dump suspension 2027-03-27.
    Use the Phaser Projects copy above.

- The caption index is only in part 3: `your_instagram_activity/media/posts_1.html`. 639 posts in the 2026-03-27 export.
- Each post is one `div.uiBoxWhite`. The caption is the `h2`. The tile path is `img src="media/posts/YYYYMM/<id>.jpg"`. HTML-unescape the caption.
- The jpg is often in a different part. `ZipFile.namelist()` the five zips and `ZipFile.read()` the one path. Checked: `media/posts/202308/17994657361944293.jpg` is in part 1, 196,129 bytes.
- The release numeral is painted on the tile. That August 2023 square reads **XXXVIII** in the bottom corner, under the DPS mark. Its caption is only "going through all my tracks #1-#91 from 1/24/2023 to date…". Read the image.
- Newer captions do carry the release line as text: `NNN : Title released Month D, YYYY`, the same line hearthis and SoundCloud use. A letter suffix (`239A`, `144B`) is the remaster. The digits are the release number.

**Order.** Whole catalogue: read `posts_1.html` from part 3, then pull each jpg from the part that names it. One post you already have a shortcode for: `/p/{shortcode}/media/?size=l`, and stop when the body is a JPEG.

## 2026-10-10 — SoundCloud genre and secondary tags

Formal genre and the secondary tags stay two fields. oEmbed carries neither. Bandcamp's public HTML, on the tracks checked while making canvases, returned the title only.

**One track.** The public track page embeds `window.__sc_hydration`. The item with `hydratable` `"sound"` has `data.genre` (one string) and `data.tag_list` (space-separated; a tag that contains a space is quoted; the stored text usually has no `#`, though a tag can contain one). The canvas kit's `soundcloud_meta.py` reads that. A browser fetch of the HTML is often blocked. urllib with a stock user-agent is the fetch that worked. Four canvases already had `audio/soundcloud.json` (A Brief Arrangement of Consequences, The Pause That Refreshes, A Better Thing To RAM Her With, Mind In Head). On 2026-10-10 those four agreed exactly with the listing below on genre and tag_list, so those pages were not fetched again.

**The catalogue, in four calls.** The client id is the hydration object `hydratable: "apiClient"`, field `data.id`. The same id still appears as `client_id:"…"` in a later `a-v2.sndcdn.com` bundle. A scan that stops after the first eight bundles misses it. User `1197917080`. No OAuth token.

    https://api-v2.soundcloud.com/users/1197917080/tracks?client_id=ID&limit=200&linked_partitioning=1&representation=full

Follow `next_href`, and append `client_id` when that URL dropped it. Each track object has `genre` and `tag_list`. Checked 2026-10-10: 647 tracks, every one had a genre, 614 had a tag_list.

**Columns on the master.** Appended at the end, so the original eighteen stay in order: `sc_genre`, then `sc_tags`. `sc_tags` is the raw `tag_list`. Split a tag list on spaces, and keep a quoted phrase as one tag. The same bytes were written to all three resident copies:

- `D:\DPS Phaser Projects\DPS_MUSIC_MASTER.txt`
- `D:\DPS Phaser Projects\Rider Of The Nine Planes\DPS_MUSIC_MASTER.txt`
- `D:\DPS Phaser Projects\Rider Of The Nine Planes\_out\DPS_MUSIC_MASTER.txt`

916 rows. 672 joined on `soundcloud.com/doug-stoothoff/<slug>`. Catalogue 0715, title Theory Versus Application III, had a truncated URL `https://soundcloud.com/dou` and joined because that title is unique on both sides (same track as the full permalink on the sibling row). Ephemeral (`https://soundcloud.com/d`) and Extinct (`https://soundcloud.com/dou`) did not join. Their genre cells stay blank. 241 rows have no SoundCloud URL, and those cells stay blank.

Eleven public tracks were not already rows, so they were not inserted: I'm Not Sure How To Tell My Friend I'm Imaginary; I Weird You Out For Your Own Good, You Know (Alpha Remaster for Vinyl); Wah-Wah Walk (Lyrical Alpha); Encomium Uxoribus : The Quotidian Reality Of Love; Just Your Little Hypnagogia; Your Surface Reasons Are Hilarious; Terrible Idea, You Should Do That Right Away; Spittin' Game; Ballad Of The Listless (Late Nite Remaster); Back To The Edge; I Believe You Promised Me Unpleasantness.

`Rider Of The Nine Planes\tools\music_master.py` carries `sc_genre` and `sc_tags` from the prior master through `write_master`, and copies them off an official SoundCloud track object when `SOUNDCLOUD_OAUTH_TOKEN` is set. A writer from before this date rebuilds the table from a fixed column list and drops the two columns.

**Same-pass notes for the games.**

- When one catalogue number has two audio files, use the file whose name says `Mastered with`. Mind In Head is the Clear Sky master. The Pause That Refreshes is the Aurora master. Neutral Moloch Hotel and A Brief Arrangement of Consequences are the Sunroof masters.
- OST-JAM is `C:\Users\exede\OneDrive\Desktop\OST-JAM`. A mirror is often `D:\Users\exede\Desktop\OST-JAM`. `C:\Users\exede\Desktop` does not exist.
- Open only Doug Stoothoff files numbered 0573 and higher. 0572 and below are commercial.
- A release number is still a lookup. The honest `catalogue − release` band remains 540..600. Anchors read off the filenames: release 513 is catalogue 1083, 514 is 1084, 515 is 1085, so the gap in that band is 570.
- In `MysticAdventure Texts\Lyrical #2.txt` a piece starts at an all-caps header and ends at a divider line made of `=` and `-`. The next header is a different piece.

- **2026-11-07 — vork is on D: (headless 3D/VFX, called through polyasset).** The official, unmodified
  vork renderer (Nullframe, Inc.; source-available, free during its research preview, commercial use and
  agents allowed) lives at `D:\toolchains\vork` (on PATH; retired versions in
  `D:\toolchains\vork-prior`). Call it **through polyasset**, never bare:
  `polyasset vork render | turntable | scenes | guard | status`. Every call checks GitHub for a newer vork
  and upgrades it cleanly (hash-checked, licence-gated, smoke-tested, the old tree kept), and the learnings
  from that install come back into polyasset and the playbooks. Every render is **forecast first** (time
  and RAM; a slow or "ambitiously slow even for vork" job stops for `--go`, which only the user gives) and
  runs under **gentle with the easy button** (every before -> after RAM line is repeated in chat). Use it
  for our own stills, pre-rendered sprite turntables and clips: previs, look, then final. Never ship vork
  inside a game, never run it as a render service; what we render is ours, assets keep their own terms.
  Full doctrine: `POLYASSET_PLAYBOOK` §vork · `TOOLCHAIN_REGISTRY` (vork row).

