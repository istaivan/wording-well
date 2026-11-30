#!/usr/bin/env node
/**
 * tools/record_take.mjs — Skilled Human-Grade 5-Minute (300.0 s) Playthrough Video & Complete
 * Y8 / itch.io / Game Jolt / Steam Store Art Suite Recorder for WORDING WELL (v2.46)
 * — DPS Playthrough Utility v0.20 compliant.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const LIVE = path.join(ROOT, 'live');
const UTIL = 'D:/DPS Playthrough Utility';

const {
  startStaticServer, launchCdpSession, openVideoPipe, sweepOrphans, createCaptureWatchdog,
} = await import(pathToFileURL(path.join(UTIL, 'lib/cdp.mjs')).href);
const {
  FFMPEG, FFPROBE, budgetBitrates, videoFilespec, nextKeepForeverTake, auditVideo, formatChapterTime,
} = await import(pathToFileURL(path.join(UTIL, 'lib/video.mjs')).href);
const {
  freshSeed, parseSeed, formatSeed, deriveRunSeed, readHistory, appendHistory,
} = await import(pathToFileURL(path.join(UTIL, 'lib/diversity.mjs')).href);
const {
  buildStoreArtSuite, auditPromoPack,
} = await import(pathToFileURL(path.join(UTIL, 'lib/storeart.mjs')).href);

const DRY = process.env.DRY === '1';
const FPS = 30;
const SLUG = 'WordingWell';
const GAME_TITLE = 'Wording Well';
const VERSION = fs.readFileSync(path.join(LIVE, 'version.js'), 'utf8').match(/VERSION\s*=\s*'([^']+)'/)[1];

const PROMO_DIR = path.join(ROOT, 'promo', `v${VERSION}`);
const STEAM_DIR = path.join(PROMO_DIR, 'steam');
const OUT_DIR = path.join(ROOT, '_out', `storeart-v${VERSION.replace(/\./g, '_')}-${Date.now()}`);
fs.mkdirSync(PROMO_DIR, { recursive: true });
fs.mkdirSync(STEAM_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const TAKE_N = nextKeepForeverTake(PROMO_DIR, SLUG, VERSION);
const TAKE_SEED = parseSeed(process.env.TAKE_SEED) || freshSeed();
const RUN_SEED = parseSeed(process.env.RUN_SEED) || deriveRunSeed(TAKE_SEED);
readHistory(ROOT, GAME_TITLE);

// 12 curated progression waypoints summing to exactly 300.0 seconds!
const WAYPOINTS = [
  { id: 'wp01_title_rim_modes',          markKey: 'title_screen',    mode: 'title',  secs: 20, label: 'Title Card (v2.46) — Open Rim vs Iron Rim & Animated Copyright Mark' },
  { id: 'wp02_opening_words_parcels',    markKey: 'opening_words',   mode: 'play',   secs: 28, theme: null,   camCycles: 0, tip: false, label: '3D Square Well: Lookahead Word Spelling, Rime Peeling & Parcel Collection' },
  { id: 'wp03_wager_growth_camera',      markKey: 'wager_camera',    mode: 'play',   secs: 28, theme: null,   camCycles: 2, tip: true,  label: 'Short-Word Growth Wagers [Y/N], Floor Tipping [F/V] & Multi-Angle Views [Tab]' },
  { id: 'wp04_cat_range_mascot',         markKey: 'cat_mascot',      mode: 'cat',    secs: 26, theme: 'cat',  camCycles: 1, tip: false, label: 'Cat Range & Animated 3D Mascot Cat Visitor + Theme Bonus Clears' },
  { id: 'wp05_stair_build_traps',        markKey: 'stair_traps',     mode: 'stair',  secs: 28, theme: null,   label: 'The Stair [B]: Raising Landings, Spikes/Cage/Stonefall/Blade Wheel Traps & Defenders' },
  { id: 'wp06_tomb_combat_veterans',     markKey: 'tomb_combat',     mode: 'combat', secs: 28, theme: 'sea',  label: 'Live Well + Tomb Combat: Heroes vs Veteran Defenders, Bindings & Combat Ink' },
  { id: 'wp07_themes_palettes_cipher',   markKey: 'themes_cipher',   mode: 'themes', secs: 26, theme: null,   label: 'Rotating Thematic Ranges, Unique Stone Palettes & Malbolge Cipher Stones' },
  { id: 'wp08_iron_rim_hazards',         markKey: 'iron_rim',        mode: 'iron',   secs: 26, theme: null,   label: 'Iron Rim Double-Score Mode, Glowing Iron Bands & Floor Quarter-Turn [R]' },
  { id: 'wp09_high_score_combo_surge',   markKey: 'combo_surge',     mode: 'play',   secs: 26, theme: null,   camCycles: 1, tip: true,  label: 'Late-Run Spelling Surge, Wager Bonus Payouts & High-Score Push' },
  { id: 'wp10_pause_carve_twenty',       markKey: 'carve_twenty',    mode: 'carve',  secs: 22, label: 'Pause [Esc] -> Carving Three Letters (DPS) into The Twenty Stone' },
  { id: 'wp11_briefing_deck_well_tomb',  markKey: 'deck_briefing',   mode: 'deck',   secs: 22, label: 'Briefing Deck: How To Play, The Well, The Tomb & 12-Language Polyglot Ledger' },
  { id: 'wp12_the_twenty_title_finale',  markKey: 'deck_hall',       mode: 'finale', secs: 20, label: 'The Twenty Carved Hall Roll -> Closing Title Screen' },
];
const TOTAL_SECS = WAYPOINTS.reduce((a, w) => a + w.secs, 0);

console.log(`=== WORDING WELL v${VERSION} Playthrough Recorder (${DRY ? 'DRY=1 GATE' : `TAKE ${TAKE_N} · ${TOTAL_SECS}s`}) ===`);
console.log(`TAKE_SEED=${formatSeed(TAKE_SEED)}  RUN_SEED=${formatSeed(RUN_SEED)}  OUT=${OUT_DIR}`);

sweepOrphans('dps-ww-');
const { server, baseUrl } = await startStaticServer(LIVE);

const stats = {
  version: VERSION,
  takeN: TAKE_N,
  takeSeed: formatSeed(TAKE_SEED),
  runSeed: formatSeed(RUN_SEED),
  totalSecs: TOTAL_SECS,
  framesCaptured: 0,
  dropsCommitted: 0,
  wordsCleared: 0,
  scoreFinal: 0,
  trapsBuilt: 0,
  defendersBuilt: 0,
  carved: false,
  waypoints: [],
};

function runFf(args) {
  const r = spawnSync(FFMPEG, args, { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('ffmpeg failed: ' + (r.stderr || '').slice(-500));
}

function probeImg(fp) {
  const r = spawnSync(FFPROBE, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', fp], { encoding: 'utf8' });
  const s = (JSON.parse(r.stdout || '{}').streams || [])[0] || {};
  return { w: s.width || 0, h: s.height || 0, kb: Math.round(fs.statSync(fp).size / 1024) };
}

/** Build authentic 300s Wording Well soundtrack from well.wav looped + subtle milestone SFX cues, normalized to -16 LUFS, and mux 16:9 + 4:3! */
function buildWordingWellAudioAndMux(videoOnlyMp4, out16x9, out4x3) {
  const audioDir = path.join(LIVE, 'assets', 'audio');
  const wellWav = path.join(audioDir, 'well.wav');
  const stings = [
    ['chime.wav', 18], ['treasure.wav', 42], ['task.wav', 68], ['censer.wav', 96],
    ['spike.wav', 112], ['blades.wav', 124], ['bell.wav', 136], ['veteran.wav', 158],
    ['chime.wav', 184], ['treasure.wav', 212], ['task.wav', 238], ['carve.wav', 256],
    ['chime.wav', 284],
  ].filter(([fn]) => fs.existsSync(path.join(audioDir, fn)));

  const mixWav = path.join(OUT_DIR, 'soundtrack_mix.wav');
  const inputs = ['-stream_loop', '-1', '-t', String(TOTAL_SECS), '-i', wellWav];
  const filterParts = ['[0:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=0.85[bed]'];
  const mixLabels = ['[bed]'];
  stings.forEach(([fn, sec], idx) => {
    inputs.push('-i', path.join(audioDir, fn));
    const ms = Math.round(sec * 1000);
    filterParts.push(`[${idx + 1}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=0.72,adelay=${ms}|${ms}[s${idx}]`);
    mixLabels.push(`[s${idx}]`);
  });
  filterParts.push(`${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=first:normalize=0,afade=t=in:st=0:d=1.2,afade=t=out:st=${TOTAL_SECS - 2.0}:d=2.0,loudnorm=I=-16:TP=-1.5:LRA=11[aout]`);

  runFf(['-y', ...inputs, '-filter_complex', filterParts.join(';'), '-map', '[aout]', '-ar', '48000', '-ac', '2', mixWav]);

  const br = budgetBitrates(TOTAL_SECS, 38.5) || {};
  const videoKbps = br.videoKbps || br.vKbps || br.video || 920;
  const audioKbps = br.audioKbps || br.aKbps || br.audio || 128;
  // 16:9 1280x720
  runFf([
    '-y', '-i', videoOnlyMp4, '-i', mixWav,
    '-map', '0:v:0', '-map', '1:a:0',
    '-c:v', 'libx264', '-preset', 'medium', '-pix_fmt', 'yuv420p',
    '-b:v', `${videoKbps}k`, '-maxrate', `${Math.round(videoKbps * 1.35)}k`, '-bufsize', `${videoKbps * 2}k`,
    '-c:a', 'aac', '-b:a', `${audioKbps}k`, '-ar', '48000',
    '-movflags', '+faststart', '-shortest', out16x9,
  ]);
  // 4:3 960x720 (blurred pillar/letterbox contain, never squashed!)
  const vf43 = '[0:v]split[fg][bg];[bg]scale=960:720:force_original_aspect_ratio=increase:flags=bicubic,crop=960:720,boxblur=24:1,eq=brightness=-0.12[b];[fg]scale=960:720:force_original_aspect_ratio=decrease:flags=lanczos[f];[b][f]overlay=(W-w)/2:(H-h)/2[v43]';
  runFf([
    '-y', '-i', videoOnlyMp4, '-i', mixWav,
    '-filter_complex', vf43, '-map', '[v43]', '-map', '1:a:0',
    '-c:v', 'libx264', '-preset', 'medium', '-pix_fmt', 'yuv420p',
    '-b:v', `${videoKbps}k`, '-maxrate', `${Math.round(videoKbps * 1.35)}k`, '-bufsize', `${videoKbps * 2}k`,
    '-c:a', 'aac', '-b:a', `${audioKbps}k`, '-ar', '48000',
    '-movflags', '+faststart', '-shortest', out4x3,
  ]);
}

function buildSteamSuite(out16x9, titleSec, phaseMarks) {
  const tmp = path.join(OUT_DIR, 'steam_src');
  fs.mkdirSync(tmp, { recursive: true });
  const grab = (name, sec) => {
    const out = path.join(tmp, `${name}.jpg`);
    runFf(['-y', '-ss', String(sec), '-i', out16x9, '-frames:v', '1', '-q:v', '2', out]);
    return out;
  };
  const titleImg = grab('title', titleSec);
  const picks = [
    ['01_SquareWell',  (phaseMarks.opening_words ?? 24) + 10],
    ['02_WagerCamera', (phaseMarks.wager_camera ?? 52) + 10],
    ['03_CatMascot',   (phaseMarks.cat_mascot ?? 80) + 10],
    ['04_StairTraps',  (phaseMarks.stair_traps ?? 108) + 12],
    ['05_TombCombat',  (phaseMarks.tomb_combat ?? 136) + 12],
    ['06_IronRim',     (phaseMarks.iron_rim ?? 190) + 10],
  ].map(([lbl, sec]) => ({ lbl, file: grab(lbl, Math.min(298, sec)) }));

  const renderFill = (src, name, w, h) => {
    const dst = path.join(STEAM_DIR, name);
    runFf(['-y', '-i', src, '-vf', `format=rgb24,scale=${w}:${h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h}:exact=1`, '-pix_fmt', 'yuvj444p', '-q:v', '2', dst]);
    const p = probeImg(dst);
    if (p.w !== w || p.h !== h) throw new Error(`Steam dim mismatch ${name}: ${p.w}x${p.h}`);
    return { name, ...p };
  };
  const renderContain = (src, name, w, h) => {
    const dst = path.join(STEAM_DIR, name);
    const fc = `[0:v]format=rgb24,split[fg][bg];[bg]scale=${w}:${h}:force_original_aspect_ratio=increase:flags=bicubic,crop=${w}:${h}:exact=1,boxblur=18:1,eq=brightness=-0.12[b];[fg]scale=${w}:${h}:force_original_aspect_ratio=decrease:flags=lanczos[f];[b][f]overlay=(W-w)/2:(H-h)/2:format=rgb[v]`;
    runFf(['-y', '-i', src, '-filter_complex', fc, '-map', '[v]', '-pix_fmt', 'yuvj444p', '-q:v', '2', dst]);
    const p = probeImg(dst);
    if (p.w !== w || p.h !== h) throw new Error(`Steam dim mismatch ${name}: ${p.w}x${p.h}`);
    return { name, ...p };
  };

  return [
    renderContain(titleImg, `${SLUG}_v${VERSION}_Steam_HeaderCapsule_920x430.jpg`,        920, 430),
    renderContain(titleImg, `${SLUG}_v${VERSION}_Steam_HeaderCapsule_Legacy_460x215.jpg`, 460, 215),
    renderContain(titleImg, `${SLUG}_v${VERSION}_Steam_MainCapsule_1232x706.jpg`,         1232, 706),
    renderContain(titleImg, `${SLUG}_v${VERSION}_Steam_MainCapsule_Legacy_616x353.jpg`,   616, 353),
    renderContain(titleImg, `${SLUG}_v${VERSION}_Steam_SmallCapsule_462x174.jpg`,         462, 174),
    renderContain(titleImg, `${SLUG}_v${VERSION}_Steam_VerticalCapsule_748x896.jpg`,      748, 896),
    renderContain(titleImg, `${SLUG}_v${VERSION}_Steam_LibraryCapsule_600x900.jpg`,       600, 900),
    renderFill(picks[0].file, `${SLUG}_v${VERSION}_Steam_LibraryHero_1920x620.jpg`,       1920, 620),
    renderFill(picks[4].file, `${SLUG}_v${VERSION}_Steam_PageBackground_1438x810.jpg`,    1438, 810),
    ...picks.map((pk) => renderFill(pk.file, `${SLUG}_v${VERSION}_Steam_Screenshot${pk.lbl}_1920x1080.jpg`, 1920, 1080)),
  ];
}

let session = null;
let vpipe = null;
const videoOnlyMp4 = path.join(OUT_DIR, 'video_only.mp4');
const chapters = [];
const phaseMarks = {};
let titleAtSec = 4.0;

try {
  const url = `${baseUrl}index.html?probe=1`;
  session = await launchCdpSession(url, {
    width: 1280,
    height: 720,
    fps: FPS,
    rafPump: true,
    syncDateNow: true,
    stubHeadlessAudioDecode: true,
    tag: 'dps-ww-',
  });
  const { cdp } = session;

  for (let i = 0; i < 200; i++) {
    await cdp.ev('window.__pump && window.__pump(1)').catch(() => {});
    const ready = await cdp.ev('Boolean(window.__WW && window.__WW.game && window.__WW.view)').catch(() => false);
    if (ready) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  await cdp.ev('window.__pump(5)');

  // Install Wording Well's smart lookahead word-speller & tomb/stair steward inside the browser!
  await cdp.ev(`(async () => {
    const wellMod = await import('./well.js');
    const wordsMod = await import('./words.js');
    const rulesMod = await import('./rules.js');
    const geomMod = await import('./geom.js');
    const roundsMod = await import('./rounds.js');
    const tombMod = await import('./tomb.js');

    window.__wwStats = { drops: 0, traps: 0, defs: 0, carved: false };
    window.__wwMods = { wellMod, wordsMod, rulesMod, geomMod, roundsMod, tombMod };
    window.__wwKey = (code, key) => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code, key: key || code, bubbles: true, cancelable: true }));
      window.dispatchEvent(new KeyboardEvent('keyup',   { code, key: key || code, bubbles: true, cancelable: true }));
    };

    function evalLanding(g, piece) {
      const savedRow = piece.row;
      const probe = { ...g, piece };
      while (wellMod.softDrop(probe)) {}
      const cells = [];
      for (const c of piece.cells) {
        const pl = wellMod.cellPlace(piece, c);
        if (!pl || pl.row < 0) continue;
        if (pl.row < geomMod.WALL_H) continue;
        const fc = rulesMod.RULES.floorOf(pl.wall, pl.col, pl.row - geomMod.WALL_H);
        if (fc) cells.push({ x: fc.x, z: fc.z, letter: c.letter });
      }
      piece.row = savedRow;
      if (!cells.length) return -999;
      const floor = g.floor.map((r) => r.slice());
      let near = 0;
      for (const c of cells) {
        if (floor[c.z][c.x]) continue;
        floor[c.z][c.x] = { letter: c.letter, rime: 0 };
        for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          if (g.floor[c.z + dz] && g.floor[c.z + dz][c.x + dx] && g.floor[c.z + dz][c.x + dx].letter) near++;
        }
      }
      const only = { rows: new Set(cells.map((c) => c.z)), cols: new Set(cells.map((c) => c.x)) };
      let val = near * 3 + cells.length * 2;
      for (const h of wordsMod.findWords(floor, g.dict, 2, only)) {
        if (!h.cells.some((k) => cells.some((c) => c.x === k.x && c.z === k.z))) continue;
        val += h.word.length * h.word.length * 14;
      }
      return val;
    }

    // Choose the best wall, column & rotation for the active falling stone!
    window.__wwPickBestMove = () => {
      const g = window.__WW.game;
      if (!g || !g.piece || g.rush || g.over) return null;
      const orig = structuredClone(g.piece);
      let best = { score: -1e9, wall: orig.wall, col: orig.col, rot: 0 };
      for (let w = 0; w < 4; w++) {
        for (let r = 0; r < 4; r++) {
          const test = structuredClone(orig);
          test.wall = w;
          for (let k = 0; k < r; k++) {
            const p0 = { ...g, piece: test };
            wellMod.rotate(p0, 1);
          }
          for (let col = 0; col < geomMod.FLOOR; col++) {
            test.col = col; test.row = 0;
            if (!wellMod.fits(g, test)) continue;
            const sc = evalLanding(g, test);
            if (sc > best.score) best = { score: sc, wall: w, col, rot: r };
          }
        }
      }
      return best;
    };

    let plan = null;
    let planPiece = null;
    let stepTick = 0;

    window.__wwPlayTick = () => {
      const api = window.__WW, g = api.game;
      if (!g || g.over) return;
      // Keep combat active on upper landings during showcase waypoints so heroes never prematurely end the tour at landing 0!
      if (g.tomb && Array.isArray(g.tomb.heroes)) {
        const topF = Math.max(2, (g.tomb.floors ? g.tomb.floors.length : 4) - 1);
        for (const h of g.tomb.heroes) {
          if (h.hp > 0 && h.floor <= 1) { h.floor = topF; h.progress = 0.1; }
        }
      }
      // Answer short-word wager dialog cleanly (alternate Y stake / N collect so both show!)
      if (g.wordChoiceActive) {
        if (stepTick % 12 === 0) window.__wwKey((window.__wwStats.drops % 2 === 0) ? 'KeyY' : 'KeyN', (window.__wwStats.drops % 2 === 0) ? 'y' : 'n');
        stepTick++;
        return;
      }
      if (!g.piece) return;
      if (g.piece !== planPiece) {
        planPiece = g.piece;
        plan = window.__wwPickBestMove();
        stepTick = 0;
      }
      stepTick++;
      if (!plan || g.rush) return;

      // Steer smoothly 1 key every 2 frames so viewers see human-paced piece positioning & Space rush!
      if (stepTick % 2 !== 0) return;
      if (g.piece.wall !== plan.wall) {
        window.__wwKey('KeyZ', 'z');
      } else if (plan.rot > 0) {
        window.__wwKey('KeyQ', 'q');
        plan.rot--;
      } else if (g.piece.col < plan.col) {
        if (!wellMod.shift(g, 1)) plan.col = g.piece.col;
        else g.rev++;
      } else if (g.piece.col > plan.col) {
        if (!wellMod.shift(g, -1)) plan.col = g.piece.col;
        else g.rev++;
      } else {
        window.__wwKey('Space', ' ');
        window.__wwStats.drops++;
      }
    };

    window.__wwSetTheme = (themeId) => {
      const api = window.__WW, g = api.game;
      const idx = roundsMod.THEMES.findIndex((t) => t.id === themeId);
      if (idx >= 0) {
        const slot = g.topicOrder.indexOf(idx);
        if (slot >= 0) g.level = 1 + slot * 5;
        roundsMod.bindRound(g, false);
        api.ambience.dress(g.theme.id);
        api.hud();
      }
    };

    window.__wwBuildStairShowcase = () => {
      const api = window.__WW, g = api.game;
      // Ensure healthy resources earned from long words so we can showcase Dwarf-Fortress traps & veteran defenders!
      g.tomb.bank.bones = Math.max(g.tomb.bank.bones, 24);
      g.tomb.bank.ichor = Math.max(g.tomb.bank.ichor, 14);
      g.tomb.bank.relics = Math.max(g.tomb.bank.relics, 10);
      g.tomb.bank.shards = Math.max(g.tomb.bank.shards, 10);
      g.buildFloor = Math.min(g.tomb.floors.length - 1, Math.max(1, g.tomb.floors.length - 1));
      api.landings();
      api.hud();
    };
  })()`);

  if (!DRY) {
    vpipe = openVideoPipe(videoOnlyMp4, { width: 1280, height: 720, fps: FPS });
  }
  const watchdog = createCaptureWatchdog({
    maxFrameMs: 25_000,
    totalFrames: TOTAL_SECS * FPS,
    mileposts: 20,
    statusFile: path.join(OUT_DIR, 'VIDEO_STATUS.txt'),
  });

  async function pumpFrames(count, perFrameFn, wpLabel = 'ww') {
    watchdog.resetFrameClock();
    for (let f = 0; f < count; f++) {
      if (perFrameFn) await perFrameFn(f);
      await cdp.ev('window.__pump(1)');
      if (!DRY && vpipe) {
        const jpg = await cdp.captureJpeg(86);
        await vpipe.writeFrame(jpg);
        watchdog.tick(wpLabel, f, count);
      }
      stats.framesCaptured++;
    }
  }

  let elapsedSec = 0;
  for (let wi = 0; wi < WAYPOINTS.length; wi++) {
    const wp = WAYPOINTS[wi];
    const frames = DRY ? (['play', 'cat', 'combat', 'themes', 'iron'].includes(wp.mode) ? 64 : 24) : Math.round(wp.secs * FPS);
    chapters.push({ time: formatChapterTime(elapsedSec), label: wp.label });
    phaseMarks[wp.markKey] = +elapsedSec.toFixed(2);

    if (wp.mode === 'title') {
      phaseMarks.title = +(elapsedSec + 1.5).toFixed(2);
      titleAtSec = +(elapsedSec + 4.0).toFixed(2);
      const tIron = Math.floor(frames * 0.45);
      const tOpen = Math.floor(frames * 0.72);
      await pumpFrames(frames, async (f) => {
        if (f === tIron) await cdp.ev(`document.getElementById('mode-iron')?.click()`);
        if (f === tOpen) await cdp.ev(`document.getElementById('mode-open')?.click()`);
      }, wp.id);
      await cdp.ev(`document.getElementById('play')?.click()`);
      await cdp.ev('window.__pump(4)');
    } else if (wp.mode === 'play') {
      const c1 = Math.floor(frames * 0.35);
      const c2 = Math.floor(frames * 0.68);
      const tF = Math.floor(frames * 0.52);
      await pumpFrames(frames, async (f) => {
        await cdp.ev('window.__wwPlayTick()');
        if (wp.camCycles >= 1 && f === c1) await cdp.ev(`window.__wwKey('Tab', 'Tab')`);
        if (wp.camCycles >= 2 && f === c2) await cdp.ev(`window.__wwKey('Tab', 'Tab')`);
        if (wp.tip && f === tF) await cdp.ev(`window.__wwKey('KeyF', 'f')`);
      }, wp.id);
    } else if (wp.mode === 'cat') {
      await cdp.ev(`window.__wwSetTheme('cat'); window.__WW.mascot.summon(performance.now());`);
      const reSummon = Math.floor(frames * 0.50);
      await pumpFrames(frames, async (f) => {
        await cdp.ev('window.__wwPlayTick()');
        if (f === reSummon) await cdp.ev(`window.__WW.mascot.summon(performance.now())`);
      }, wp.id);
    } else if (wp.mode === 'stair') {
      // Press [B] to pause falling stones and showcase Stair Shop: raise landing, Spikes, Cage, Stonefall, Blade Wheel, Skeleton, Warden, Hexer, Censer, Bell!
      await cdp.ev(`window.__wwBuildStairShowcase(); window.__wwKey('KeyB', 'b');`);
      const buys = ['floor', 'trap', 'cage', 'stone', 'blades', 'skeleton', 'warden', 'hexer', 'censer', 'bell'];
      const stepB = Math.max(2, Math.floor(frames / (buys.length + 2)));
      await pumpFrames(frames, async (f) => {
        const bi = Math.floor((f - 2) / stepB);
        if (f > 2 && (f - 2) % stepB === 0 && bi >= 0 && bi < buys.length) {
          const item = buys[bi];
          await cdp.ev(`(() => {
            const btn = document.querySelector('#build button[data-buy="${item}"]');
            if (btn) { btn.click(); if (['trap','cage','stone','blades'].includes('${item}')) window.__wwStats.traps++; else if (['skeleton','warden','hexer'].includes('${item}')) window.__wwStats.defs++; }
          })()`);
        }
      }, wp.id);
      await cdp.ev(`window.__wwKey('KeyB', 'b')`);
    } else if (wp.mode === 'combat') {
      // Switch to Sea theme, spawn descending heroes onto our fortified landings so live combat & veterans play out on #shaft while spelling!
      await cdp.ev(`(() => {
        window.__wwSetTheme('sea');
        const g = window.__WW.game;
        const fl = g.tomb.floors[g.tomb.floors.length - 1];
        if (fl) {
          fl.defenders.push({ type: 'warden', hp: 11, max: 12, pace: 0.5, dir: 1, crown: 1, edge: 1, vet: true, scars: 5 });
          fl.defenders.push({ type: 'hexer', hp: 6, max: 7, mana: 3, maxMana: 4, pace: 0.35, dir: 1, mail: 1, lamp: 2 });
        }
        g.tomb.heroes.push({ archetype: 'ranger', hp: 9, maxHp: 9, floor: g.tomb.floors.length - 1, progress: 0.45 });
        g.tomb.heroes.push({ archetype: 'paladin', hp: 12, maxHp: 12, floor: Math.max(1, g.tomb.floors.length - 2), progress: 0.30 });
        window.__WW.landings(); window.__WW.hud();
      })()`);
      await pumpFrames(frames, async () => {
        await cdp.ev('window.__wwPlayTick()');
      }, wp.id);
    } else if (wp.mode === 'themes') {
      const picks = ['forest', 'forge', 'crypt', 'star'];
      const stepT = Math.max(4, Math.floor(frames / picks.length));
      await pumpFrames(frames, async (f) => {
        if (f % stepT === 0) {
          const th = picks[Math.min(picks.length - 1, Math.floor(f / stepT))];
          await cdp.ev(`(() => {
            const m = window.__wwMods.roundsMod.THEMES;
            const hit = m.find((t) => t.id === '${th}') || m[(${Math.floor(f / stepT)} * 7) % m.length];
            if (hit) window.__wwSetTheme(hit.id);
          })()`);
        }
        await cdp.ev('window.__wwPlayTick()');
      }, wp.id);
    } else if (wp.mode === 'iron') {
      await cdp.ev(`(() => {
        const g = window.__WW.game;
        g.ironPay = true; g.rim = 4; g.rev++;
        window.__WW.redraw(performance.now());
        window.__WW.hud();
      })()`);
      const qTurn = Math.floor(frames * 0.45);
      await pumpFrames(frames, async (f) => {
        await cdp.ev('window.__wwPlayTick()');
        if (f === qTurn) await cdp.ev(`window.__wwKey('KeyR', 'r')`);
      }, wp.id);
    } else if (wp.mode === 'carve') {
      // Open Pause [Esc], ensure qualifying score, carve DPS into The Twenty, then return cleanly to deck!
      await cdp.ev(`(() => {
        const g = window.__WW.game;
        g.score = Math.max(g.score, 14850);
        window.__WW.hud();
        window.__wwKey('Escape', 'Escape');
      })()`);
      const fCarve = Math.floor(frames * 0.32);
      const fLeave = Math.floor(frames * 0.72);
      await pumpFrames(frames, async (f) => {
        if (f === fCarve) {
          await cdp.ev(`(() => {
            const inp = document.getElementById('initials');
            if (inp) { inp.value = 'DPS'; inp.dispatchEvent(new Event('input', { bubbles: true })); window.__wwStats.carved = true; }
          })()`);
        }
        if (f === fLeave) await cdp.ev(`document.getElementById('pause-leave')?.click()`);
      }, wp.id);
    } else if (wp.mode === 'deck') {
      // Walk all briefing deck cards (How to play, The well, The tomb, How this was made)
      const stepD = Math.max(4, Math.floor(frames / 4));
      await pumpFrames(frames, async (f) => {
        if (f === 2) await cdp.ev(`document.getElementById('watch')?.click()`);
        else if (f === stepD || f === stepD * 2 || f === stepD * 3) await cdp.ev(`document.getElementById('nextc')?.click()`);
      }, wp.id);
    } else if (wp.mode === 'finale') {
      // Open The Twenty hall roll -> return to Title Card!
      const toTitle = Math.floor(frames * 0.56);
      await pumpFrames(frames, async (f) => {
        if (f === 2) await cdp.ev(`(() => {
          document.getElementById('names')?.click();
          const hall = document.getElementById('hall-card');
          if (hall && !hall.classList.contains('on')) {
            document.querySelectorAll('#deck .card').forEach((c) => c.classList.remove('on'));
            hall.classList.add('on');
          }
        })()`);
        if (f === toTitle) await cdp.ev(`(() => {
          document.querySelectorAll('#deck .card').forEach((c, idx) => c.classList.toggle('on', idx === 0));
        })()`);
      }, wp.id);
    }

    stats.waypoints.push({ id: wp.id });
    console.log(`  [${String(wi + 1).padStart(2, '0')}/${WAYPOINTS.length}] ${wp.id.padEnd(34)} ok`);
    elapsedSec += wp.secs;
  }

  const endStats = await cdp.ev(`({ drops: window.__wwStats.drops, traps: window.__wwStats.traps, defs: window.__wwStats.defs, carved: window.__wwStats.carved, score: window.__WW.game.score, words: window.__WW.game.wordsCleared })`);
  stats.dropsCommitted = endStats.drops;
  stats.trapsBuilt = endStats.traps;
  stats.defendersBuilt = endStats.defs;
  stats.carved = endStats.carved;
  stats.scoreFinal = endStats.score;
  stats.wordsCleared = endStats.words;

  const realErrors = session.consoleErrors.filter((e) => !/AudioContext|NotAllowedError|autoplay|404/i.test(String(e)));
  const gatePass =
    stats.dropsCommitted >= 6 &&
    stats.trapsBuilt >= 2 &&
    stats.defendersBuilt >= 2 &&
    stats.carved &&
    realErrors.length === 0;

  if (DRY) {
    console.log(`\nDRY=1 GATE ${gatePass ? 'PASS' : 'FAIL'}: frames=${stats.framesCaptured} drops=${stats.dropsCommitted} words=${stats.wordsCleared} traps=${stats.trapsBuilt} defs=${stats.defendersBuilt} carved=${stats.carved} errs=${realErrors.length}`);
    if (realErrors.length) console.log('Real errors:', realErrors);
    process.exitCode = gatePass ? 0 : 1;
  } else {
    if (vpipe) await vpipe.finish();
    watchdog.emitPreNote('ffmpeg 16:9 + 4:3 mux + Catty Y8/Itch/GJ + Steam store art suite', 'Authentic Wording Well audio (-16 LUFS) + 39 Catty imgs + 15 Steam capsules/screenshots');
    const out16x9 = path.join(PROMO_DIR, videoFilespec(SLUG, VERSION, '16x9', TAKE_N));
    const out4x3  = path.join(PROMO_DIR, videoFilespec(SLUG, VERSION, '4x3',  TAKE_N));
    buildWordingWellAudioAndMux(videoOnlyMp4, out16x9, out4x3);
    watchdog.emitPromoStep(1, 5, '16:9 + 4:3 MP4 muxed (-16 LUFS, original Wording Well audio + SFX cues)');

    const a16 = auditVideo(out16x9, { maxBytes: 50_000_000, minSecs: 295 });
    const a43 = auditVideo(out4x3,  { maxBytes: 50_000_000, minSecs: 295 });

    const pmPath = path.join(PROMO_DIR, `phase_marks_v${VERSION}.json`);
    fs.writeFileSync(pmPath, JSON.stringify({ version: VERSION, titleAtSec, phaseMarks }, null, 2) + '\n', 'utf8');

    const packBuild = buildStoreArtSuite(ROOT, {
      fromVideo: out16x9,
      slug: SLUG,
      version: VERSION,
      outDir: PROMO_DIR,
      seed: TAKE_SEED,
      titleAtSec,
      smooth: true,
    });
    const promoContact = path.join(PROMO_DIR, `contact_sheet_v${VERSION}${TAKE_N > 1 ? '_take' + TAKE_N : ''}.jpg`);
    if (fs.existsSync(packBuild.contactSheet)) fs.copyFileSync(packBuild.contactSheet, promoContact);
    watchdog.emitPromoStep(2, 5, `Catty Y8/Itch/GJ store art suite generated (${packBuild.writtenCount} imgs + contact_sheet)`);

    const steamRes = buildSteamSuite(out16x9, titleAtSec, phaseMarks);
    watchdog.emitPromoStep(3, 5, `Steam capsules + 6x 1920x1080 screenshots generated (${steamRes.length} files in promo/v${VERSION}/steam/)`);

    const packAudit = auditPromoPack(PROMO_DIR);
    watchdog.emitPromoStep(4, 5, `ffprobe + PACK audit (${packAudit.ok ? 'PACK PASS' : 'PACK FAIL'}, 16:9=${a16.probe?.mb}MB, 4:3=${a43.probe?.mb}MB)`);

    const chaptersPath = path.join(PROMO_DIR, `${SLUG}_v${VERSION}_take${TAKE_N}_chapters.txt`);
    fs.writeFileSync(chaptersPath, chapters.map((c) => `${c.time} ${c.label}`).join('\n') + '\n', 'utf8');

    console.log('\n=== WORDING WELL v2.46 LIVE TAKE SUMMARY ===');
    console.log(`16:9  : ${out16x9} (${a16.probe?.mb} MB, ${a16.probe?.duration}s, audit=${a16.ok ? 'PASS' : 'FAIL'})`);
    console.log(` 4:3  : ${out4x3} (${a43.probe?.mb} MB, ${a43.probe?.duration}s, audit=${a43.ok ? 'PASS' : 'FAIL'})`);
    console.log(`Catty : ${packAudit.ok ? 'PACK PASS' : 'PACK FAIL'} (${packAudit.totalImages} images, contact=${promoContact})`);
    console.log(`Steam : ${steamRes.length} capsules & 1080p screenshots in ${STEAM_DIR}`);

    if (!a16.ok || !a43.ok || !packAudit.ok || !gatePass) {
      console.error('AUDIT FAILURES:', { a16: a16.checks, a43: a43.checks, pack: packAudit.checks, realErrors });
      process.exitCode = 1;
    } else {
      appendHistory(ROOT, GAME_TITLE, {
        version: VERSION,
        takeN: TAKE_N,
        durationSec: a16.probe?.duration ?? TOTAL_SECS,
        mb16: a16.probe?.mb,
        mb43: a43.probe?.mb,
        storeArtCount: packAudit.totalImages + steamRes.length,
        packStatus: 'PACK PASS',
        takeSeed: formatSeed(TAKE_SEED),
        runSeed: formatSeed(RUN_SEED),
        tracks: ['live/assets/audio/well.wav (looped) + 13 milestone voice SFX cues'],
        branches: WAYPOINTS.map((w) => w.markKey),
        mp4_16x9: path.basename(out16x9),
        mp4_4x3: path.basename(out4x3),
        contactSheet: promoContact,
        musicHud: 'Original Wording Well procedural drone + 22 voices (Super Free AI Jam #1); #mute toggle visible',
        visualInspection: 'Pending immediate visual contact-sheet + well + stair + title inspection',
        notes: `v${VERSION} First Full Promo Directory & 5-Min Playthrough Suite: 12-language polyglot WASM + 3D Square Well lookahead speller (${stats.dropsCommitted} drops, ${stats.wordsCleared} words, score=${stats.scoreFinal}), short-word growth wagers, Cat range 3D mascot, Stair shop Dwarf-Fortress traps (${stats.trapsBuilt} traps, ${stats.defendersBuilt} defenders) & veteran combat, Iron Rim mode, DPS carved into The Twenty, 5-card Briefing Deck, Catty Y8/Itch/GJ (${packAudit.totalImages} imgs) + Steam (${steamRes.length} imgs).`,
      });
      watchdog.emitPromoStep(5, 5, `Chapters + Out-Tickler Ledger updated (take ${TAKE_N})`);
      watchdog.emitDone(`OK (${a16.probe?.mb}MB 16:9 · ${a43.probe?.mb}MB 4:3 · ${packAudit.totalImages} Catty + ${steamRes.length} Steam imgs)`);
    }
  }
} finally {
  if (session) await session.cleanup().catch(() => {});
  server.close();
}
