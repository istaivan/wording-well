# Wording Well 2.45 — the well on phones and tablets

2.45 = 2.40 + (0.01 × 5): touch pad and gestures (2); layouts for portrait and landscape phones, foldables and tablets, with safe areas and 44-pixel targets (1); touch-safe buttons, deck swipe and mobile lifecycle (1); a device-matrix gate on the extracted upload (1). Asked by the user: "totally mobile compatible by all known mobile devices in 2026".

## Before (2.40, same matrix)

18 devices × 2 orientations under Chromium device emulation with real touch events:
- Every phone in landscape (11 cases) could not start a run: the title card was taller than the screen and its Enter button sat below the fold. On three of them the well was about 150 px tall.
- Portrait phones gave the well 40% of the screen (iPhone 16: 393 × 341).
- There were no touch controls at all. A tap played a zone; looking around needed a right mouse button; pausing needed Esc, and the pause panel had no Resume button.

## What changed

- **Touch pad** (`live/touch.js`, `#touchpad`). It shows on a coarse pointer, on the first real touch, or with `?touch=1`:
  - ◀ ▶ circle the walls, ▼ soft drop, ⟳ ⟲ turn, ⇄ hop, ⤓ hurry, F V tip, R turn the floor or chosen wall, B hold the stones (and open the shop drawer), ◎ view, Ⅱ pause.
  - Held buttons put their key in the same held-key set the keyboard uses, so repeat timing is identical. Single presses call the same moves and are refused in the same states (rush, pause, word choice, build).
  - Buttons are 52 px (48 px on short screens, 46/40 px under 360 px wide), never under 40 px on the smallest phones.
- **Gestures.** One finger on the well: a short tap acts like a click (choose a wall or play a zone), a drag looks around and does not move the stone. A sideways swipe turns deck cards; vertical drags still scroll them.
- **Touch-safe buttons.** Browsers can swallow the synthesized click after another gesture; the probe caught it on the word-choice dialog. Every button players touch now answers the touch release directly. The click that may follow is ignored, and mouse and keyboard still use click.
- **Layouts:**
  - Portrait up to 1100 px wide stacks the well (about 68% of the height) over a drawer. The drawer lists the next stone and the word log first, and B grows it to 62% for the shop.
  - Landscape under 560 px tall keeps a narrow side column with the same order.
  - A score and level chip sits on the well in touch mode.
  - `dvh` heights are used throughout, with safe-area insets for notches and home bars. Hit targets are at least 44 px on coarse pointers. Shop buttons wrap instead of clipping.
  - The deck has an Enter button on every card.
- **Lifecycle.** Switching apps or tabs pauses a live run. A lost WebGL context pauses the run and repaints every canvas texture when the context returns. Pause has a Resume button. Haptics (a short buzz on pad presses and word clears) are used only where the Vibration API exists; Safari has none, and nothing depends on it.
- **How to play** now describes touch play in-fiction.

## Measured (tools/mobile_probe.cjs, tools/_perf/mobile.json and mobile/*.png)

36 cases pass, with each phone and tablet in portrait and landscape:

| Group | Devices |
|---|---|
| iPhone | SE 3, 13 mini, 16, 17 Pro Max |
| Pixel | 9a, 10 Pro |
| Galaxy phones | S25, S25 Ultra, A16 |
| Galaxy foldables | Z Flip 7; Z Fold 7 cover and open |
| Other foldables | Pixel 10 Pro Fold open |
| iPad | mini, Air 11, Pro 13 |
| Android tablets | Galaxy Tab S10, Kindle Fire HD 10 |

Each case checks:
- no sideways scrolling;
- the deck arrows and Enter are on screen and at least 44 px;
- a real touch on Enter starts the run;
- the well is at least half the short side;
- all 13 pad buttons are at least 44 px and on screen (40 px top row on sub-360-px phones);
- ◀ ▶ ⟳ change the stone, comparing wall, column and shape (the probe ignores the falling row, which first hid a weak check);
- a one-finger drag turns the camera without moving the stone;
- the word-choice Stake button is reachable and a touch on it stakes;
- B opens the shop with no clipped button;
- Ⅱ pauses and Resume returns;
- ⤓ hurries the stone;
- a sideways swipe turns the deck card.

Examples of the well after the change: iPhone 16 portrait 393 × 579 (was 341), iPhone SE 3 landscape 387 × 375, iPad Air 11 portrait 820 × 802 (was 500 × 1180). The probe now runs on the extracted itch upload in `tools/ship.py`. Desktop gates (smoke, deck, wager, renderer probes) are unchanged and pass.

Probe note: in Electron 43.7, sending a device-metrics override before any page has loaded crashes the browser, and a fresh window's first load after another was destroyed is flaky. The probe loads once in one window, then emulates and reloads per device.

## What this does not prove

Emulation is Chromium. Not run on hardware here:
- Safari/WebKit (every iPhone and iPad browser), Firefox for Android and Samsung Internet;
- iOS audio unlock, the dynamic address bar against `dvh`, and landscape home-indicator insets;
- frame time on budget Android GPUs;
- foldable hinge postures and live resizing;
- screen readers.

These are listed in the ROADMAP's open roadmap.

## First ship attempt failed closed (kept on record)

The first `tools/ship.py` run for 2.45 stopped at ITCH MOBILE: all 36 cases logged Chromium's intervention "Blocked call to navigator.vibrate because user hasn't tapped on the frame". Chromium grants touch user activation on release, not press, so a buzz on a pad *press* can come before any activation; real Android Chrome logs the same error. Local runs had passed because an earlier tap had already granted activation. `buzz()` now waits for `navigator.userActivation.hasBeenActive`. The matrix then passed with no intervention logged, and the release was rerun from the start, so the zips carry the fix. No artifact from the failed attempt is a deliverable. A second run then stopped at CONTENT ZIPS: keep-forever refused to overwrite the failed attempt's three 2.45 zips. Following the 2.27 → 2.28 precedent, those zips stay untouched as an unverified 2.45 (no RELEASE_2_45.json), and the fixed build ships as **2.46 = 2.45 + (0.01 × 1)**: the haptics activation guard, with every 2.45 change carried forward.
