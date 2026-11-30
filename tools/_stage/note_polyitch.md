
## FIELD NOTE — Wording Well 1.36: the Zig build follows the layout detect already knew; deepen, then probe every export (polyitch 0.1.19, Claude Code)
- **The fix:** `zig.rs` detected any `zig/*.zig` (0.1.15) but built only `main`/`game` entries and bailed otherwise.
  Every top-level `zig/*.zig` with an `export fn` now builds as its own module, `pkg-zig/<stem>.wasm`; files with no
  export are helpers. Proved on a scratch copy (never on the game tree: a narrowed `--languages` build rewrites the
  shared glue). Test `named_entries_are_the_files_that_export`. Deferred since Wording Well 1.04.
- **Breadth, then depth.** 1.23 matched Riders' language count with one small job each. 1.36 distilled that sitting's
  new JS rules into the same nine modules: 19 exports, each adopted only after it answers its whole probe set like
  its twin (8,204 cases). A module that agrees on some exports and not others reports `partial n/m` and keeps the
  twin for the rest; it is not all-or-nothing.
- **Status keys collide.** A game that already reports `WAT` and `Zig` for older modules must label new modules
  distinctly (`WAT ladder`, `Zig carve`), or `Object.assign` of statuses silently overwrites one verdict.
- **Grain, measured again:** `wasm-opt -Oz --enable-tail-call --enable-bulk-memory` took 208,439 bytes to 20,774
  with every probe still passing. Write to a temp file and move it into place.
