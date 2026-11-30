# Release ownership and follow-through

Standing instruction from Doug, 2026-09-29. Applies equally to Astra/Codex, Gemini, Claude, Grok and future agents. A detached process protects a build from session loss; it does not transfer responsibility for completing the release to the user.

1. **Own the release through verification.** While the session and budget permit, keep monitoring with bounded, failure-first waits until the final verdict. Do not finish a release task merely because a detached launcher returned a PID. Reserve recovery budget before adding features; honor actual hard limits rather than promising unattended recovery that has not been implemented.
2. **Read fresh evidence before every status report.** Inspect the current attempt's status, recent log, process ownership and expected artifact paths. An old START line is not evidence that a process remains active. A failed or gone job must be reported as stopped immediately; do not continue describing it as running.
3. **Treat every version separately.** For chained releases, name each version's state: staged, verifying, packaging, failed, or verified shipped. A successor stays staged until its predecessor passes. Preserve a separate final receipt and artifact inventory for each version. Never bump or edit packaged sources during an active ship.
4. **Failed gates require diagnosis.** Capture the exact failing assertion, relevant runtime/fixture state and previous passing evidence. Correct the cause and rerun appropriate checks. Never skip a gate, lower a threshold or automatically retry until green without explaining the failure. Native stderr alone is not a verdict; use the fail-closed evaluator.
5. **Report useful progress at least every 60 seconds during active work.** Say which version, current gate, latest failure or passing result, and what happens next. List active background jobs and stop obsolete watchers. A quiet build is not necessarily stalled; use the documented liveness/heartbeat check.
6. **Only artifacts plus receipts establish shipping.** For FOTF verify itch ZIP, FULL ZIP, ARCHIVE_FULL ZIP, portable EXE and win-unpacked ZIP, all nonempty and labeled with the expected version; require successful smoke/focused/UBT/package gates and the packaged EXE's matching runtime version with failed []. A release note, version bump, PID or queued successor is insufficient.
7. **If forced to stop, leave an honest recovery handoff.** State that the task remains incomplete; record the last observation time, version, owner PID, logs/status paths, failing gate, expected missing artifacts and exact resume command. Detached automation must stop on errors and persist them. Do not claim it will repair unknown future failures or that monitoring continues after the session ends.

## Why this rule exists

The v27.02/v27.03 sequence was reported as running and then left unattended. It stopped on the v27.02 mobile roll probe, leaving neither release packaged; Doug had to discover the missing artifacts. The process launch was real, but the follow-through was incomplete. No model-specific blame or limitation is implied.

The earlier fauna gate also exposed a fixture issue: starting beside one herd member did not guarantee escape away from the entire herd. Preserve actual propulsion, pursuit and damage when controlling a fixture's heading. Close-capital benchmarks must measure camera-to-hull distance at draw time after AI/collision movement. For touch roll failures, record roll-input flags, destroyed state, cinematic/control locks, map/view mode and actual frame progression before deciding whether the input path or the fixture failed.

<!-- BROWSER-KEYS -->

## The glass keeps the keys while the match is on

While the match is on screen, pause included, swallow the browser actions that leave the game or steal the keys the match is using. Attract and title may keep the keys they use on purpose.

Space must not scroll the page and must not activate a focused button. Arrow keys, Page Up, Page Down, Home, and End must not scroll. Tab must not move focus out of the playfield. Backspace and Alt+Left must not walk history. Alt must not open the browser menu. A right-click must not open a context menu. A middle-click must not start autoscroll. The wheel over the playfield must not scroll the page.

Call preventDefault for those, and focus the playfield when play begins, so a leftover button cannot eat the first Space. The click that only exists to take focus must not also start a choice. Once the playfield holds focus and the player can see that, a click may choose.

Do not blanket-block operating-system shortcuts. Ctrl+R, F12, and Alt-Tab stay with the machine. This is a standing section. It is not a new migration rule.
