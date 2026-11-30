# Conforming to Valve — Steam shipping for DPS games

**v1.3 · 2026-09-09 · born on Hidden Warmth (2026 Summer Best).**

This playbook **is** the Valve-conformity rulebook. Live Steamworks
pages were fetched 2026-09-09; a dated URL dump sits in
`docs/VALVE_SEPTEMBER_2026.md` so a later sitting can re-check, not
re-invent. If this file and a blog disagree, **Valve's page wins**.
Industry notes are labelled. **Do not put this document on splash,
attract, or store copy.**

© 2026 Douglas P. Stoothoff · **Philosophy: additive only.**

**Landing pads — keep in sync:**
`D:\DPS Phaser Projects\CONFORMING_TO_VALVE_PLAYBOOK.md`
`D:\DPS Unreal Engine Projects\CONFORMING_TO_VALVE_PLAYBOOK.md`
Game copies: `<game>/_playbooks/CONFORMING_TO_VALVE_PLAYBOOK.md`

Related: `ELECTRON_CAPSTONE_FROM_JS_PLAYBOOK` (extant Phaser JS → Steam)
· `ELECTRON_DESKTOP_PLAYBOOK` · `TANDEM_WINDOWS_BUILD_UE5_PLAYBOOK`
· `SPLASH_AND_CREDITS_PLAYBOOK`
· `STEAM_PROFESSIONALISM_UPSCALE_PLAYBOOK` (itch ceilings lift; extra budget = a little more **play**, two payloads, Valve-complete only)
· `POLYASSET_PLAYBOOK` (polyasset — extra file formats in the itch HTML zip)

---

## Canonical Valve pages (do not invent a second rulebook)

- Onboarding / what you may publish: https://partner.steamgames.com/doc/gettingstarted/onboarding
- Steam Direct fee: https://partner.steamgames.com/doc/gettingstarted/appfee
- Content survey: https://partner.steamgames.com/doc/gettingstarted/contentsurvey
- Germany age ratings (mandatory): https://partner.steamgames.com/doc/gettingstarted/contentsurvey/germany
- Indonesia age ratings: https://partner.steamgames.com/doc/gettingstarted/contentsurvey/indonesia
- Store graphical assets: https://partner.steamgames.com/doc/store/assets/standard
- Capsule rules: https://partner.steamgames.com/doc/store/assets/rules
- Library assets: https://partner.steamgames.com/doc/store/assets/libraryassets
- Artwork overrides: https://partner.steamgames.com/doc/store/assets/overrides
- Accolades (quotes/awards go here, not on capsules): https://partner.steamgames.com/doc/store/page/accolades
- Extra store assets (1170px, alt text): https://partner.steamgames.com/doc/store/page/assets
- Review process (what they open): https://partner.steamgames.com/doc/store/review_process
- Release process: https://partner.steamgames.com/doc/store/releasing
- Coming soon: https://partner.steamgames.com/doc/store/coming_soon
- Release dates: https://partner.steamgames.com/doc/store/release_dates
- Release options: https://partner.steamgames.com/doc/store/types
- Trailers: https://partner.steamgames.com/doc/store/trailer
- Steam Cloud: https://partner.steamgames.com/doc/features/cloud
- Cloud Play: https://partner.steamgames.com/doc/features/cloudgaming
- Steam Input: https://partner.steamgames.com/doc/features/steam_controller
- Overlay: https://partner.steamgames.com/doc/features/overlay
- DRM (optional, Valve wrapper only): https://partner.steamgames.com/doc/features/drm
- Game soundtracks (not old DLC): https://partner.steamgames.com/doc/store/application/soundtrackapp
- SteamPipe upload: https://partner.steamgames.com/doc/sdk/uploading
- Local content server (passworded local branches, Sept 2026): https://partner.steamgames.com/doc/sdk/uploading/local_content_server
- Builds: https://partner.steamgames.com/doc/store/application/builds
- Branches / betas: https://partner.steamgames.com/doc/store/application/branches
- Deck / Machine Verified: https://partner.steamgames.com/doc/steamhardware/compat
- Deck / Machine recommendations: https://partner.steamgames.com/doc/steamhardware/recommendations
- Steam branding: https://partner.steamgames.com/doc/marketing/branding
- Discounting: https://partner.steamgames.com/doc/marketing/discounts
- Visibility: https://partner.steamgames.com/doc/marketing/visibility
- Wishlists: https://partner.steamgames.com/doc/marketing/wishlist
- Steam Next Fest: https://partner.steamgames.com/doc/marketing/upcoming_events/nextfest
- Creator sale pages (adhoc banned 2026-07-09): https://partner.steamgames.com/doc/store/promo/creatorpages

---

## The one sentence

> **Steam gets an unpacked 64-bit Windows folder of the same `live/`
> Electron wrap, file saves under `%APPDATA%` for Auto-Cloud, a default
> controller config that can reach every verb, capsules that are only
> title plus art, gameplay screenshots and a gameplay-first trailer,
> an honest AI and age survey, and no Steamworks SDK until there is a
> real AppID.**

The itch zip and the jam portable exe stay. Steam is not a fork of the
game. It is floor 3 configured so Valve's store, library, overlay,
Deck/Machine review, and Cloud can accept it.

---

## The release sequence (this is the law)

Valve's own order. Do not skip steps. Store checklist must be in review
**before** you can submit the build.

https://partner.steamgames.com/doc/store/releasing
https://partner.steamgames.com/doc/store/review_process
https://partner.steamgames.com/doc/gettingstarted/onboarding

```
1. Steamworks onboarding
   digital paperwork · tax/bank (name must match) · $100 Direct fee
2. AppID exists. Still no steam_appid.txt = 480.
3. First titles: 30-day clock starts at fee payment.
4. Fill store checklist (capsules, ≥5 gameplay shots, trailer,
   copy, tags, sysreq, survey/IARC including Germany, price).
5. Mark store presence ready for review.
   Typical 3–5 business days. Submit ≥ 7 business days before
   you want the page live.
6. Valve marks the page Ready for release.
7. Post as Coming Soon. Clock: ≥ 14 days live.
   Inside 14 days of the shown date the date is locked unless
   you write Valve.
8. Upload the near-final build to a passworded beta branch.
   Soak. Then set default in App Admin (cannot auto-set default
   from the uploader).
9. Mark build ready for review (only after store is in/after review).
   Typical 3–5 business days. Plan ≥ 7. They launch it.
10. Both checklists approved.
11. You press Release App → Publish Now → Release Now.
    Approved titles do not auto-ship.
12. After that you may patch freely. First review is the gate.
13. Compat review (Deck / Machine) is a separate queue. Request it
    only after a standard build review has passed. Results
    auto-publish in ~one week if you do nothing. Does not block
    Steam release.
```

Permissions required to post Coming Soon or Release App:
**Publish app changes to Steam** and **Manage pricing and discounts**.

---

## What Valve will reject (content)

From Steamworks onboarding. Do not ship:

1. Hate speech
2. Nude or sexually explicit images of real people
3. Adult content that isn't labelled and age-gated
4. Libel
5. Content you do not own or have adequate rights to
6. Content that violates the law where it will be available
7. Patently offensive / shock content
8. Exploitation of children
9. Malware / unexpected harm to the PC
10. Credential or financial theft
11. Video not related to a shipped Steam product
12. Non-interactive 360 VR video
13. Crypto / NFT / blockchain-issuance apps
14. Advertising-based business models
15. Content payment processors will refuse (certain adult-only)

Hidden Warmth is a general-audience science-fantasy action game with
cartoon combat and no user accounts. That is the survey. Adult-only
sexual content requires **both** store and build in the queue before
the page can be marked ready — we are not that.

---

## What Valve's reviewers bounce (store, then build)

These are the checks on `doc/store/review_process`. A sitting that
"has capsules" still fails if it fails these.

**Store presence**

- Page may only show features and content that **ship at launch**.
  Incomplete or "coming later" screenshots, trailers, and feature
  bullets come out, or the description must say they are not out yet.
- Capsules must include a **readable product title or logo**.
- Screenshots **only gameplay**. No concept art, pre-rendered
  cinematics, awards, marketing copy, or written descriptions.
  Splash crops are marketing copy. They bounce.
- Description is detailed and coherent. **No links to other websites**
  in that section.

**Product build**

- Must **start** on every OS listed on the store page.
- Every store-page feature is in **this** build.
- In-game purchases go through **Steam Wallet** only (we have none).
- A crash on first start is the usual indie failure.

You should submit a near-final build. You may keep updating during and
after review.

---

## The Steam artifact is not the portable exe

| Who | What they get |
|---|---|
| itch / jam | `hidden-warmth-vX_YY-win64.exe` (electron-builder **portable**) |
| Steam depot | `dist-desktop/win-unpacked/` (electron-builder **dir**) |

Steam installs. A self-extracting portable is a launcher. Launchers
fail Deck/Machine Verified unless they are fully pad-navigable. Valve
**recommends against launchers**. Do not upload the portable as the
depot.

```
npm run dist          # portable (jam)
npm run dist:steam    # --win dir  → win-unpacked
```

`ELECTRON_DESKTOP_PLAYBOOK` already said this; Hidden Warmth v0.11
makes the dir target a first-class script.

### The fourth zip: `<slug>-vX_YY-win-unpacked.zip` (every EXE build)

**Standing rule, every DPS game, current and future (Douglas, 2026-09-22):**
whenever a sitting builds the Windows EXE, it also zips
`dist-desktop/win-unpacked/` into the **game root**, beside the other three:

| # | Zip | Who it is for |
|---|---|---|
| 1 | `<slug>-vX_YY-itch.zip` | itch Kind=HTML (lean) |
| 2 | `<slug>-vX_YY_FULL.zip` | dual-path source of record |
| 3 | `<slug>-vX_YY_ARCHIVE_FULL.zip` | everything, uncapped |
| 4 | **`<slug>-vX_YY-win-unpacked.zip`** | **the Steam depot, ready to upload** |

Plus the portable `<slug>-vX_YY-win64.exe` for jams and direct download.

- The archive's single root folder is `win-unpacked/`, so extracting it
  reproduces exactly what `ContentRoot` in `depot_build.vdf` points at. That
  makes it a clean SteamPipe upload with no re-zipping by hand.
- Build it **after** `npm run dist` finishes, **alone** (session hygiene: zips,
  electron-builder and UBT never overlap).
- Verify it before calling it shipped: the exe is present, `resources/app.asar`
  is present, and the version inside the asar's `package.json` matches `VERSION`.
- KEEP-FOREVER like every other ship zip. First instance: Flight of the
  Flightless v25.00 (`FlightOfTheFlightless_v25_00_win-unpacked.zip`, pre-rule
  name). From v25.60 on the house name above.
- Reference tool: `Penguin Game BU-GD Game 2026-04-10/tools/package_steam_depot.py`
  (copy per game; it reads the version and slug, writes the zip, verifies it).

---

## Saves = files, not only localStorage

Steam Cloud (Auto-Cloud or ISteamRemoteStorage) syncs **files**.
`localStorage` inside Chromium is not a Cloud path.
https://partner.steamgames.com/doc/features/cloud

Desktop writes JSON under:

```
%APPDATA%\Hidden Warmth\saves\register.json
%APPDATA%\Hidden Warmth\saves\scores.json
%APPDATA%\Hidden Warmth\saves\run.json
%APPDATA%\Hidden Warmth\saves\options.json
```

Each write is **atomic**: `.tmp` + `fsync` + previous file rotated to
`.bak`. Load tries the main file, then `.bak`. Steam Auto-Cloud syncs
`*.json` (not `.tmp` / `.bak`).

Steamworks Auto-Cloud (once the AppID exists):

- Root: `WinAppDataRoaming`
- Path: `Hidden Warmth/saves`
- Pattern: `*.json`
- **Do not** cloud graphics/resolution settings. We do not store those
  in the save files.

Web/itch keeps the localStorage fallback. Same schema.

**Crash-safe Windows (v0.21, this playbook requires it):** a
Steam/Electron build must not look frozen or eat the last descent.
Boot overlay on first paint, Windows taskbar progress, flush the run
on quit, HUD heartbeat `SAVED` / `saved Ns ago`. Deck Verified will
treat a black window as a hang. Implementation:
`ELECTRON_DESKTOP_PLAYBOOK` §Crash-safe Windows.

Steam Client **2026-09-01**: shutdown **waits for cloud sync** of the
game that just exited. Atomic fsync + quit flush is the game-side half
of that client change.

**Cloud Play / GeForce NOW** (`doc/features/cloudgaming`): each session
may be a new VM. No Steam Cloud (or equivalent) → players lose saves.
Opt-in is a partner-site checkbox after the Cloud Gaming addendum.
Hidden Warmth's Auto-Cloud path is what makes that checkbox honest.

---

## Controller (Deck / Machine Verified)

https://partner.steamgames.com/doc/steamhardware/compat
https://partner.steamgames.com/doc/steamhardware/recommendations

Default config must reach **all** content with **no in-game toggle**.
Players must not flip a setting to enable the pad.

Hidden Warmth Standard Gamepad (Steam Input gamepad emulation works
on this without steamworks.js):

| Verb | Keyboard | Pad (Xbox / Deck / Steam Controller) |
|---|---|---|
| Ride | A/D, arrows | Left stick / D-pad |
| Jump / confirm | W, Space, Enter | A |
| Charge | Z, J | B |
| Wake hearth | X, K | X |
| Map | M | Y |
| Pause | P, Esc | Start |
| Next splash | X | RB |
| Heat-scan | Tab | LB |

On-screen glyphs follow **last input**. Keyboard last → keyboard
hints. Pad last → `(A) (B) (X) (Y)`. Keyboard glyphs must **not**
show when a pad is the active device. That is the Deck glyph rule
without the Steam Input glyph API. After AppID, prefer the Steam Input
API so glyphs match Deck vs Xbox vs Steam Controller automatically.

No character-naming, so no on-screen keyboard is required. If a later
game asks for a save name or lobby name, it **must** call
`ShowGamepadTextInput` / `ShowFloatingGamepadTextInput` or ship a
pad-only text entry, or Verified becomes Playable.

`steam/input/actions.vdf` is the In-Game Actions file to upload in
Steamworks when the AppID exists. Until then, Steam's default Xbox
template plus this table is the partner-site default config.

**Hardware badges, 2026.** Valve tests Steam Deck, Steam Machine, and
other SteamOS devices.

- Deck Verified **implies** Steam Machine Verified.
- Machine floor: **30 fps at 1080p**, same pad rules. No display/text
  test (TV size varies). Machine is ~6× Deck.
- Steam Frame is **standalone VR** (90 fps VR / 30 fps 2D at 1280×720).
  Hidden Warmth is not VR. **Do not claim Frame.**
- Compat review does not block Steam release. You may request it for
  an unreleased title **after** a standard build review. Results
  auto-publish in about a week if you take no action. You cannot hide
  the game from the Deck/Machine store.

Verified vs Playable vs Unsupported: missing default pad, wrong
glyphs, a launcher, or a "Linux/GPU unsupported" dialog drops you to
Playable. Proton/middleware holes drop you to Unsupported. We have no
anti-cheat and no extra launcher on the depot.

---

## Overlay, instance, privileges

- Single instance (`requestSingleInstanceLock`). Second launch focuses
  the first window.
- `requestedExecutionLevel: asInvoker`. Never require Administrator.
- `nodeIntegration: false`, `sandbox: true`, `contextIsolation: true`.
- Fullscreen is Chromium `setFullScreen`, not exclusive DirectX. Overlay
  can inject.
- F12 / DevTools only when unpackaged.
- No crash of the Steam overlay by disabling GPU or using a foreign
  DRM wrapper. We do **not** wrap the exe in Steam DRM until Valve's
  wrapper is applied from Steamworks on a real AppID
  (https://partner.steamgames.com/doc/features/drm). Optional; Auto-Cloud
  games often skip it.

**Do not ship `steam_appid.txt` containing `480` (SpaceWar).** That
makes Steam treat the build as someone else's game. Leave AppID blank
until Steamworks issues one; then write it beside the exe *and* in
the SteamPipe VDF.

Steamworks SDK / `steamworks.js` is **not** wired until that AppID
exists. Overlay still works for many Electron titles without it;
achievements, Rich Presence, and official Steam Input runtime init
wait for the ID. SDK **1.65** (July 2026) adds Machine / Frame /
Steam Controller detect APIs — still AppID-gated.

---

## Resolution, text, Proton

- Internal render 1280×720, **letterboxed** in the window (Deck 1280×800
  preferred, 1280×720 accepted). Do not stretch.
- HUD type is ≥ 13px at 1280×720 (Deck **minimum 9px** at 1280×800;
  Valve **recommends 12px**).
- Default config is 60fps-capable 2D canvas. Deck Verified floor is
  **30 fps @ 800p**; Machine Verified is **30 fps @ 1080p**.
- No "Linux/GPU unsupported" dialogs. Proton runs the Windows build.
- No extra launcher on the depot.

---

## Store presence (capsules, shots, trailer)

https://partner.steamgames.com/doc/store/assets/rules
https://partner.steamgames.com/doc/store/assets/standard
https://partner.steamgames.com/doc/store/trailer

Capsule rules (in force since 2022-09-01, still current). Base
capsules may contain **game artwork, the game name, and an official
subtitle only**.

- No review scores (Steam or press)
- No award names, symbols, or logos
- No discount marketing ("On Sale", "90% off")
- No other products, sequels, or franchise ads
- No miscellaneous text, jam badges, "wishlist now"
- Library Capsule: logo (subtitle ok). No other text.
- Library Hero: **no words at all**
- Library Logo: wordmark (+ optional mark) on transparency only
- All capsules: PG-13 art, readable name, correct pixel size

Quotes, scores, and awards go in **Store Page Accolades**, not on
capsules. https://partner.steamgames.com/doc/store/page/accolades

Time-limited extra text (update / event) is **Artwork Override** only:
≤ one month, **localized** into every language the game supports, and
only to describe new content. Do not bake that into the base set.

Do **not** put Valve, Steam, or Steam Deck logos on our capsules
except where branding guidelines allow an "Available on Steam" badge
in *our* marketing **off-store**. Store capsules are not that place.
https://partner.steamgames.com/doc/marketing/branding

Required uploads (August 2024 sizes; old 1× sizes refused):

| Asset | Size | Words |
|---|---|---|
| Header capsule | 920×430 | title + art (Daily Deal uses this) |
| Small capsule | 462×174 | logo nearly fills; must read at 120×45 |
| Main capsule | 1232×706 | title + art |
| Vertical capsule | 748×896 | title + art |
| Screenshots | ≥ 1920×1080, 16:9, **≥ 5** | **gameplay**, HUD on; mark **≥ 4** all-ages |
| Page background | 1438×810 | optional, ambient |
| Library capsule | 600×900 | title + art |
| Library hero | 3840×1240 PNG | **no words** |
| Library logo | 1280×720 PNG | wordmark, transparent |
| Library header | 920×430 | title + art |
| Client icon | 32×32 | no words |

Generate capsules from `tools/steam_capsules.py`. They live in
`steam/assets/`.

**Screenshots.** Valve: exclusively gameplay. HUD on is helpful.
Menus only if they are a unique component. Mark ≥ 4 "suitable for all
ages" (no gore, violence, suggestive themes) or hover/front-page
slots skip you. **Hidden Warmth's current four files are splash
crops. They will bounce. Replace with ≥ 5 in-game 1920×1080 shots
before Mark as ready for review.**

**Trailer is required to release.** First trailer is **Gameplay**
(player view, HUD on). Spec: ≤ 1920×1080, 30/29.97 or 60/59.94 fps,
5000+ kbps, H.264 + AAC preferred, `.mp4` / `.mov` / `.wmv`. Stereo
audio. 16:9 preferred. Cannot hit Release App while a trailer is
encoding. Steam auto-cuts a 6-second **microtrailer** from the first
visible video (six 1-second slices) — put real play in the first
seconds. Custom poster must be a **frame from the video**, 1920×1080,
avoid text. First two trailers sit above screenshots.

Industry (not Valve law, matches Valve's "gameplay trailers first"):
no logo intro; gameplay in the first ~10 seconds.

**About-this-game extra images** (`doc/store/page/assets`): 1170px
wide recommended, PNG/JPG/GIF/WEBP/MP4/WEBM, animations ≤ 12 s, alt
text required. Not a substitute for the five gameplay screenshots.

---

## Store copy (what the page may say)

Partner-site fields, drafted in `steam/STORE_COPY.md`:

- Short description ≤ 300 characters
- Full description: detailed, coherent, **no off-site links**
- Feature bullets: only verbs the **current build** has
- Tags: first tag is the genre. "Metroidvania" is a tag. Naming
  another product on a capsule is not.
- System requirements: every listed OS must actually launch
- Coming-soon blurb: same as short description

Credits on the Steam page stay the short dry template
(`SPLASH_AND_CREDITS_PLAYBOOK`). Provenance and influence lists stay
in `docs/`. Do not write a second Steam essay on glass.

---

## Content survey, AI, age ratings

https://partner.steamgames.com/doc/gettingstarted/contentsurvey
https://partner.steamgames.com/doc/gettingstarted/contentsurvey/germany

Draft answers live in `steam/CONTENT_SURVEY.md`. Not legal advice.
Complete IARC inside Steamworks; do **not** print a guessed PEGI/ESRB
string on a capsule.

**Germany** has a mandatory age-rating path. **Indonesia** has its
own. Fill both when the AppID exists.

**Generative AI (Valve rewrite 2026-01-17, still current).** Two
buckets:

1. **Pre-generated** — content that ships and players consume (art,
   audio, narrative, localisation, store/marketing art).
2. **Live-generated** — content produced during play. Needs guardrails.

Disclose player-facing generated content. Do **not** disclose
efficiency tools (Copilot-class code assist, meeting transcripts).
Valve: "Efficiency gains through the use of these tools is not the
focus of this section."

Hidden Warmth: **pre-generated visuals** (sprites, tiles, splash, key
art generated then edited). Music is original (Douglas P. Stoothoff).
No generated voice. No runtime generator. Paste the survey paragraph
from `CONTENT_SURVEY.md` into Steamworks. It will appear on the store
page as "AI Generated Content Disclosure." **Never put that paragraph
on splash.**

Lying on the survey is how games get taken down for rights issues.
A 2025–2026 market note that disclosed titles get fewer reviews is
not a reason to lie.

---

## First-title calendar, money, events

- **$100 USD** Steam Direct fee per app; returned after **$1,000**
  adjusted gross. https://partner.steamgames.com/doc/gettingstarted/appfee
- Tax/bank identity must match the legal name. Verification 2–7 days;
  watch email for extra documents.
- First titles: **30 days after the fee** **and** **14 days Coming Soon**.
- You pick the date. Valve does not ship you. **Release App** is the
  button.
- Inside 14 days of the shown date, you cannot change it without
  contacting Valve (upcoming-releases lists have started).
- Launch discount optional. Valve suggests **10–15%**, min 7 / max 14
  days, cap **40%**. https://partner.steamgames.com/doc/marketing/discounts
- You **cannot raise price** within 30 days of release.
- **Ad-hoc** Developer / Publisher / Franchise sale pages ("Studio's
  July Sale") are **not** allowed as of **2026-07-09 10:00 PT**. Use
  the Developer & Publisher homepage. One calendar-year sale page
  remains. https://partner.steamgames.com/doc/store/promo/creatorpages
- Steam Next Fest: a title may appear **once** and needs a **public
  demo**. October 2026 edition is on the calendar.
  https://partner.steamgames.com/doc/marketing/upcoming_events/nextfest

---

## SteamPipe (when the AppID exists)

1. Fill `steam/app_build.vdf` and `steam/depot_build.vdf` with the real
   AppID / DepotID.
2. ContentRoot = `dist-desktop/win-unpacked`
3. `steamcmd +login … +run_app_build steam/app_build.vdf`
4. Set the build live on a **passworded** beta branch first. Soak, then
   default. You **cannot** auto-set default live from the uploader;
   do it in App Admin. Post-release default updates need mobile/SMS
   auth. https://partner.steamgames.com/doc/store/application/builds
5. Newly created **local** SteamPipe branches (Local Content Server)
   must be password-protected as of September 2026.
   https://partner.steamgames.com/doc/sdk/uploading/local_content_server
6. Enable Auto-Cloud on `WinAppDataRoaming / Hidden Warmth/saves / *.json`.
7. Upload `steam/input/actions.vdf` as the default Steam Input config.
8. Upload `steam/assets/` capsules. Hero has no words.
9. Place `steam_appid.txt` (one line, the real AppID) next to
   `Hidden Warmth.exe` **only** for local testing outside the Steam
   client. Never `480`.

---

## How a sitting conforms (agent / human)

1. Read this playbook. Do not invent a second Steam.
2. Run `python tools/valve_check.py`. FAIL is a real debt.
3. Depot is `win-unpacked`. Portable stays jam.
4. Saves are files, atomic, Auto-Cloud path, no gfx in those files.
5. Boot is a bar, not a black window.
6. Pad reaches every verb on the default config. Glyphs follow last input.
7. Capsules: title + art. Hero: no words.
8. Screenshots: ≥ 5 **gameplay** 1920×1080, ≥ 4 all-ages. Splash crops
   do not count.
9. Trailer: required, Gameplay category, HUD on, first seconds are play.
10. Store copy: no off-site links, no unshipped features, no other
    products on capsules. Credits stay short and dry.
11. Content survey: IARC + Germany + Indonesia + AI buckets. AI text
    in Steamworks, not on splash.
12. No `steam_appid.txt` = 480. No SDK until a real AppID.
13. Sequence: store review → Coming Soon ≥ 14 days → build review →
    you press Release App. First titles also wait 30 days after the fee.
14. After build review: request Deck/Machine compat. Do not claim Frame.

KEEP-FOREVER: never overwrite a prior zip or exe to "tidy Steam."

---

## Hidden Warmth remaining Valve debt

Already aligned: unpacked depot, Auto-Cloud path, atomic saves, boot
progress, Standard Gamepad + last-input glyphs, no admin, no SpaceWar
480, capsule **sizes**, hero has no words, short dry credits, AI
survey **draft**.

Still Valve-blocking or Valve-risky:

1. Screenshots are splash crops, and there are four. Need ≥ 5 in-game
   1920×1080, HUD on, ≥ 4 marked all-ages.
2. No trailer. Required to release.
3. No real AppID → no SteamPipe, no Auto-Cloud checkbox, no default
   controller upload, no compat-review request, no Coming Soon.
4. Germany / Indonesia age-rating fields are unfilled (no AppID).
5. Store copy must not promise features the current build lacks.

---

## Soundtrack app (not classic DLC)

https://partner.steamgames.com/doc/store/application/soundtrackapp

If the user asks for a "soundtrack DLC" on Steam, Valve's product is a
**soundtrack app** associated with the game — created from the parent
landing page under **Associated Packages, DLC, Demos, And Tools**.
Do **not** create Downloadable Content for an album.

Why: anyone can buy it (DLC requires the game); it downloads without
the game; files land in Steam Music, not the game install; the store
can surface it as a soundtrack; revenue still counts toward the parent
for revenue-share.

Minimum: album cover, one MP3 depot (zip upload is enough), metadata
(artist, track titles). Best: a second **optional high-quality**
depot (FLAC/WAV in a `FLAC` subdirectory) — only when lossless
masters exist. Do not transcode mp3 → fake FLAC.

Steam Music **play order is the filename** (`01 - Title.mp3`, leading
zero if ≥ 10 tracks). ID3 still supplies track / title / artist /
album. Unique track numbers across discs.

Release: associated soundtrack + **released** parent → ship as soon as
the soundtrack's store and content are approved. Stand-alone
soundtrack (no parent on Steam) still needs 14 days Coming Soon.

Hidden Warmth kit: `steam/soundtrack/`. Human steps after the game
AppID: game `ROADMAP.md` §Soundtrack DLC after you are on Steam.
Do not invent AppIDs. Do not put the OST in the game depot.

---

## Checklist (Hidden Warmth v0.11+)

- [x] Unpacked 64-bit Windows dir target
- [x] Portable exe still produced (jam), not used as the depot
- [x] Saves as files under `%APPDATA%\Hidden Warmth\saves`
- [x] Auto-Cloud path documented; no gfx settings in those files
- [x] Atomic fsync + `.bak`; boot progress + taskbar; quit flush; SAVED HUD (v0.21)
- [x] Standard Gamepad reaches every verb; glyphs follow last input
- [x] IGA file ready to upload
- [x] Letterboxed 1280×720; no stretch on 16:10 Deck
- [x] Single instance; asInvoker; no admin
- [x] No steam_appid 480
- [x] Capsules generated; hero has no words
- [x] Store copy + content survey answers in `steam/`
- [x] Privacy: no telemetry, no ads, no accounts
- [x] AI survey draft (pre-generated visuals, no live gen) in CONTENT_SURVEY
- [ ] Real AppID (Steamworks onboarding — human). First titles: 30-day fee wait.
- [ ] steamworks.js + achievements (after AppID)
- [ ] Trailer (required; gameplay first, HUD on)
- [ ] ≥ 5 **gameplay** 1920×1080 screenshots; ≥ 4 marked all-ages (splash crops do not count)
- [ ] Coming-soon page live 14 days
- [ ] Store presence review, then build review, then Release App
- [ ] Deck / Machine compat request (after build review). Do not claim Frame.
- [ ] Soundtrack app (after game AppID): associated soundtrack, not DLC.
      Zip `hidden-warmth-v0_34-soundtrack-mp3.zip`. See ROADMAP.

`tools/valve_check.py` reprints the tree half of this. Partner-site
half is human.

---

## Field notes

- **2026-09-09 (Hidden Warmth v0.11):** First sitting that treated
  Steam as a conforming target, not a later marketing idea. Electron
  43 + builder 26. Portable stays the jam download. Depot is
  `win-unpacked`. Gamepad is HTML5 Standard mapping so Steam Input
  emulation works before an AppID. File saves exist so Auto-Cloud is
  a partner-site checkbox, not a rewrite.
- **2026-09-09 (Hidden Warmth v0.21):** Windows/Steam depot gets crash-safe
  emphasis. Boot bar + taskbar progress so the exe never looks hung.
  Atomic disk saves with `.bak` so a crash cannot eat `run.json`. Quit
  flushes. HUD shows last-saved. Web overlay stays lighter. CONFORMING
  TO VALVE includes this; a black window fails Deck hang-detection in
  spirit even if the survey is clean.
- **2026-09-09 (scrape → v1.2):** Live Steamworks docs folded **into
  this playbook** as the release sequence, reviewer bounce list,
  trailer/screenshot law, AI/Germany survey, first-title calendar,
  Machine Verified, cloud-sync-on-quit, and "how a sitting conforms."
  Dated URL dump remains `docs/VALVE_SEPTEMBER_2026.md`. Valve's page
  wins if a blog disagrees.
- **2026-09-09 (Hidden Warmth v0.30):** Named (J)ourney files are
  Auto-Cloud files too: `journeys.json` + `journey-*.json` beside
  `run.json` under `%APPDATA%\<Product>\saves`. Quit flush must write
  them. Depot is still `dist-desktop/win-unpacked/`, **not** the
  portable. After the v0.26 music drop that unpacked folder **lags**
  `live/` until a named `npm run dist:steam` sitting. Do not upload an
  old unpacked tree and call it 0.30. Agent accents for that sitting:
  `TANDEM_WINDOWS_BUILD_UE5_PLAYBOOK` v1.1.
- **2026-09-09 (itch vs SteamPipe):** Kind=HTML remains 1,000 files /
  500 MB / 200 MB per file. SteamPipe does not. Cloud `FileWrite` is
  100 MB per call; you set the per-user quota in App Admin. Do not
  starve the depot of catalogue music because itch HTML would choke.
  `ELECTRON_CAPSTONE_FROM_JS_PLAYBOOK` v1.1.
- **2026-09-09 (Hidden Warmth v0.34 · soundtrack app):** Album is a
  Valve **soundtrack app**, not classic DLC. Kit in
  `steam/soundtrack/`. Copy never re-encode. Filenames `01`–`14`.
  Zip-upload path first; steamcmd VDFs stay AppID 0. FLAC deferred
  until lossless masters exist. Human post-AppID steps live in the
  game ROADMAP. v1.3.

*Append a dated field note. Do not rewrite history.*

- **2026-08-13 — polyasset (extra file formats, still a browser zip).**
  Sibling of polyitch. Niche / retro / house formats (DOI, DOA, TLD, GLD)
  ride inside the Kind=HTML zip with a PNG/WAV twin. Tool:
  `D:\DPS Polyasset UE5 Tool` (`tools\polyasset.ps1`). Doctrine:
  `POLYASSET_PLAYBOOK.md`. Agents: run `suggest` and *ask* before a
  convert. Do not replace the Music System. Installs on D:\toolchains.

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

- **2026-09-22 — the fourth zip.** Every Windows EXE build also writes
  `<slug>-vX_YY-win-unpacked.zip` (root folder `win-unpacked/`) to the game
  root: the Steam depot, ready for a clean upload. Full rule:
  `CONFORMING_TO_VALVE_PLAYBOOK` §The fourth zip.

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
Verify the actual packaged EXE, its version and runtime asset/backend loading; retain every required artifact tier.
Discover this host's actual tools and permissions; a chat payload is not a local execution receipt.
Follow this playbook's specific gates and current project instructions; the relay adds no waiver.

<!-- BROWSER-KEYS -->

## The glass keeps the keys while the match is on

While the match is on screen, pause included, swallow the browser actions that leave the game or steal the keys the match is using. Attract and title may keep the keys they use on purpose.

Space must not scroll the page and must not activate a focused button. Arrow keys, Page Up, Page Down, Home, and End must not scroll. Tab must not move focus out of the playfield. Backspace and Alt+Left must not walk history. Alt must not open the browser menu. A right-click must not open a context menu. A middle-click must not start autoscroll. The wheel over the playfield must not scroll the page.

Call preventDefault for those, and focus the playfield when play begins, so a leftover button cannot eat the first Space. The click that only exists to take focus must not also start a choice. Once the playfield holds focus and the player can see that, a click may choose.

Do not blanket-block operating-system shortcuts. Ctrl+R, F12, and Alt-Tab stay with the machine. This is a standing section. It is not a new migration rule.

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

