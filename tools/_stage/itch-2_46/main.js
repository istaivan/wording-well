import * as THREE from "three";
import { VERSION } from "./version.js";
import { playableWord } from './word-policy.js';
import { FLOOR, CAMERAS, WALL_BOXES, cycleCamera, orbitOffset, worldOfFloor, worldOfWall, wallFlightEnd, alongOpposite, pickWall, tileAxes, visualTilt, DOWN_NAME, frostSeat, frostSheetAxes } from "./geom.js";
import { KINDS, createBoard, boardCells, kindAt, paintMark } from "./bonuses.js";
import { noteClear } from "./deeds.js";
import { rememberBest, hydrateSaves, hallQualifies, hallBoard, hallGlide, readHall, carveHall, wipeScores, readWagerMode } from "./deeds.js";
import { SHAPES } from "./pieces.js";
import {
  createGame, spawn, shift, rotate, softDrop, transfer, tip, quarter, quarterWall, commit, beginRush, dropInterval, livingCells, heldSquares,
} from "./well.js";
import { buyDefender, buyFloor, buyTrap, buyCenser, ringBell, buyWare, canAfford, DEF, WARES } from "./tomb.js";
import { MARKS, paintTally, gateOpen, gateFor } from "./tallies.js";
import { stairFrame, paintActor, paintRemnant } from "./shaft.js";
import { threatMark } from "./stair.js";
import { MARK, markPose } from "./mark.js";
import { armMode, advanceRim, advanceIce, devilMenace, WALL_NAME, drySeconds, DRY_AFTER } from "./rim.js";
import { loadAll, jobsLine } from "./polyglot.js";
import { runSelfCheck } from "./selfcheck.js";
import { LINECOUNT } from "./linecount.js";
import { createRises, stackKinds } from "./rises.js";
import { createMascot } from "./mascot.js";
import { primeVoices, setVoices, voices, stairBed } from "./arcade.js";
import { mountDemos, paintDemos } from "./demos.js";
import { createAmbience } from './ambience.js';
import { DETAIL } from './detail.js';
import { JOBS, loadLanguageJobs, LANGUAGE_STATUS } from './language-jobs.js';
import { createTopicArt, TOPIC_ART } from './topic-art.js';
let topicArt, topicHints = {};
import { loadCipher, glyphAt, CIPHER_LAYERS, CIPHER_STATUS } from './cipher.js';
import { warningReadout, createCombatInk, paintIronBand } from './enrichment.js';
const combatInk = createCombatInk();
import {createFlashes,EFFECTS,paintFlash,paintTorch,paintChargePips} from './stair-effects.js';
const flashes=createFlashes();
let warningKey = '', warningState = { text: '', urgent: false };
import { loadHouseArt } from './house-art.js';
import { RECIPES, craftQuote, craft, paintBinding } from './crafting.js';
import { DISCIPLINES, trainingQuote, train, paintDiscipline } from './training.js';
import { tierOf, paintChevrons, paintRankSquare, ROMAN, nextRankScars } from './insignia.js';
import { touchWanted, mountTouchPad, createTouchLook, buzz, onPress, onPressWithin } from './touch.js';
import { TRAPS, trapQuote, buildTrap, paintCage, paintCagedBars, paintStone, paintRubble, paintBlades } from './traps.js';
import { reserveOpening, openingFromTicket } from './openings.js';
import { createChoiceMatcher, paintChance, revealFrame, dingRate } from './multichance.js';
import {CHOICE_MS,pendingWagers,chooseWager,pruneWagers,stakedTiles,paintStake} from './word-wagers.js';
import {scoreFloor,scoreParkedWalls} from './well.js';
import {createWagerUI} from './wager-ui.js';
const chanceMeshes=new Map();
let chanceGame=null;

const $ = (id) => document.getElementById(id);

let g = null;
let dict = null;
let camName = "corner";
let started = false;
let endOpen = false;
let scoreKept = false;
let paused = false;
let building = false;
let muted = false;
let lockAt = 0;
let dropAcc = 0;
let dasDir = 0;
let dasNext = 0;
let last = performance.now();
const keys = new Set();
let drone = null;
let chime = null;

function applyCamera(camera, name) {
  const c = CAMERAS[name];
  camera.up.set(0, 1, 0);
  camera.fov = c.fov;
  camera.position.set(c.pos[0], c.pos[1], c.pos[2]);
  camera.lookAt(c.look[0], c.look[1], c.look[2]);
  camera.updateProjectionMatrix();
}

async function loadDict() {
  const text = await (await fetch(new URL("./assets/lexicon/words.js", import.meta.url))).text();
  const meta = await (await fetch(new URL("./assets/lexicon/meta.json", import.meta.url))).json();
  const set = new Set();
  for (const line of text.split("\n")) {
    const w = line.trim();
    if (playableWord(w)) set.add(w.toUpperCase());
  }
  // The Old English supplement (1.52): words of verse the archive list lacks. Optional.
  try {
    const old = await (await fetch(new URL("./assets/lexicon/old-english.js", import.meta.url))).text();
    for (const line of old.split("\n")) { const w = line.trim(); if (w && !w.startsWith("//") && playableWord(w)) set.add(w.toUpperCase()); }
  } catch (_) { /* the main list still plays */ }
  const gloss = new Map();
  try {
    const raw = await (await fetch(new URL("./assets/lexicon/gloss.js", import.meta.url))).text();
    for (const line of raw.split("\n")) {
      const tab = line.indexOf("\t");
      if (tab < 1) continue;
      const w = line.slice(0, tab).trim().toUpperCase();
      const meaning = line.slice(tab + 1).trim();
      if (w && meaning && set.has(w)) gloss.set(w, meaning);
    }
  } catch (_) { /* a missing gloss file still leaves the word list playable */ }
  return {
    has(w) { return set.has(String(w).toUpperCase()); },
    matchChoices:createChoiceMatcher(()=>set),
    gloss(w) { return gloss.get(String(w).toUpperCase()) || ""; },
    size: set.size,
    total: meta.total,
  };
}

function bootAudio() {
  drone = new Audio("./assets/audio/well.wav");
  drone.loop = true;
  drone.volume = 0.35;
  chime = new Audio("./assets/audio/chime.wav");
  chime.volume = 0.5;
}

function blip() {
  if (muted || !chime) return;
  chime.currentTime = 0;
  chime.play().catch(() => {});
}
function chanceDing(used){
  if(muted||!chime)return;
  const cue=chime.cloneNode();cue.playbackRate=dingRate(used);cue.preservesPitch=false;cue.volume=0.5;cue.play().catch(()=>{});
}

const texCache = new Map();
function materialFor(cell) {
  const bless = cell.blessing || "";
  const menace = cell.devil ? (cell.menace | 0) : 0;
  const key = `${cell.plug ? "#" : cell.letter}|${cell.rime | 0}|${cell.coffin | 0}|${cell.live ? 1 : 0}|${bless}|${menace}|${cell.ice ? 1 : 0}|${cell.held ? 1 : 0}|${cell.carved ? 1 : 0}|${cell.cipher && (cell.rime | 0) > 0 ? glyphAt(cell.cipher - 1, CIPHER_LAYERS - cell.rime) : ''}|${cell.alternates?.length||0}|${cell.stake ?? ''}`;
  let mat = texCache.get(key);
  if (mat) return mat;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = cell.plug ? "#8d8474" : cell.ice ? "#2f6fbe" : cell.devil ? (menace >= 4 ? "#2a060c" : menace >= 2 ? "#6a1420" : "#8f2430") : (cell.live ? "#f3e2a4" : "#c4b49a");
  ctx.fillRect(0, 0, 64, 64);
  if(cell.alternates?.length)paintChance(ctx,0,0,64,cell.alternates.length);
  const devilArt = cell.devil && devilSheet;
  if (devilArt) ctx.drawImage(devilSheet, devilFrame(menace) * 64, 0, 64, 64, 0, 0, 64, 64);
  ctx.fillStyle = "#1a1218";
  ctx.font = "28px " + INK;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (cell.plug) {
    ctx.font = "bold 34px Georgia";
    ctx.fillText("∩", 32, 36);
  } else if (cell.devil) {
    // The letter on a red square: bone with a dark outline, readable at every menace.
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#1a0608";
    ctx.strokeText(cell.letter || "", 32, 36);
    ctx.fillStyle = "#f3e2a4";
    ctx.fillText(cell.letter || "", 32, 36);
  } else ctx.fillText(cell.letter || "", 32, 36);
  if (cell.devil && !devilArt) {
    const horn = 6 + Math.min(10, menace * 3);
    ctx.fillStyle = menace >= 4 ? "#e23a3a" : "#1a0608";
    ctx.beginPath();
    ctx.moveTo(14, 22);
    ctx.lineTo(18, 22 - horn);
    ctx.lineTo(24, 22);
    ctx.moveTo(50, 22);
    ctx.lineTo(46, 22 - horn);
    ctx.lineTo(40, 22);
    ctx.fill();
    ctx.fillStyle = menace >= 4 ? "#ffb4a8" : "#f3e2a4";
    ctx.fillRect(22, 28, 4, 4);
    ctx.fillRect(38, 28, 4, 4);
    if (menace >= 2) ctx.fillRect(30, 40, 4, 6 + Math.min(6, menace));
  }
  if (cell.cipher && (cell.rime | 0) > 0) {
    // A sealed cipher stone: the Malbolge cell mid-encryption, not yet the letter.
    ctx.fillStyle = "#3a2450"; ctx.fillRect(0, 0, 64, 64);
    ctx.strokeStyle = "#b48ce0"; ctx.lineWidth = 3; ctx.strokeRect(4, 4, 56, 56);
    ctx.fillStyle = "#e6d8ff"; ctx.font = "28px " + INK; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(glyphAt(cell.cipher - 1, CIPHER_LAYERS - cell.rime), 32, 36);
    ctx.font = "10px " + INK; ctx.fillStyle = "#b48ce0";
    ctx.fillText(String(cell.rime), 52, 14);
    ctx.fillText("µ", 12, 14);
  } else if ((cell.rime | 0) > 0) {
    ctx.fillStyle = "rgba(186, 214, 222, 0.66)";
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = "#1a1218";
    ctx.font = "12px " + INK;
    ctx.fillText(String(cell.rime), 50, 14);
  }
  if ((cell.coffin | 0) > 0) {
    ctx.strokeStyle = "#efe6d6";
    ctx.lineWidth = 4;
    ctx.strokeRect(5, 5, 54, 54);
    ctx.fillStyle = "#1a1218";
    ctx.font = "10px " + INK;
    ctx.fillText(String(cell.coffin), 14, 16);
  }
  if (cell.held) {
    // A short word the well is holding to grow: a warm inset and a dotted underline.
    ctx.strokeStyle = "rgba(243, 226, 164, 0.95)";
    ctx.lineWidth = 3;
    ctx.strokeRect(7, 7, 50, 50);
    ctx.fillStyle = "#8a6a2a";
    for (let x = 14; x < 52; x += 7) ctx.fillRect(x, 50, 4, 3);
  }
  if (cell.carved) {
    // A carved stone: a chisel notch in the corner and a cut under the letter.
    ctx.fillStyle = "#5a3a22";
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16, 0); ctx.lineTo(0, 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f3e2a4";
    ctx.fillRect(18, 52, 28, 2);
  }
  if (cell.stake != null) paintStake(ctx, 0, 0, 64, cell.stake);
  if (bless && KINDS[bless]) {
    ctx.strokeStyle = KINDS[bless].edge;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 60, 60);
    ctx.fillStyle = KINDS[bless].edge;
    ctx.font = "bold 14px Georgia";
    ctx.textAlign = "right";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(KINDS[bless].mark, 58, 58);
  }
  const tex = new THREE.CanvasTexture(canvas);
  if ("colorSpace" in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
  mat.userData.key = key;
  texCache.set(key, mat);
  return mat;
}

// The red square's menace strip: four 64x64 frames. The canvas strokes above are its twin.
let devilSheet = null;
function devilFrame(menace) { return menace >= 4 ? 3 : menace >= 3 ? 2 : menace >= 1 ? 1 : 0; }
async function loadDevilSheet() {
  const img = await loadHouseArt('devil-menace', './assets/vessel/devil-menace.png', 256, 64);
  if (!img) return;
  devilSheet = img;
  // Repaint every cached face so the red squares pick up the strip.
  for (const mat of texCache.values()) { if (mat.map) mat.map.dispose(); mat.dispose(); }
  texCache.clear();
  drawn = -1;
}

function mount() {
  const canvas = $("well");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  // Phones drop the GL context when the app is backgrounded. Keep it recoverable and repaint
  // every canvas texture once it returns.
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (started && !endOpen) openPause(); });
  canvas.addEventListener("webglcontextrestored", () => { for (const mat of texCache.values()) { if (mat.map) mat.map.dispose(); mat.dispose(); } texCache.clear(); drawn = -1; });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#1a1218");
  scene.fog = new THREE.Fog("#1a1218", 48, 140);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 220);
  applyCamera(camera, camName);
  scene.add(new THREE.AmbientLight("#f3e2a4", 0.75));
  const sun = new THREE.DirectionalLight("#f3e2a4", 0.85);
  sun.position.set(6, 18, 8);
  scene.add(sun);
  const gridPx = FLOOR * 32;
  const grid = document.createElement("canvas");
  grid.width = grid.height = gridPx;
  const pen = grid.getContext("2d");
  pen.fillStyle = "#6e6256";
  pen.fillRect(0, 0, gridPx, gridPx);
  pen.strokeStyle = "#2c2622";
  pen.lineWidth = 3;
  for (let i = 0; i <= FLOOR; i++) {
    const p = (i / FLOOR) * gridPx;
    pen.beginPath(); pen.moveTo(p, 0); pen.lineTo(p, gridPx); pen.stroke();
    pen.beginPath(); pen.moveTo(0, p); pen.lineTo(gridPx, p); pen.stroke();
  }
  const gridTex = new THREE.CanvasTexture(grid);
  if ("colorSpace" in gridTex && THREE.SRGBColorSpace) gridTex.colorSpace = THREE.SRGBColorSpace;
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(FLOOR, 0.35, FLOOR),
    new THREE.MeshStandardMaterial({ map: gridTex, color: "#ffffff", roughness: 1 }),
  );
  slab.position.y = -0.05;
  const floorGroup = new THREE.Group();
  floorGroup.add(slab);
  const markMat = new Map();
  const blessingTiles = [];
  for (const { x, z, kind } of boardCells(createBoard())) {
    let mat = markMat.get(kind);
    if (!mat) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 64;
      paintMark(canvas.getContext("2d"), kind, 0, 0, 64);
      const tex = new THREE.CanvasTexture(canvas);
      if ("colorSpace" in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
      markMat.set(kind, mat);
    }
    const tile = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), mat);
    tile.rotation.x = -Math.PI / 2;
    const p = worldOfFloor(x, z);
    tile.position.set(p.x, 0.2, p.z);
    floorGroup.add(tile);
    blessingTiles.push({ tile, kind, x, z });
  }
  for (const mark of MARKS) {
    const stamp = document.createElement("canvas");
    stamp.width = stamp.height = 64;
    paintTally(stamp.getContext("2d"), mark, 0, 0, 64);
    const tex = new THREE.CanvasTexture(stamp);
    if ("colorSpace" in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
    const tile = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.55), mat);
    tile.rotation.x = -Math.PI / 2;
    const p = worldOfFloor(mark.x, mark.z);
    tile.position.set(p.x, 0.22, p.z);
    floorGroup.add(tile);
  }
  scene.add(floorGroup);
  const walls = new THREE.Group();
  scene.add(walls);
  // WALL_BOXES is z−, z+, x−, x+. That is north, south, west, east.
  const boxWall = [0, 2, 3, 1];
  const stoneMats = [];
  for (let i = 0; i < WALL_BOXES.length; i++) {
    const box = WALL_BOXES[i];
    const mat = new THREE.MeshStandardMaterial({
      color: "#5a504c",
      roughness: 1,
      metalness: 0,
      side: THREE.DoubleSide,
      emissive: "#9fd4ff",
      emissiveIntensity: 0,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(box.w, box.h, box.d), mat);
    mesh.position.set(box.x, box.y, box.z);
    scene.add(mesh);
    stoneMats[boxWall[i]] = mat;
  }
  function resize() {
    const r = canvas.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / Math.max(1, r.height);
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);
  return { renderer, scene, camera, floorGroup, walls, resize, stoneMats, blessingTiles, markMat, frost: [null, null, null, null] };
}

let view;
let rises = createRises();
let mascot = null;
let ambience = null;
let startArmed = false;
const INK = '"Press Start 2P", Georgia';
let drawn = -1;
let drawnRim = -1;
let drawnWall = -2;
let drawnDry = false;
let drawnMenace = -1;
let dryShown = false;
let wordMark = "";
let shopMark = "";
const logLines = [];
const COSTS = {
  floor: { bones: 4, ichor: 1 },
  trap: { bones: 2 },
  skeleton: DEF.skeleton.cost,
  ghoul: DEF.ghoul.cost,
  banshee: DEF.banshee.cost,
  knight: DEF.knight.cost,
  warden: DEF.warden.cost,
  hound: DEF.hound.cost,
  hexer: DEF.hexer.cost,
  wight: DEF.wight.cost,
  rat: DEF.rat.cost,
  censer: { ichor: 1 },
  bell: { shards: 1 },
  ...WARES,
  ...Object.fromEntries(Object.entries(RECIPES).map(([id, r]) => [id, r.cost])),
  ...Object.fromEntries(Object.entries(DISCIPLINES).map(([id, r]) => [id, r.cost])),
  ...Object.fromEntries(Object.entries(TRAPS).map(([id, r]) => [id, r.cost])),
};
let fallSpeed = 1;
let liveShown = [];
const glide = { piece: null, row: null, u: 1, start: 0, dur: 1, speed: 1 };
const letterGeo = new THREE.PlaneGeometry(0.82, 0.82);
const rimGeo = new THREE.PlaneGeometry(14.2, 0.12);
const rimMat = new THREE.MeshBasicMaterial({ color: 0x8f2430, transparent: true, opacity: 0.92 });
const ironCanvas = document.createElement('canvas');
ironCanvas.width = 512; ironCanvas.height = 24;
paintIronBand(ironCanvas.getContext('2d'), 512, 24);
const ironTexture = new THREE.CanvasTexture(ironCanvas);
ironTexture.colorSpace = THREE.SRGBColorSpace;
rimMat.map = ironTexture; rimMat.color.set('#ffffff');
const ironGeo = new THREE.PlaneGeometry(14.2, 0.26);
const pickMat = new THREE.MeshBasicMaterial({ color: 0xf3e2a4, transparent: true, opacity: 0.95 });
const leaving = [];
let fangMats = null;

function paintFang(frame) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = frame > 1 ? "#2a060c" : "#8f2430";
  ctx.fillRect(0, 0, 64, 64);
  const horn = 8 + frame * 5;
  ctx.fillStyle = "#f3e2a4";
  ctx.beginPath();
  ctx.moveTo(16, 26);
  ctx.lineTo(22, 26 - horn);
  ctx.lineTo(28, 26);
  ctx.moveTo(48, 26);
  ctx.lineTo(42, 26 - horn);
  ctx.lineTo(36, 26);
  ctx.fill();
  ctx.fillStyle = "#1a0608";
  ctx.fillRect(20, 32, 6, 6);
  ctx.fillRect(38, 32, 6, 6);
  ctx.fillStyle = "#f4f0e6";
  ctx.beginPath();
  ctx.moveTo(24, 44);
  ctx.lineTo(28, 60);
  ctx.lineTo(32, 44);
  ctx.moveTo(32, 44);
  ctx.lineTo(36, 60);
  ctx.lineTo(40, 44);
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  if ("colorSpace" in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
}

function fangMaterials() {
  if (!fangMats) fangMats = [0, 1, 2, 3].map(paintFang);
  return fangMats;
}

async function loadFangSheet() {
  const img = await loadHouseArt('fang-rise', './assets/vessel/fang-rise.png', 512, 128);
  if (img) {
    const ix = 1 / img.width;
    const iy = 1 / img.height;
    fangMats = [0, 1, 2, 3].map((i) => {
      const tex = new THREE.Texture(img);
      tex.needsUpdate = true;
      tex.repeat.set(0.25 - ix * 2, 1 - iy * 2);
      tex.offset.set(i * 0.25 + ix, iy);
      tex.magFilter = THREE.LinearFilter;
      tex.minFilter = THREE.LinearFilter;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      if ("colorSpace" in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, alphaTest: 0.08 });
    });
  }
}

let stairSheet = null;
const CAST_ROW = {
  skeleton: 0, ghoul: 1, banshee: 2, knight: 3, warden: 4,
  hound: 5, hexer: 6, wight: 7, rat: 8,
  squire: 9, thief: 10, cleric: 11, mage: 12, ranger: 13,
};
const PROP_ROW = 14;
const POSE_COL = { walk: 0, climb: 2, strike: 4 };

// Remnants: an 8-cell strip, heroes then defenders. paintRemnant is its twin.
let remnantSheet = null;
let bindingSheet = null;
let flashSheet=null,torchSheet=null;
loadHouseArt('stair-flashes','./assets/stair/stair-flashes.png',64,EFFECTS.length*16,['sld','qoi']).then(img=>{flashSheet=img;});
loadHouseArt('throne-flame','./assets/stair/throne-flame.png',64,16,['tld','qoi']).then(img=>{torchSheet=img;});
loadHouseArt('stair-bindings', './assets/stair/stair-bindings.png', (Object.keys(RECIPES).length+Object.keys(DISCIPLINES).length)*12, 12, ['sld','qoi']).then(img => { bindingSheet = img; });
const REMNANT_CELL = { squire: 0, knight: 1, cleric: 2, thief: 3, mage: 4, ranger: 5 };
function remnantCell(kind, type) { return kind === 'hero' ? (REMNANT_CELL[type] ?? 0) : (type === 'knight' || type === 'warden' ? 7 : 6); }
async function loadRemnantSheet() {
  // QOI wins here (285 bytes against the PNG's 424); DOI and TLD lost and were not shipped.
  remnantSheet = await loadHouseArt('stair-remnants', './assets/stair/stair-remnants.png', 96, 8, 'qoi');
}

async function loadStairSheet() {
  stairSheet = await loadHouseArt('stair-cast', './assets/stair/stair-cast.png', 72, 240);
}

function blitCell(ctx, col, row, dx, dy, dw, dh) {
  ctx.drawImage(stairSheet, col * 12, row * 16, 12, 16, dx, dy, dw, dh);
}

function launchRisen(list) {
  if (!view || !list) return;
  const mats = fangMaterials();
  for (const cell of list) {
    const across = cell.flight === "across";
    const start = across ? worldOfWall(cell.wall, cell.col, cell.row) : worldOfFloor(cell.x, cell.z);
    const end = across ? wallFlightEnd(cell.wall, cell.col, cell.row) : null;
    const mat = mats[0].clone();
    mat.opacity = 1;
    mat.transparent = true;
    mat.depthWrite = false;
    mat.alphaTest = 0;
    const mesh = new THREE.Mesh(letterGeo, mat);
    const y = across ? start.y : 0.55;
    mesh.position.set(start.x, y, start.z);
    view.scene.add(mesh);
    leaving.push({
      mesh,
      flight: across ? "across" : "viewer",
      wall: cell.wall,
      x: start.x,
      y,
      z: start.z,
      ex: end ? end.x : 0,
      ey: end ? end.y : 0,
      ez: end ? end.z : 0,
      age: 0,
    });
  }
}

function stepLeaving(dt) {
  if (!view) return;
  const cam = view.camera.position;
  for (let i = leaving.length - 1; i >= 0; i--) {
    const item = leaving[i];
    item.age += dt;
    const u = Math.min(1, item.age / 900);
    const ease = u * u * (3 - 2 * u);
    const frame = fangMaterials()[u < 0.25 ? 0 : u < 0.5 ? 1 : u < 0.75 ? 2 : 3];
    if (frame.map) item.mesh.material.map = frame.map;
    if (item.flight === "across") {
      item.mesh.position.set(
        item.x + (item.ex - item.x) * ease,
        item.y + (item.ey - item.y) * ease,
        item.z + (item.ez - item.z) * ease,
      );
      const along = alongOpposite(item.wall, item.mesh.position);
      item.mesh.material.opacity = along <= -0.8 ? 1 : Math.max(0, 1 - (along + 0.8) / 2.2);
    } else {
      const k = ease * 0.82;
      item.mesh.position.set(
        item.x + (cam.x - item.x) * k,
        item.y + (cam.y - item.y) * k,
        item.z + (cam.z - item.z) * k,
      );
      item.mesh.material.opacity = 1;
    }
    const s = 1 + ease * 2.2;
    item.mesh.scale.set(s, s, 1);
    item.mesh.lookAt(view.camera.position);
    if (u >= 1) {
      view.scene.remove(item.mesh);
      leaving.splice(i, 1);
    }
  }
}
const _ax = new THREE.Vector3();
const _ay = new THREE.Vector3();
const _az = new THREE.Vector3();
const _basis = new THREE.Matrix4();
const _qa = new THREE.Quaternion();
const _qb = new THREE.Quaternion();

function smooth(u) {
  const t = Math.min(1, Math.max(0, u));
  return t * t * (3 - 2 * t);
}

function livePose(item) {
  const p = item.where === "wall"
    ? worldOfWall(item.wall, item.col, item.row)
    : worldOfFloor(item.x, item.z);
  return {
    x: p.x,
    y: item.where === "wall" ? p.y : 0.55,
    z: p.z,
    axes: tileAxes(item.where, item.wall),
  };
}

function applyPose(mesh, pose) {
  _ax.set(pose.axes.right[0], pose.axes.right[1], pose.axes.right[2]);
  _ay.set(pose.axes.up[0], pose.axes.up[1], pose.axes.up[2]);
  _az.set(pose.axes.normal[0], pose.axes.normal[1], pose.axes.normal[2]);
  _basis.makeBasis(_ax, _ay, _az);
  mesh.quaternion.setFromRotationMatrix(_basis);
  mesh.position.set(pose.x, pose.y, pose.z);
}

function blendPose(mesh, from, to, k) {
  applyPose(mesh, from);
  _qa.copy(mesh.quaternion);
  applyPose(mesh, to);
  _qb.copy(mesh.quaternion);
  mesh.quaternion.copy(_qa).slerp(_qb, k);
  mesh.position.set(
    from.x + (to.x - from.x) * k,
    from.y + (to.y - from.y) * k,
    from.z + (to.z - from.z) * k,
  );
}

function noteGlide(now) {
  const piece = g && g.piece;
  if (!piece) {
    glide.piece = null;
    glide.u = 1;
    liveShown = [];
    return;
  }
  if (glide.piece !== piece) {
    glide.piece = piece;
    glide.row = piece.row;
    glide.u = 1;
    glide.speed = fallSpeed;
    liveShown = [];
    return;
  }
  if (piece.row !== glide.row) {
    glide.from = liveShown.slice();
    glide.row = piece.row;
    glide.start = now;
    glide.dur = dropInterval(g.level) / fallSpeed;
    glide.speed = fallSpeed;
    glide.u = glide.from.length ? 0 : 1;
  } else if (glide.u < 1 && fallSpeed !== glide.speed) {
    const elapsed = now - glide.start;
    const remain = Math.max(0, glide.dur - elapsed);
    glide.dur = elapsed + remain * (glide.speed / fallSpeed);
    glide.speed = fallSpeed;
  }
  if (glide.u < 1) glide.u = Math.min(1, (now - glide.start) / Math.max(1, glide.dur));
}

const frostCoreGeo = new THREE.PlaneGeometry(1.15, 8.6);
const frostBandGeo = new THREE.PlaneGeometry(1.35, 0.28);
const frostSheetGeo = new THREE.PlaneGeometry(7.5, 1.7);
const sniffGeo = new THREE.PlaneGeometry(0.36, 0.22);
let sniffMat = null;

function dropFrost(wall) {
  const rig = view.frost[wall];
  if (!rig) return;
  view.scene.remove(rig.root);
  rig.core.material.dispose();
  for (const band of rig.bands) band.material.dispose();
  for (const sheet of rig.sheets) sheet.material.dispose();
  if (rig.light.dispose) rig.light.dispose();
  view.frost[wall] = null;
  if (view.stoneMats[wall]) view.stoneMats[wall].emissiveIntensity = 0;
}

function makeFrost(wall) {
  const seat = frostSeat(wall);
  const root = new THREE.Group();
  const core = new THREE.Mesh(frostCoreGeo, new THREE.MeshBasicMaterial({
    color: "#9fd4ff",
    transparent: true,
    opacity: 0.2,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  applyPose(core, { x: seat.glow.x, y: seat.glow.y, z: seat.glow.z, axes: tileAxes("wall", wall) });
  const bands = [];
  for (let i = 0; i < 3; i++) {
    const band = new THREE.Mesh(frostBandGeo, new THREE.MeshBasicMaterial({
      color: "#cfeaff",
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    band.position.z = 0.02;
    core.add(band);
    bands.push(band);
  }
  root.add(core);
  const sheets = [];
  const heights = [1.15, 3.4, 5.6];
  const reach = [1.5, 2.8, 4.2];
  for (let i = 0; i < heights.length; i++) {
    const sheet = new THREE.Mesh(frostSheetGeo, new THREE.MeshBasicMaterial({
      color: "#b7dcff",
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const n = seat.normal;
    applyPose(sheet, {
      x: seat.face.x + n[0] * reach[i],
      y: heights[i],
      z: seat.face.z + n[2] * reach[i],
      axes: frostSheetAxes(wall),
    });
    root.add(sheet);
    sheets.push(sheet);
  }
  const light = new THREE.PointLight("#9fd4ff", 8, 20, 2);
  light.position.set(seat.lamp.x, seat.lamp.y, seat.lamp.z);
  root.add(light);
  view.scene.add(root);
  return { root, core, bands, sheets, light };
}

function stepFrost(now) {
  if (!view || !g) return;
  let any = false;
  for (let wall = 0; wall < 4; wall++) {
    const on = g.wallLock[wall] > 0;
    if (on) any = true;
    if (on && !view.frost[wall]) view.frost[wall] = makeFrost(wall);
    if (!on && view.frost[wall]) dropFrost(wall);
  }
  if (!any) return;
  const pulse = 0.5 + 0.5 * Math.sin(now / 380);
  for (let wall = 0; wall < 4; wall++) {
    const rig = view.frost[wall];
    if (!rig) continue;
    view.stoneMats[wall].emissiveIntensity = 0.16 + 0.2 * pulse;
    rig.light.intensity = 7 + 4 * pulse;
    rig.core.material.opacity = 0.14 + 0.1 * pulse;
    const travel = (now / 1400) % 1;
    rig.bands.forEach((band, i) => {
      const t = (travel + i / rig.bands.length) % 1;
      band.position.y = (t - 0.5) * 8.2;
      band.material.opacity = 0.2 + 0.55 * Math.sin(t * Math.PI);
    });
    rig.sheets.forEach((sheet, i) => {
      sheet.material.opacity = 0.12 + 0.22 * (0.5 + 0.5 * Math.sin(now / 260 + i * 1.4));
    });
  }
}

function stepSniff(now) {
  if (!view || !g) return;
  const dry = drySeconds(g) >= DRY_AFTER;
  if (dry && !sniffMat) {
    sniffMat = new THREE.MeshBasicMaterial({
      color: "#e07a52",
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  }
  if (sniffMat) sniffMat.opacity = dry ? 0.28 + 0.28 * (0.5 + 0.5 * Math.sin(now / 220)) : 0;
  for (const group of [view.floorGroup, view.walls]) {
    for (const tile of group.children) {
      if (!tile.userData || !tile.userData.tile || !tile.userData.devil || tile.userData.live) continue;
      if (tile.userData.baseY == null) tile.userData.baseY = tile.position.y;
      if (!dry) {
        tile.position.y = tile.userData.baseY;
        if (tile.userData.wisp) {
          tile.remove(tile.userData.wisp);
          tile.userData.wisp = null;
        }
        continue;
      }
      const phase = now / 170 + tile.position.x * 2.2 + tile.position.z;
      tile.position.y = tile.userData.baseY + Math.sin(phase) * 0.07;
      if (!tile.userData.wisp && sniffMat) {
        const wisp = new THREE.Mesh(sniffGeo, sniffMat);
        wisp.position.set(0, 0.2, 0.22);
        tile.add(wisp);
        tile.userData.wisp = wisp;
      }
      if (tile.userData.wisp) tile.userData.wisp.position.y = 0.16 + Math.sin(phase * 1.3) * 0.08;
    }
  }
}

function redraw(now) {
  const tilt = visualTilt(g.down);
  view.floorGroup.rotation.x = tilt.rx;
  view.floorGroup.rotation.z = tilt.rz;
  const wasMoving = glide.u < 1;
  noteGlide(now || performance.now());
  const moving = glide.u < 1;
  const floorMenace = devilMenace(g.floor);
  const dry = drySeconds(g) >= DRY_AFTER;
  const menace = Math.max(floorMenace, dry ? 3 : 0);
  const chosen = g.chosenWall == null ? -1 : g.chosenWall;
  if (drawn === g.rev && !moving && !wasMoving && drawnMenace === menace && drawnDry === dry && drawnRim === (g.rim | 0) && drawnWall === chosen) return;
  drawnMenace = menace;
  drawn = g.rev;
  drawnRim = g.rim | 0;
  drawnWall = chosen;
  drawnDry = dry;
  for (const group of [view.floorGroup, view.walls]) {
    for (let i = group.children.length - 1; i >= 0; i--) {
      const child = group.children[i];
      if (child.userData.tile || child.userData.rim) group.remove(child);
    }
  }
  const shown = [];
  let liveN = 0;
  const held = heldSquares(g);
  const staked = stakedTiles(g);
  for (const item of livingCells(g)) {
    const blessing = item.where === "floor" && g.board && !g.board.spentParcels?.has(item.x + ',' + item.z) ? kindAt(g.board, item.x, item.z) : "";
    const hold = item.where === "floor" && !item.cell.live && held.has(item.x + "," + item.z);
    const stake = staked.get(item.cell);
    const cell = blessing || hold || stake != null ? { ...item.cell, blessing, held: hold, ...(stake != null ? { stake } : {}) } : item.cell;
    if (cell.devil) cell.menace = menace;
    const tile = new THREE.Mesh(letterGeo, materialFor(cell));
    tile.userData.tile = 1;
    tile.userData.devil = cell.devil ? 1 : 0;
    tile.userData.live = item.cell.live ? 1 : 0;
    const pose = livePose(item);
    if (item.cell.live) {
      const from = glide.from && glide.from[liveN];
      if (glide.u < 1 && from && glide.from.length === liveShown.length) {
        blendPose(tile, from, pose, smooth(glide.u));
      } else applyPose(tile, pose);
      shown.push(pose);
      liveN++;
    } else applyPose(tile, pose);
    (item.where === "floor" ? view.floorGroup : view.walls).add(tile);
  }
  if ((g.rim | 0) > 0) {
    for (let w = 0; w < 4; w++) {
      const at = worldOfWall(w, 7, g.rim);
      const above = worldOfWall(w, 7, Math.max(0, g.rim - 1));
      const bar = new THREE.Mesh(ironGeo, rimMat);
      bar.userData.rim = 1;
      applyPose(bar, {
        x: at.x,
        y: (at.y + above.y) / 2,
        z: at.z,
        axes: tileAxes("wall", w),
      });
      view.walls.add(bar);
    }
  }
  if (chosen >= 0) {
    const at = worldOfWall(chosen, 7, 0);
    const bar = new THREE.Mesh(rimGeo, pickMat);
    bar.userData.rim = 1;
    applyPose(bar, { x: at.x, y: at.y + 0.35, z: at.z, axes: tileAxes("wall", chosen) });
    view.walls.add(bar);
  }
  liveShown = shown;
}

let nextPainted = null, nextWidth = 0, nextHeight = 0;
function drawNext() {
  const canvas = $("next");
  if (!canvas || !g) return;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(80, Math.floor(rect.width) || canvas.width);
  const h = Math.max(64, Math.floor(rect.height) || canvas.height);
  if (nextPainted === g.next && nextWidth === w && nextHeight === h) return;
  nextPainted = g.next; nextWidth = w; nextHeight = h;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#0c090c";
  ctx.fillRect(0, 0, w, h);
  const piece = g.next;
  if (!piece) return;
  const shape = SHAPES[piece.name];
  let minX = 99, minY = 99, maxX = 0, maxY = 0;
  for (const c of shape) {
    if (c.x < minX) minX = c.x;
    if (c.y < minY) minY = c.y;
    if (c.x > maxX) maxX = c.x;
    if (c.y > maxY) maxY = c.y;
  }
  const cell = 16;
  const step = cell + 2;
  const ox = Math.floor((w - (maxX - minX + 1) * step) / 2);
  const oy = Math.floor((h - (maxY - minY + 1) * step) / 2);
  ctx.font = "8px " + INK;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  shape.forEach((c, i) => {
    const letter = piece.cells[i];
    const x = ox + (c.x - minX) * step;
    const y = oy + (c.y - minY) * step;
    ctx.fillStyle = letter.ice ? "#2f6fbe" : letter.devil ? "#8f2430" : (letter.rime | 0) > 0 ? "#9fb8c0" : "#c4b49a";
    ctx.fillRect(x, y, cell, cell);
    if(letter.alternates?.length)paintChance(ctx,x,y,cell,letter.alternates.length);
    if (letter.carved) {
      ctx.fillStyle = "#5a3a22";
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#1a1218";
      ctx.fillRect(x + 4, y + cell - 3, cell - 8, 1);
    }
    ctx.fillStyle = "#1a1218";
    ctx.fillText(letter.letter, x + cell / 2, y + cell / 2 + 1);
  });
}

const ghost = new WeakMap();

function approach(ref, tx, ty, dt) {
  let at = ghost.get(ref);
  if (!at) {
    at = { x: tx, y: ty };
    ghost.set(ref, at);
    return at;
  }
  const max = Math.max(1, dt * 0.08);
  at.x = Math.round(at.x + Math.max(-max, Math.min(max, tx - at.x)));
  at.y = Math.round(at.y + Math.max(-max, Math.min(max, ty - at.y)));
  return at;
}

function lifeBar(ctx, x, y, hp, max) {
  ctx.fillStyle = "#1a1218";
  ctx.fillRect(x, y, 12, 2);
  ctx.fillStyle = hp * 2 < max ? "#8f3b3b" : "#6e8f78";
  ctx.fillRect(x, y, DETAIL.meter(hp, max, 12), 2);
}

function drawMark(now) {
  const host = $("mark");
  const deck = $("deck");
  if (!host || !deck || deck.classList.contains("hidden")) return;
  if (host.childElementCount !== MARK.length) {
    host.textContent = "";
    for (const ch of MARK) {
      const span = document.createElement("span");
      span.textContent = ch === " " ? "\u00a0" : ch;
      host.appendChild(span);
    }
  }
  for (let i = 0; i < MARK.length; i++) {
    const pose = markPose(now, i);
    const span = host.children[i];
    span.style.top = pose.y + "px";
    span.style.color = pose.color;
  }
}

function drawShaft(now, dt) {
  const canvas = $("shaft");
  const slot = $("shaft-slot");
  if (!canvas || !g) return;
  const floors = g.tomb.floors.length;
  const w = Math.max(80, Math.floor((slot && slot.clientWidth) || canvas.clientWidth || 280));
  const h = floors * 46 + 12;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  canvas.style.width = "100%";
  canvas.style.height = h + "px";
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#100c10";
  ctx.fillRect(0, 0, w, h);
  const frame = stairFrame(g.tomb, w, h, g.buildFloor | 0);
  const tick = Math.floor(now / 140);
  for (const fl of frame) {
    const roomH = Math.max(8, fl.platform - fl.top);
    ctx.fillStyle = fl.throne ? "#3a2428" : (fl.selected ? "#342820" : "#241c20");
    ctx.fillRect(20, fl.top, w - 40, roomH);
    ctx.fillStyle = fl.throne ? "#4a3034" : "#3a2c32";
    for (let y = fl.top + 8; y < fl.platform - 6; y += 8) {
      const inset = ((y / 8) & 1) ? 28 : 22;
      ctx.fillRect(inset, y, w - inset - 22, 1);
    }
    const lx = fl.ladder === "left" ? 4 : w - 16;
    ctx.fillStyle = "#5a463c";
    ctx.fillRect(lx, fl.top, 2, roomH);
    ctx.fillRect(lx + 10, fl.top, 2, roomH);
    ctx.fillStyle = "#c4b49a";
    for (let y = fl.top + 4; y < fl.platform - 2; y += 6) ctx.fillRect(lx, y, 12, 2);
    const lampX = fl.ladder === "left" ? w - 36 : 28;
    const flick = tick & 1;
    ctx.fillStyle = "#c4b49a";
    ctx.fillRect(lampX, fl.top + 2, 2, 5);
    ctx.fillStyle = flick ? "#f3e2a4" : "#8f3b3b";
    ctx.fillRect(lampX - 2, fl.top + 7, 6, 3 + flick);
    ctx.fillStyle = "#5a463c";
    ctx.fillRect(4, fl.platform, w - 8, 7);
    ctx.fillStyle = fl.selected ? "#f3e2a4" : "#c4b49a";
    ctx.fillRect(4, fl.platform, w - 8, 2);
    if (fl.trap) {
      const uses = fl.spike || 3;
      const gap = uses >= 3 ? 10 : uses === 2 ? 16 : 26;
      const tooth = uses >= 3 ? 2 : uses === 2 ? 3 : 4;
      if (stairSheet) {
        for (let x = 32; x < w - 28; x += gap) blitCell(ctx, tooth, PROP_ROW, x, fl.platform - 12, 8, 12);
      } else {
        ctx.fillStyle = uses >= 3 ? "#8f3b3b" : uses === 2 ? "#a85a4a" : "#c4b49a";
        for (let x = 32; x < w - 28; x += gap) ctx.fillRect(x, fl.platform - 6, 2, 6);
      }
    }
    // Cage hangs right of centre, the stone left of it, the blade wheel stands mid-landing.
    if (fl.cage > 0) paintCage(ctx, Math.floor(w * 0.64), fl.top + 24, 12);
    if (fl.stone > 0) paintStone(ctx, Math.floor(w * 0.36), fl.top + 2);
    if (fl.rubble > 0) paintRubble(ctx, Math.floor(w * 0.36), fl.platform, fl.rubble);
    if (fl.blades > 0) paintBlades(ctx, Math.floor(w * 0.5) - 6, fl.platform, fl.blades, fl.spin * 3 + (tick & 1));
    if (fl.censer > 0) {
      const cx = fl.ladder === "left" ? w - 52 : 40;
      if (stairSheet) blitCell(ctx, 0, PROP_ROW, cx, fl.platform - 16, 12, 16);
      else {
        ctx.fillStyle = "#5a463c";
        ctx.fillRect(cx, fl.platform - 8, 10, 6);
        ctx.fillStyle = tick & 1 ? "#f3e2a4" : "#c47a3a";
        for (let i = 0; i < Math.min(4, fl.censer); i++) ctx.fillRect(cx + 1 + i * 2, fl.platform - 12 - (i & 1), 2, 4);
      }
    }
    if (fl.bell > 0) {
      const bx = Math.floor(w / 2) - 4;
      if (stairSheet) blitCell(ctx, 1, PROP_ROW, bx, fl.top + 10, 12, 16);
      else {
        ctx.fillStyle = "#f3e2a4";
        ctx.fillRect(bx + 3, fl.top + 12, 2, 3);
        ctx.fillRect(bx, fl.top + 15, 8, 6);
        ctx.fillRect(bx + 3, fl.top + 21, 2, 3);
      }
    }
    if (!fl.throne && fl.threat > 0 && fl.platform - fl.top > 28) {
      ctx.fillStyle = "#c4b49a";
      ctx.font = "8px " + INK;
      ctx.textAlign = "right";
      ctx.textBaseline = "top";
      ctx.fillText(String(fl.threat), w - 22, fl.top + 2);
    }
    if (fl.throne) {
      const seat = Math.floor(w * 0.42);
      ctx.fillStyle = "#6a3030";
      ctx.fillRect(seat, fl.platform - 16, 28, 16);
      ctx.fillStyle = "#f3e2a4";
      ctx.fillRect(seat + 4, fl.platform - 8, 20, 3);
      ctx.fillRect(seat + 10, fl.platform - 26, 8, 12);
      ctx.fillRect(seat, fl.platform - 16, 3, 16);
      ctx.fillRect(seat + 25, fl.platform - 16, 3, 16);
      const frame=Math.floor((g.clock||0)*8)%4;
      for(const x of [seat-16,seat+30]){
        if(torchSheet)ctx.drawImage(torchSheet,frame*16,0,16,16,x,fl.platform-20,16,16);
        else paintTorch(ctx,frame,x,fl.platform-20);
      }
    }
    const label = fl.throne ? "throne" : String(fl.i);
    ctx.font = "8px " + INK;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    const tw = ctx.measureText(label).width;
    const tx = Math.round((w - tw) / 2);
    const ty = fl.top + 2;
    if (ty + 9 < fl.platform - 18) {
      ctx.fillStyle = "#100c10";
      ctx.fillRect(tx - 1, ty, tw + 2, 9);
      ctx.fillStyle = "#efe6d6";
      ctx.fillText(label, tx, ty);
    }
    const cast = (actor) => {
      const at = approach(actor.ref, actor.x, actor.y, dt || 16);
      let pose = actor.pose;
      if (at.y < fl.platform - 2 && pose !== "strike") pose = "climb";
      const row = CAST_ROW[actor.type];
      let head;
      if (stairSheet && row != null) {
        const col = (POSE_COL[pose] || 0) + (tick & 1);
        const dx = Math.round(at.x);
        const dy = Math.round(at.y - 16);
        ctx.save();
        if (actor.face < 0) {
          ctx.translate(dx + 12, dy);
          ctx.scale(-1, 1);
          blitCell(ctx, col, row, 0, 0, 12, 16);
        } else blitCell(ctx, col, row, dx, dy, 12, 16);
        ctx.restore();
        head = dy;
      } else head = paintActor(ctx, at.x, at.y, actor.type, pose, tick, actor.face, 2);
      if (head - 3 > fl.top + 10) lifeBar(ctx, at.x, head - 3, actor.hp, actor.max);
      if ((actor.ref.caged | 0) > 0) paintCagedBars(ctx, Math.round(at.x), Math.round(at.y));
      const d = actor.ref;
      for(const m of flashes.observe(d,g.clock||0)){
        ctx.save();ctx.globalAlpha=m.alpha;
        if(flashSheet)ctx.drawImage(flashSheet,m.frame*16,EFFECTS.indexOf(m.kind)*16,16,16,at.x-3,head-6,22,22);
        else paintFlash(ctx,m.kind,m.frame,at.x-3,head-6,22);
        ctx.restore();
      }
      paintChargePips(ctx,d,at.x-5,at.y+7);
      const combatMarks = combatInk.observe(d, g.clock || 0);
      combatMarks.forEach((m, i) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - ((g.clock || 0) - m.at) / 1.25);
        ctx.fillStyle = m.kind === 'mana' ? '#a7ceff' : m.delta > 0 ? '#a5efbb' : '#ff9a8c';
        ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center';
        ctx.fillText((m.delta > 0 ? '+' : '') + m.delta + (m.kind === 'mana' ? 'm' : ''), at.x + 6 + (i - 1) * 14, head - 5 - ((g.clock || 0) - m.at) * 9);
        ctx.restore();
      });
      if (d.maxMana > 0) {
        ctx.fillStyle = '#24213b'; ctx.fillRect(at.x, at.y + 2, 12, 2);
        ctx.fillStyle = '#91b7eb'; ctx.fillRect(at.x, at.y + 2, DETAIL.meter(d.mana, d.maxMana, 12), 2);
      }
      if (d.mail) { ctx.fillStyle = '#bdd1d4'; ctx.fillRect(at.x - 2, head + 7, 2, 6); }
      if (d.binding) {
        if (bindingSheet) ctx.drawImage(bindingSheet, RECIPES[d.binding].kind * 12, 0, 12, 12, at.x - 13, head + 4, 10, 10);
        else paintBinding(ctx, d.binding, at.x - 13, head + 4, 10);
      }
      if(d.discipline){
        if(bindingSheet)ctx.drawImage(bindingSheet,(Object.keys(RECIPES).length+Object.keys(DISCIPLINES).indexOf(d.discipline))*12,0,12,12,at.x+16,head+4,10,10);
        else paintDiscipline(ctx,d.discipline,at.x+16,head+4,10);
      }
      if (d.edge) { ctx.fillStyle = '#e8b84a'; ctx.fillRect(at.x + 13, head + 5, 1, 8); }
      if (d.crown) { ctx.fillStyle = '#e8b84a'; ctx.fillRect(at.x + 2, head - 1, 8, 2); }
      if (d.salt) { ctx.fillStyle = '#e0e8ee'; ctx.fillRect(at.x - 3, head + 2, 2, 2); }
      const tier = tierOf(d);
      if (tier) {
        // Rank I-V: chevrons above the life bar (rockers at IV, a star at V) and a numbered square.
        const tall = Math.min(3, tier) * 2 + 1 + (tier >= 4 ? 3 : 0);
        paintChevrons(ctx, tier, Math.round(at.x) + 1, head - 5 - tall, 1);
        paintRankSquare(ctx, tier, Math.round(at.x) - 11, head - 4, 1);
      }
      if (d.lamp > 0) {
        ctx.fillStyle = DETAIL.pulse(tick, 8) > 400 ? '#f3e2a4' : '#ba8754';
        ctx.fillRect(at.x + 13, head + 10, 3, 3);
      }
      if (fl.selected && fl.defenders[g.aim | 0] === actor) {
        ctx.strokeStyle = '#f3e2a4'; ctx.strokeRect(Math.round(at.x) - 4, head - 2, 20, 20);
      }
    };
    for (const r of fl.remnants || []) {
      if (remnantSheet) {
        ctx.save();
        ctx.globalAlpha = Math.max(0.15, r.fade);
        ctx.drawImage(remnantSheet, remnantCell(r.kind, r.type) * 12, 0, 12, 8, r.x, r.y - 8, 12, 8);
        ctx.restore();
      } else paintRemnant(ctx, r.x, r.y, r.kind, r.type, r.fade);
    }
    for (const d of fl.defenders) cast(d);
    for (const hero of fl.heroes) cast(hero);
  }
}

// The length ladder on the glass: the longest word and how many reached four letters.
function ladderLine(game) {
  const lengths = game.lengths || {};
  let all = 0, long = 0;
  for (const [n, k] of Object.entries(lengths)) { all += k; if (+n >= 4) long += k; }
  if (!all) return "Longest word: none yet";
  return "Longest " + game.longest + " · " + long + " of " + all + " had four letters or more (" + JOBS.share(long, all) + "%)";
}

// The fall lines. Go picks which one a fallen hero gets, from kind, landing and wave.
const FALL_LINES = [
  (h, n) => "The " + h + " falls on landing " + n + ". The stair keeps the bones.",
  (h, n) => "A " + h + " breaks on landing " + n + ".",
  (h, n) => "Landing " + n + " holds. The " + h + " does not rise.",
  (h, n) => "The " + h + " goes down on landing " + n + ", and stays.",
];
function tellFallen() {
  const fallen = g && g.tomb && g.tomb.fallen;
  if (!fallen || !fallen.length) return;
  const lines = fallen.splice(0).map((f) => FALL_LINES[JOBS.epitaph(f.kind, f.floor, f.wave) & 3](f.type, f.floor));
  g.message = (g.message ? g.message + " " : "") + lines.join(" ");
}

function hud() {
  $("score").textContent = String(g.score);
  $("level").textContent = String(g.level);
  const chip = $("padscore");
  if (chip) chip.textContent = g.score + " · L" + g.level + (building ? " · stones wait" : "");
  $("round").textContent = g.theme ? "Round " + g.round + " · " + g.theme.name : "";
  const rimEl = $("rimstat");
  if (rimEl) {
    if (g.ironPay && g.rim > 0) rimEl.textContent = "Iron line, " + g.rim + " down";
    else if (g.ironPay && g.honey > 0) rimEl.textContent = "Quiet · " + Math.ceil(g.honey) + 's';
    else if (drySeconds(g) >= DRY_AFTER) rimEl.textContent = g.ironPay ? "Iron pay · red squares grow bold" : "Red squares grow bold";
    else if (g.ironPay) rimEl.textContent = "Open rim, iron pay";
    else rimEl.textContent = "Open rim";
  }
  $("mission").textContent = g.missionLine || "";
  // Longer topic words first: the hint points at five letters and more.
  $('topicwords').textContent = g.theme ? 'Try ' + [...(topicHints[g.theme.id] || g.theme.words.filter(w=>w.length>=4))].filter(w=>g.dict.has(w)).sort((a,b)=>b.length-a.length).slice(0,5).join(' · ') : '';
  const carvedNow = (g.piece && g.piece.cells.find(c => c.carved)) || (g.next && g.next.cells.find(c => c.carved));
  $('shortnote').textContent = carvedNow ? 'Carved: ' + carvedNow.carved + '. Lay the rest at the open end.' : 'Short words: take, or stake for three drops. Track every wager below.';
  const nextWarningKey = [g.rev, Math.floor(g.clock || 0), Math.ceil(g.honey || 0), g.rim, g.ironPay].join(':');
  if (nextWarningKey !== warningKey) { warningKey = nextWarningKey; warningState = warningReadout(g); }
  const warningEl = $('hazardstat');
  warningEl.textContent = warningState.text;
  warningEl.style.color = warningState.urgent ? '#ff9a8c' : '#b7d7e3';
  warningEl.hidden = !warningState.text;
  $("parcelstat").textContent = 'Fresh parcels in ' + JOBS.countdown(g.board.clearWaves || 0) + ' clears';
  $("ladder").textContent = ladderLine(g);
  $("tip").textContent = DOWN_NAME[g.down];
  if (g.message && g.message !== wordMark) {
    wordMark = g.message;
    logLines.unshift(g.message);
    if (logLines.length > 14) logLines.length = 14;
    $("words").textContent = logLines.join("\n");
    $("words").scrollTop = 0;
    if (started) blip();
  }
  $("bones").textContent = String(g.tomb.bank.bones);
  $("ichor").textContent = String(g.tomb.bank.ichor);
  $("relics").textContent = String(g.tomb.bank.relics);
  $("shards").textContent = String(g.tomb.bank.shards);
  $("best").textContent = String(rememberBest(g.score));
  if (g.toast) {
    $("toast").textContent = g.toast;
    g.toast = "";
  }
  const purse = g.tomb.bank;
  const gates = Object.keys(g.tallies || {}).sort().map((k) => k + (g.tallies[k] | 0)).join(",");
  const landing = g.tomb.floors[g.buildFloor];
  const status = landing ? JSON.stringify([landing.trap, landing.spike, landing.censer, landing.bell, landing.cage, landing.stone, landing.blades, landing.defenders.map(d => [d.type,d.hp,d.max,d.mana,d.mail,d.edge,d.crown,d.salt,d.lamp,d.vet,d.scars,d.binding,d.discipline,d.ward,d.cries,d.mendTicks,d.embers,d.reserve,d.watchWard,d.watchTicks,d.lastStand,d.studyTicks,d.thorns,d.keen,d.keenTicks,d.tier])]) : '';
  const mark = [g.tomb.floors.length, g.buildFloor, g.aim | 0, purse.bones, purse.ichor, purse.relics, purse.shards, gates, status].join(":");
  if (mark !== shopMark) {
    shopMark = mark;
    landings();
    for (const b of $("build").querySelectorAll("[data-buy]")) {
      const cost = COSTS[b.dataset.buy];
      if (!cost) {
        b.disabled = false;
        b.style.opacity = "1";
        continue;
      }
      const trap = TRAPS[b.dataset.buy];
      if (trap) { const q = trapQuote(g.tomb, g.buildFloor, b.dataset.buy), open = q.ok && canAfford(purse, cost); b.title = trap.hint + (q.ok ? '' : ' ' + q.why); b.disabled = !open; b.style.opacity = open ? "1" : "0.4"; continue; }
      const recipe = RECIPES[b.dataset.buy];
      const discipline=DISCIPLINES[b.dataset.buy];
      const q = recipe ? craftQuote(g.tomb, g.buildFloor, b.dataset.buy, g.aim | 0, g.tallies) : discipline ? trainingQuote(g.tomb,g.buildFloor,b.dataset.buy,g.aim|0) : null;
      const open = q ? q.ok : gateOpen(g.tallies, b.dataset.buy) && canAfford(purse, cost);
      if (recipe) b.title = recipe.hint + (q.ok ? '' : ' ' + q.why);
      if(discipline)b.title=discipline.hint+(q.ok?'':' '+q.why);
      b.disabled = !open;
      b.style.opacity = open ? "1" : "0.4";
    }
  }
  if (g.over) showEnd();
}

function fillHall(list, board) {
  list.replaceChildren();
  for (const row of board) {
    const li = document.createElement("li");
    if (row.empty) li.classList.add("hall-empty");
    const place = document.createElement("span");
    place.textContent = String(row.place).padStart(2, "0");
    const name = document.createElement("span");
    name.textContent = row.name;
    const score = document.createElement("span");
    score.className = "hall-score";
    score.textContent = row.empty ? "—" : String(row.score);
    li.append(place, name, score);
    list.append(li);
  }
}

function paintHall() {
  const roll = $("hall-roll");
  const clone = $("hall-clone");
  const win = $("hall-window");
  if (!roll || !clone) return;
  const board = hallBoard(readHall());
  fillHall(roll, board);
  fillHall(clone, board);
  if (win) win.scrollTop = 0;
}

function hallHeld(win) {
  if (win.matches(":hover") || win.matches(":focus-within")) return true;
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
  catch { return false; }
}

function stepHall(dt) {
  const deck = $("deck");
  const cardEl = $("hall-card");
  const win = $("hall-window");
  if (!deck || !cardEl || !win) return;
  if (deck.classList.contains("hidden") || !cardEl.classList.contains("on")) return;
  const next = hallGlide(win.scrollTop, win.scrollHeight, win.clientHeight, dt, hallHeld(win));
  if (next !== (win.scrollTop | 0)) win.scrollTop = next;
}

// X on the twenty wipes the stone. The first press asks, a second within four seconds wipes.
let wipeAsked = 0;
const HALL_NOTE = "X wipes the stone. Press it twice.";

function onHallCard() {
  const cardEl = $("hall-card");
  return !!(cardEl && cardEl.classList.contains("on"));
}

function askWipe() {
  const note = $("hall-note");
  const now = performance.now();
  if (wipeAsked && now - wipeAsked < 4000) {
    wipeAsked = 0;
    wipeScores();
    paintHall();
    $("best").textContent = "0";
    if (note) note.textContent = "The stone is smooth again.";
    return true;
  }
  wipeAsked = now;
  if (note) note.textContent = "Press X again to wipe the twenty and the best.";
  setTimeout(() => {
    if (wipeAsked === now) {
      wipeAsked = 0;
      if (note && note.textContent.startsWith("Press X again")) note.textContent = HALL_NOTE;
    }
  }, 4000);
  return false;
}

// The deck keeps its own keys. Up, Down, Page and Home/End read the card that is open.
function scrollCard(e) {
  const step = { ArrowUp: -40, ArrowDown: 40, PageUp: -0.9, PageDown: 0.9, Home: -1e6, End: 1e6 }[e.code];
  if (step === undefined) return false;
  e.preventDefault();
  const on = document.querySelector(".card.on");
  if (!on) return true;
  const box = on.id === "hall-card" ? $("hall-window") : on;
  const dy = Math.abs(step) < 1 ? step * box.clientHeight : step;
  box.scrollTop = Math.max(0, Math.min(box.scrollHeight - box.clientHeight, box.scrollTop + dy));
  return true;
}

function placeCarve(before) {
  const carve = $("carve");
  if (carve && before && carve.nextElementSibling !== before) before.before(carve);
}

function armCarve() {
  const stand = !!(g && hallQualifies(g.score, readHall()));
  $("carve").classList.toggle("hidden", !stand);
  if (stand) {
    $("initials").value = "";
    $("carveNote").textContent = "This score stands among the twenty. Carve three letters.";
    setTimeout(() => { try { $("initials").focus(); } catch { /* the letters can still be typed */ } }, 0);
  }
  return stand;
}

function showEnd() {
  if (endOpen) return;
  endOpen = true;
  scoreKept = false;
  paused = false;
  $("pause").classList.add("hidden");
  const title = g.over === "throne" ? "The throne is taken" : "A stone stands out of the top";
  $("endTitle").textContent = title;
  $("endScore").textContent = "Score " + g.score + ". " + ladderLine(g) + ".";
  placeCarve($("end-actions"));
  armCarve();
  $("end").classList.remove("hidden");
}

function openPause() {
  if (!started || !g || g.over || endOpen) return;
  paused = true;
  $("pauseScore").textContent = "Score " + g.score;
  placeCarve($("pause-actions"));
  armCarve();
  $("pause").classList.remove("hidden");
}

function closePause() {
  paused = false;
  $("pause").classList.add("hidden");
  placeCarve($("end-actions"));
  if (!endOpen) $("carve").classList.add("hidden");
}

function keepScore() {
  if (scoreKept || !g) return;
  scoreKept = true;
  if (hallQualifies(g.score, readHall())) carveHall(g.score, $("initials") ? $("initials").value : "");
  paintHall();
}

let resettingRun=false;
async function resetRun() {
  if(resettingRun)return false;
  resettingRun=true;
  try{
    const opening=openingFromTicket(await reserveOpening());
  if (ambience) ambience.reset();
  g = createGame(dict, opening.seed, opening);
  g.wagers.mode=readWagerMode();
  paused = false;
  building = false;
  wordMark = "";
  shopMark = "";
  logLines.length = 0;
  keys.clear();
  $("words").textContent = "";
  $("shopnote").textContent = "";
  $("pause").classList.add("hidden");
  $("end").classList.add("hidden");
  endOpen = false;
  scoreKept = false;
  return true;
  }catch(e){console.error(e);$("toast").textContent='The next opening could not be remembered. Try again.';return false;}
  finally{resettingRun=false;}
}

async function playAgain() {
  keepScore();
  if(!await resetRun())return;
  started = true;
  $("deck").classList.add("hidden");
  spawn(g);
  holdWell();
}

async function leaveWell() {
  keepScore();
  if(!await resetRun())return;
  started = false;
  $("deck").classList.remove("hidden");
  showCardIndex(0);
}

function landings() {
  const host = $("landings");
  host.innerHTML = "";
  let line = "";
  g.tomb.floors.forEach((fl, i) => {
    if (i === 0) return;
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = String(i);
    b.setAttribute("aria-label", "Landing " + i);
    if (g.buildFloor === i) {
      b.style.borderColor = "#f3e2a4";
      const who = (fl.defenders || []).map((d) => d.type).join(" ");
      const bits = ["Landing " + i];
      if (who) bits.push(who);
      if (fl.trap) bits.push("spikes " + (fl.spike || 3));
      if ((fl.censer | 0) > 0) bits.push("censer " + fl.censer);
      if ((fl.cage | 0) > 0) bits.push("cage set");
      if ((fl.stone | 0) > 0) bits.push("stone hung");
      if ((fl.blades | 0) > 0) bits.push("blades " + fl.blades);
      if ((fl.bell | 0) > 0) bits.push("bell");
      const aimed = (fl.defenders || [])[g.aim | 0];
      if (aimed) {
        bits.push('aim ' + aimed.type + ' ' + aimed.hp + '/' + aimed.max + ' life');
        if (aimed.maxMana) bits.push(aimed.mana + '/' + aimed.maxMana + ' mana');
        for (const [key, label] of [['mail','mail'], ['edge','edge'], ['crown','crown'], ['salt','salt']]) if (aimed[key]) bits.push(label);
        if (aimed.vet) { const tier = tierOf(aimed), next = nextRankScars(tier); bits.push('veteran ' + ROMAN[tier] + ' · ' + (aimed.scars | 0) + ' scars' + (next ? ', ' + ROMAN[tier + 1] + ' at ' + next : '')); }
        if (!aimed.vet && (aimed.scars | 0) > 0) bits.push('scars ' + aimed.scars);
        if (aimed.lamp) bits.push('lamp ' + aimed.lamp);
        if (aimed.binding) bits.push(RECIPES[aimed.binding].name);
        if(aimed.ward)bits.push('ward '+aimed.ward);
        if(aimed.cries)bits.push('cries '+aimed.cries);
        if(aimed.binding==='emberedge')bits.push('embers '+(aimed.embers|0));
        if(aimed.binding==='saltglass')bits.push('reserve '+(aimed.reserve|0));
        if(aimed.binding==='ashcrown')bits.push('shadow lives '+(aimed.lastStand|0));
        if(aimed.binding==='thornsalt')bits.push('thorns '+(aimed.thorns|0));
        if(aimed.discipline)bits.push(DISCIPLINES[aimed.discipline].name);
        if(aimed.discipline==='patient'){const left=4-(aimed.mendTicks|0);bits.push('mend in '+left+' step'+(left===1?'':'s'));}
        if(aimed.discipline==='vigilant'){const left=4-(aimed.watchTicks|0);bits.push('ward '+(aimed.watchWard|0)+' / next in '+left+' step'+(left===1?'':'s'));}
        if(aimed.discipline==='studious'){const left=4-(aimed.studyTicks|0);bits.push('mana in '+left+' step'+(left===1?'':'s'));}
        if(aimed.discipline==='keening'){const left=4-(aimed.keenTicks|0);bits.push('keen '+(aimed.keen|0)+' / next in '+left+' step'+(left===1?'':'s'));}
      }
      const hold = threatMark((fl.defenders || []).length, fl.trap ? (fl.spike == null ? 3 : fl.spike) : 0, fl.censer | 0);
      if (hold) bits.push("holds " + hold);
      line = bits.join(" · ");
    }
    onPress(b, () => { g.buildFloor = i; g.aim = 0; shopMark = ""; landings(); });
    host.appendChild(b);
  });
  const note = $("landingline");
  if (note) note.textContent = line;
}

function march(dt) {
  if (!started || paused || building || !g || g.over) return;
  const step = Math.min(0.05, dt / 1000);
  for (const fl of g.tomb.floors) {
    for (const d of fl.defenders) {
      if (d.type === "warden") { d.pace = 0.5; d.dir = 1; continue; }
      const dir = d.dir || 1;
      d.pace = (d.pace || 0) + step * 0.55 * dir;
      if (d.pace >= 1) { d.pace = 1; d.dir = -1; }
      else if (d.pace <= 0) { d.pace = 0; d.dir = 1; }
      else d.dir = dir;
    }
  }
}

function shopSay(ok, why, done) {
  $("shopnote").textContent = ok ? (done || "Set.") : why;
  shopMark = "";
}

function shutMark(ware) {
  const mark = gateFor(ware);
  if (!mark || gateOpen(g.tallies, ware)) return "";
  return "The " + mark.id + " mark has not been scored.";
}

function wareWhy(buy) {
  const fl = g.tomb.floors[g.buildFloor];
  const d = fl && fl.defenders[g.aim | 0];
  if (buy === "oil") return "The spikes will not take oil.";
  if (buy === "banner") return "The landing is already wide.";
  if (buy === "brand") return "The brand is already on them.";
  if (buy === "nail") return "No one stands on that landing.";
  if (!d || d.hp <= 0) return "Aim a living defender.";
  if (buy === "phial" && d.type !== "hexer") return "That one does not drink mana.";
  if (buy === "phial") return "The phial is already full.";
  if (buy === "can") return "That one is already whole.";
  if (!canAfford(g.tomb.bank, WARES[buy])) return "The purse will not cover it.";
  return "That one already wears it.";
}

// A move resets the lock delay, at most MOVE_RESETS times per stone, so a stone resting on the
// floor can be placed with care but not held up forever.
const MOVE_RESETS = 15;
let resetPiece = null, resets = 0;
function moved() {
  if (!g || !g.piece) return;
  if (resetPiece !== g.piece) { resetPiece = g.piece; resets = 0; }
  if (resets >= MOVE_RESETS) return;
  resets++;
  lockAt = 0;
}

const STEALS = new Set([
  "Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
  "PageUp", "PageDown", "Home", "End", "Tab", "Backspace",
  "AltLeft", "AltRight",
]);

function matchOn() {
  return $("deck").classList.contains("hidden");
}

function holdWell() {
  const well = $("well");
  well.tabIndex = -1;
  try { well.focus({ preventScroll: true }); } catch (_) { /* the glass can still take the next key */ }
}

function readingHall(e) {
  return !!(e.target && e.target.closest && e.target.closest("#hall-window"));
}

function carvingLetters(e) {
  return !!(e.target && e.target.closest && e.target.closest("#carve"));
}

function onKey(e) {
  if(g?.wordChoiceActive){if((e.code==='Enter'||e.code==='Space')&&e.target?.closest?.('#word-choice')&&e.target.tagName==='BUTTON')return;e.preventDefault();if(e.repeat)return;if(e.code==='Tab'){const buttons=[...$('word-choice').querySelectorAll('button')],at=buttons.indexOf(document.activeElement);buttons[(at+(e.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus();}else if(e.code==='KeyY')answerWordChoice(pendingWagers(g)[0]?.id,true);else if(e.code==='KeyN'||e.code==='Escape')answerWordChoice(pendingWagers(g)[0]?.id,false);return;}
  if (!$("end").classList.contains("hidden")) return;
  const reading = readingHall(e);
  const carving = carvingLetters(e);
  if (matchOn() && !reading && !carving) {
    const back = e.altKey && (e.code === "ArrowLeft" || e.code === "ArrowRight");
    if (STEALS.has(e.code) || back) e.preventDefault();
  }
  if (e.repeat && !["KeyA", "KeyD", "ArrowLeft", "ArrowRight", "KeyS", "ArrowDown"].includes(e.code)) return;
  if (!$("deck").classList.contains("hidden")) {
    if (e.code === "KeyX" && onHallCard()) { askWipe(); return; }
    if (reading) return;
    if (scrollCard(e)) return;
    if (e.code === "Enter") begin();
    if (e.code === "ArrowRight") showCard(1);
    if (e.code === "ArrowLeft") showCard(-1);
    return;
  }
  if (carving && e.code !== "Escape") return;
  if (e.code === "Escape") {
    if (paused) closePause();
    else openPause();
    return;
  }
  if (paused) return;
  if (e.code === "KeyB") {
    building = !building;
    const note = $("shopnote");
    if (building) note.textContent = "The stones wait.";
    else if (note.textContent === "The stones wait.") note.textContent = "";
    return;
  }
  if (e.code === "Tab") {
    e.preventDefault();
    camName = cycleCamera(camName);
    applyCamera(view.camera, camName);
    return;
  }
  keys.add(e.code);
  if (!g || g.over) return;
  if (e.code === "Space") {
    e.preventDefault();
    beginRush(g);
    return;
  }
  if (g.rush) return;
  // Up is one clockwise turn per press. A held key must not keep spinning.
  if (e.code === "ArrowUp") {
    if (!e.repeat && rotate(g, 1)) moved();
    return;
  }
  if (e.code === "KeyQ") { if (rotate(g, 1)) moved(); }
  if (e.code === "KeyE") { if (rotate(g, -1)) moved(); }
  if (e.code === "KeyZ" || e.code === "ShiftLeft" || e.code === "ShiftRight") { if (transfer(g, 1)) moved(); }
  if (e.code === "KeyF") tip(g, 1);
  if (e.code === "KeyV") tip(g, -1);
  if (e.code === "KeyR" && !e.repeat && started) {
    if (g.chosenWall >= 0) quarterWall(g, g.chosenWall);
    else quarter(g);
  }
}

const wagerUI=createWagerUI({game:()=>g,started:()=>started,freeze:()=>{keys.clear();lockAt=0;dropAcc=0;},onClear:()=>{rises.points('+'+g.gained);if(!muted)voices.word();g.gained=0;g.gainWords=0;hud();}});
const updateWordChoices=now=>wagerUI.update(now);
const answerWordChoice=(id,stake)=>wagerUI.answer(id,stake);

function begin() {
  primeVoices();
  if (!g || !view) {
    startArmed = true;
    return;
  }
  $("deck").classList.add("hidden");
  if (!started) armMode(g, modeChoice);
  holdWell();
  if (!started) {
    spawn(g);
    started = true;
    if (!muted && drone) drone.play().catch(() => {});
  }
}

let card = 0;
let demoStamp = 0;
function showCardIndex(i) {
  const cards = [...document.querySelectorAll(".card")];
  if (!cards.length) return;
  card = ((i % cards.length) + cards.length) % cards.length;
  cards.forEach((el, n) => el.classList.toggle("on", n === card));
  demoStamp = performance.now();
}
function showCard(dir) {
  showCardIndex(card + dir);
}

let padDrop = false;
let padTurn = false;
function pollPad(now) {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  let drop = false;
  let turn = false;
  for (const pad of pads) {
    if (!pad) continue;
    const ax = pad.axes[0] || 0;
    if (!g.rush && ax < -0.5) tryDas(-1, now);
    else if (!g.rush && ax > 0.5) tryDas(1, now);
    if (pad.buttons[0] && pad.buttons[0].pressed) drop = true;
    if (!g.rush && pad.buttons[1] && pad.buttons[1].pressed) turn = true;
  }
  if (drop && !padDrop) beginRush(g);
  if (turn && !padTurn) { if (rotate(g, 1)) moved(); }
  padDrop = drop;
  padTurn = turn;
}

function tryDas(dir, now) {
  if (dasDir !== dir) { dasDir = dir; dasNext = now + 170; if (shift(g, dir)) moved(); return; }
  if (now >= dasNext) {
    if (shift(g, dir)) moved();
    dasNext = now + 40;
  }
}

function loop(now) {
  updateWordChoices(now);
  if(g?.awards?.length){for(const text of g.awards.splice(0)){rises.award(text);if(!muted){if(/^(Parcel|Wager)/.test(text))voices.treasure();else if(/^Task/.test(text))voices.task();}}}
  requestAnimationFrame(loop);
  paintDemos(now, demoStamp);
  const dt = Math.min(50, now - last);
  last = now;
  stepHall(dt);
  march(dt);
  if (started && g && g.tomb) {
    let near = -1;
    for (const h of g.tomb.heroes) if (h.hp > 0 && (near < 0 || h.floor < near)) near = h.floor;
    stairBed(paused || g.over ? -1 : near, g.tomb.floors.length);
  }
  drawMark(now);
  if (g && g.vesselBonus) {
    rises.vessel("+" + g.vesselBonus);
    g.vesselBonus = 0;
  }
  if (g && g.risen && g.risen.length) {
    launchRisen(g.risen);
    g.risen = null;
  }
  stepLeaving(dt);
  if (started && !paused && !building && g && !g.over && !g.wordChoiceActive) {
    const rimEvent = advanceRim(g, dt / 1000);
    if (rimEvent === "quiet-end") g.message = "The quiet is over.";
    else if (rimEvent === "iron-back") {
      g.message = "A red square stayed. The iron line returns.";
      g.rev++;
    }
    const froze = advanceIce(g);
    if (froze.length) {
      g.message = froze.map((w) => "The " + WALL_NAME[w] + " wall freezes.").join(" ");
      g.rev++;
    }
    const dryNow = drySeconds(g) >= DRY_AFTER;
    if (dryNow && !dryShown) g.message = "The red squares smell a long quiet.";
    dryShown = dryNow;
    const left = !g.rush && (keys.has("KeyA") || keys.has("ArrowLeft"));
    const right = !g.rush && (keys.has("KeyD") || keys.has("ArrowRight"));
    if (left && !right) tryDas(-1, now);
    else if (right && !left) tryDas(1, now);
    else dasDir = 0;
    pollPad(now);
    const soft = !g.rush && (keys.has("KeyS") || keys.has("ArrowDown"));
    // Rush is a locked slide at five times the ordinary fall. S stays eight times, and it still steers.
    fallSpeed = g.rush ? 5 : (soft ? 8 : 1);
    dropAcc += dt * fallSpeed;
    const step = dropInterval(g.level);
    if (dropAcc >= step) {
      dropAcc = 0;
      if (!softDrop(g)) {
        if (!lockAt) lockAt = now + (soft ? 80 : 450);
      } else lockAt = 0;
    }
    if (lockAt && now >= lockAt && glide.u >= 1) {
      lockAt = 0;
      const priorRound = g.round;
      commit(g);
      const heard = g.stairHeard || [];
      g.stairHeard = null;
      if (!muted) {
        if(heard.includes('ember'))voices.ember();
        if(heard.includes('reserve'))voices.reserve();
        if(heard.includes('ward'))voices.ward();
        if(heard.includes('ash'))voices.ash();
        if(heard.includes('study'))voices.study();
        if(heard.includes('thorn'))voices.thorn();
        if(heard.includes('keen'))voices.keen();
        if (heard.includes("veteran") || heard.includes("rank")) voices.veteran();
        else if (heard.includes("fall")) voices.fall();
        else if (heard.includes("warden")) voices.warden();
        else if (heard.includes("bolt")) voices.bolt();
        else if (heard.includes("salvage")) voices.salvage();
        else if (heard.includes("stone")) voices.stone();
        else if (heard.includes("cage")) voices.cage();
        else if (heard.includes("blades")) voices.blades();
        else if (heard.includes("spike")) voices.spike();
        else if (heard.includes("censer")) voices.censer();
        if (g.stepped) voices.dive();
        if (g.carvedHeard) voices.carve();
      }
      g.stepped = false;
      g.carvedHeard = false;
      const stairDeeds = noteClear({ veteran: heard.includes("veteran"), salvage: heard.includes("salvage") });
      if (stairDeeds.length) g.toast = stairDeeds.join(" · ");
      const stacked = stackKinds(g);
      if (rises.stack(stacked)) g.toast = (g.toast ? g.toast + ' · ' : '') + 'Stacked: ' + stacked.join(', ');
      if (g.gained) rises.points("+" + g.gained);
      if(g.chanceDing){chanceDing(g.chanceDing);rises.theme('Hidden reading');g.chanceDing=0;}
      if (g.themeBonus) rises.theme("+" + g.themeBonus);
      if (g.gainWords) buzz(18);
      if (!muted) {
        if (g.round !== priorRound) voices.entry();
        if (g.summon === "cat") voices.rowr();
        else if (g.gainWords) voices.word();
        else if (g.gainLines) voices.shape();
        else voices.lock();
      }
      tellFallen();
      for (const fl of g.tomb.floors) for (const p of (fl.promoted || []).splice(0)) rises.award(p.type[0].toUpperCase() + p.type.slice(1) + ' rises to ' + ROMAN[p.tier]);
      if (g.summon === "cat" && mascot) mascot.summon(now);
      else if (g.summon && ambience) ambience.summon(g.summon, now);
      g.gained = 0;
      g.themeBonus = 0;
      g.summon = "";
    }
  }
  redraw(now);
  drawNext();
  drawShaft(now, dt);
  hud();
  if (mascot) mascot.update(now);
  if (ambience) { ambience.dress(g?.theme?.id || 'cats'); ambience.update(now); }
  if(topicArt&&g)topicArt.update(g);
  // The spent keystone remains legible but no longer promises double pay.
  if (g?.board && view.boardCells !== g.board.cells) {
    view.boardCells = g.board.cells;
    boardCells(g.board).forEach((c, i) => {
      const mark = view.blessingTiles[i], p = worldOfFloor(c.x, c.z);
      Object.assign(mark, c);
      mark.tile.position.set(p.x, 0.2, p.z);
      mark.tile.material = view.markMat.get(c.kind);
    });
  }
  for (const mark of view.blessingTiles) {
    mark.tile.visible = !g?.board?.spentParcels?.has(mark.x + ',' + mark.z);
    if (mark.kind === 'keystone') mark.tile.material.opacity = g?.board?.keystoneSpent ? 0.3 : 1;
  }
  const rise = $("rises");
  const box = $("well").getBoundingClientRect();
  const rw = Math.max(1, Math.floor(box.width));
  const rh = Math.max(1, Math.floor(box.height));
  if (rise.width !== rw || rise.height !== rh) {
    rise.width = rw;
    rise.height = rh;
  }
  rises.update(rise.getContext("2d"), rw, rh, dt);
  stepFrost(now);
  stepSniff(now);
  updateChanceReveals();
  // Animate the existing devil planes instead of rebuilding every stone each frame.
  const devilPulse = 1 + Math.sin(now / 140) * Math.min(0.16, 0.03 * Math.max(0, drawnMenace));
  for (const group of [view.floorGroup, view.walls]) for (const tile of group.children) {
    if (tile.userData.devil) tile.scale.set(devilPulse, devilPulse, 1);
  }
  view.renderer.render(view.scene, view.camera);
}

function updateChanceReveals(){
  if(!view||!g)return;
  if(chanceGame!==g){for(const mesh of chanceMeshes.values()){view.scene.remove(mesh);mesh.material.dispose();mesh.children.forEach(c=>{c.material.dispose();c.geometry.dispose();});}chanceMeshes.clear();chanceGame=g;}
  const active=new Set();
  for(const event of g.chanceReveals||[]){
    const frame=revealFrame(event,g.clock||0);if(!frame)continue;active.add(event.serial);
    let mesh=chanceMeshes.get(event.serial);
    if(!mesh){const material=materialFor({letter:event.letter,alternates:['X']}).clone();material.transparent=true;material.depthWrite=false;mesh=new THREE.Mesh(letterGeo,material);mesh.userData.chanceReveal=1;mesh.userData.letter=event.letter;const halo=new THREE.Mesh(new THREE.RingGeometry(0.55,0.64,24),new THREE.MeshBasicMaterial({color:0xbffaff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));halo.position.z=-0.01;mesh.add(halo);view.scene.add(mesh);chanceMeshes.set(event.serial,mesh);}
    const at=event.wall==null?worldOfFloor(event.x,event.z):worldOfWall(event.wall,event.x,event.z);
    mesh.position.set(at.x,at.y+0.6+frame.rise,at.z);mesh.quaternion.copy(view.camera.quaternion);mesh.scale.setScalar(frame.scale);mesh.material.opacity=frame.alpha;
    mesh.children[0].scale.setScalar(1+(1-frame.alpha)*2);mesh.children[0].material.opacity=frame.alpha;mesh.children[0].material.color.setHSL((1-frame.alpha)*0.5+0.5,0.9,0.75);
  }
  for(const [id,mesh]of chanceMeshes)if(!active.has(id)){view.scene.remove(mesh);mesh.material.dispose();mesh.children.forEach(c=>{c.material.dispose();c.geometry.dispose();});chanceMeshes.delete(id);}
  g.chanceReveals=(g.chanceReveals||[]).filter(e=>revealFrame(e,g.clock||0));
}

function zoneAct(e) {
  if(g?.wordChoiceActive)return;
  if (!started || !g || g.over) return;
  const r = $("well").getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width;
  const y = (e.clientY - r.top) / r.height;
  if (g.rush) return;
  if (y > 0.82) beginRush(g);
  else if (x < 0.25) { if (shift(g, -1)) moved(); }
  else if (x > 0.75) { if (shift(g, 1)) moved(); }
  else if (y < 0.25) { if (rotate(g, 1)) moved(); }
  else if (transfer(g, x < 0.5 ? -1 : 1)) moved();
}

const orbitDrag = { on: false, x: 0, y: 0, moved: false };

function orbitBy(dx, dy) {
  if (!view) return;
  const look = CAMERAS[camName].look;
  const cam = view.camera;
  const next = orbitOffset({
    x: cam.position.x - look[0],
    y: cam.position.y - look[1],
    z: cam.position.z - look[2],
  }, dx, dy);
  cam.up.set(0, 1, 0);
  cam.position.set(look[0] + next.x, look[1] + next.y, look[2] + next.z);
  cam.lookAt(look[0], look[1], look[2]);
}

$("well").tabIndex = -1;
// A left click, or a short touch: choose a wall it lands on, otherwise play the zone.
function primaryTap(e) {
    if (started && g && !g.over && view) {
      const box = $("well").getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - box.left) / box.width) * 2 - 1,
        -((e.clientY - box.top) / box.height) * 2 + 1,
      );
      const ray = new THREE.Raycaster();
      ray.setFromCamera(ndc, view.camera);
      const wall = pickWall(ray.ray.origin, ray.ray.direction);
      if (wall >= 0) {
        g.chosenWall = wall;
        g.message = "The " + WALL_NAME[wall] + " wall is chosen.";
        g.rev++;
        return;
      }
      if (g.chosenWall >= 0) {
        g.chosenWall = -1;
        g.rev++;
      }
    }
    zoneAct(e);
}
const touchLook = createTouchLook({ orbit: (dx, dy) => orbitBy(dx, dy), tap: primaryTap });
$("well").addEventListener("pointerdown", (e) => {
  if (matchOn()) holdWell();
  if (e.pointerType === "touch") {
    // One finger: tap acts on release, a drag looks around (the right-drag of a mouse).
    e.preventDefault();
    try { $("well").setPointerCapture(e.pointerId); } catch (_) { /* the moves still arrive */ }
    touchLook.down(e);
    return;
  }
  if (e.button === 1 && matchOn()) e.preventDefault();
  if (e.button === 0) {
    e.preventDefault();
    primaryTap(e);
    return;
  }
  if (e.button !== 2) return;
  e.preventDefault();
  orbitDrag.on = true;
  orbitDrag.x = e.clientX;
  orbitDrag.y = e.clientY;
  orbitDrag.moved = false;
  try { $("well").setPointerCapture(e.pointerId); } catch (_) { /* the move events still carry the drag */ }
});
$("well").addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch") { touchLook.move(e); return; }
  if (!orbitDrag.on || (e.buttons & 2) === 0) return;
  const dx = e.clientX - orbitDrag.x;
  const dy = e.clientY - orbitDrag.y;
  if (!orbitDrag.moved && dx * dx + dy * dy < 16) return;
  orbitDrag.moved = true;
  orbitBy(dx, dy);
  orbitDrag.x = e.clientX;
  orbitDrag.y = e.clientY;
});
$("well").addEventListener("pointerup", (e) => {
  if (e.pointerType === "touch") { touchLook.up(e); return; }
  if (!orbitDrag.on || e.button !== 2) return;
  orbitDrag.on = false;
});
$("well").addEventListener("pointercancel", (e) => { orbitDrag.on = false; touchLook.cancel(e); });
$("well").addEventListener("contextmenu", (e) => e.preventDefault());
$("well").addEventListener("auxclick", (e) => {
  if (e.button === 1) e.preventDefault();
});
$("well").addEventListener("wheel", (e) => {
  if (matchOn()) e.preventDefault();
}, { passive: false });
document.addEventListener("contextmenu", (e) => {
  if (matchOn()) e.preventDefault();
});

window.addEventListener("keydown", onKey, true);
window.addEventListener("keyup", (e) => {
  keys.delete(e.code);
  if (matchOn() && !readingHall(e) && !carvingLetters(e) && (STEALS.has(e.code) || (e.altKey && (e.code === "ArrowLeft" || e.code === "ArrowRight")))) e.preventDefault();
}, true);
let modeChoice = "open";
function pickMode(mode) {
  modeChoice = mode === "iron" ? "iron" : "open";
  $("mode-open").setAttribute("aria-pressed", modeChoice === "open" ? "true" : "false");
  $("mode-iron").setAttribute("aria-pressed", modeChoice === "iron" ? "true" : "false");
  $("rimnote").textContent = modeChoice === "iron"
    ? "The iron rim pays double. A line below the top is fatal until clears lift it. Lift it home and a quiet follows, then red squares. Clear them, or the line returns. The double pay stays."
    : "Stones may rest on the walls. The run ends the first time one sticks out the top. The open rim pays the ordinary score.";
}
onPress($("mode-open"), () => pickMode("open"));
onPress($("mode-iron"), () => pickMode("iron"));
onPress($("play"), begin);
mountDemos(showCardIndex);
demoStamp = performance.now();
onPress($("prev"), () => showCard(-1));
onPress($("nextc"), () => showCard(1));
onPress($("watch"), () => showCardIndex(1));
document.querySelectorAll("[data-enter]").forEach((b) => onPress(b, begin));
onPress($("again"), playAgain);
onPress($("leave"), leaveWell);
onPress($("pause-again"), playAgain);
onPress($("pause-resume"), () => { closePause(); holdWell(); });
// The pad acts like the keys: the same moves, refused in the same states.
function padAct(id) {
  if (id === "pause") { if (paused) closePause(); else openPause(); return; }
  if (!started || !g || g.over || endOpen || paused || g.wordChoiceActive) return;
  if (id === "view") { camName = cycleCamera(camName); applyCamera(view.camera, camName); return; }
  if (id === "build") {
    building = !building;
    document.body.classList.toggle("side-open", building);
    const note = $("shopnote");
    if (building) note.textContent = "The stones wait.";
    else if (note.textContent === "The stones wait.") note.textContent = "";
    return;
  }
  if (id === "tipl") { tip(g, 1); return; }
  if (id === "tipr") { tip(g, -1); return; }
  if (id === "quarter") { if (g.chosenWall >= 0) quarterWall(g, g.chosenWall); else quarter(g); return; }
  if (id === "rush") { beginRush(g); return; }
  if (g.rush) return;
  if (id === "turn") { if (rotate(g, 1)) moved(); }
  else if (id === "back") { if (rotate(g, -1)) moved(); }
  else if (id === "hop") { if (transfer(g, 1)) moved(); }
}
mountTouchPad({ pad: $("touchpad"), keys, act: padAct });
if (touchWanted(window)) document.body.classList.add("touch");
// Switching apps on a phone (or tabs anywhere) pauses a live run rather than letting it fall.
document.addEventListener("visibilitychange", () => { if (document.hidden && started && g && !g.over && !endOpen && !paused) openPause(); });
onPress($("pause-leave"), leaveWell);
onPress($("names"), () => {
  const hall = $("hall-card");
  const cards = [...document.querySelectorAll(".card")];
  showCardIndex(Math.max(0, cards.indexOf(hall)));
});
onPress($("hall-wipe"), () => askWipe());
// A sideways swipe on the deck turns the card (2.41); vertical drags still scroll it.
{
  let sx = 0, sy = 0, st = 0, id = -1;
  $("deck").addEventListener("pointerdown", (e) => { if (e.pointerType !== "touch") return; id = e.pointerId; sx = e.clientX; sy = e.clientY; st = performance.now(); }, { passive: true });
  $("deck").addEventListener("pointerup", (e) => {
    if (e.pointerId !== id) return; id = -1;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && performance.now() - st < 800) showCard(dx < 0 ? 1 : -1);
  }, { passive: true });
}
// A wheel over the dark around a card still reads the card.
$("deck").addEventListener("wheel", (e) => {
  const on = document.querySelector(".card.on");
  if (!on || on.contains(e.target)) return;
  on.scrollTop += e.deltaY;
}, { passive: true });
const initials = $("initials");
if (initials) {
  initials.addEventListener("input", () => {
    const next = initials.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3);
    if (initials.value !== next) initials.value = next;
  });
}
onPress($("mute"), () => {
  muted = !muted;
  $("mute").textContent = muted ? "quiet" : "sound";
  setVoices(muted);
  if (drone) drone.muted = muted;
});
onPressWithin($("build"), "button", (e) => {
  const buy = e.target && e.target.dataset && e.target.dataset.buy;
  if (!buy || !g) return;
  if (buy === "floor") {
    shopSay(buyFloor(g.tomb), "The purse will not cover it.");
  } else if (buy === "trap") {
    const fl = g.tomb.floors[g.buildFloor];
    if (!fl || g.buildFloor <= 0) shopSay(false, "Not on the throne.");
    else if (fl.trap) shopSay(false, "Spikes are already there.");
    else shopSay(buyTrap(g.tomb, g.buildFloor), "The purse will not cover it.");
  } else if (buy === "censer") {
    const fl = g.tomb.floors[g.buildFloor];
    if (!fl || g.buildFloor <= 0) shopSay(false, "Not on the throne.");
    else if ((fl.censer | 0) > 0) shopSay(false, "A censer is already burning.");
    else if (buyCenser(g.tomb, g.buildFloor)) { voices.censer(); shopSay(true, "", "The censer is lit."); }
    else shopSay(false, "The purse will not cover it.");
  } else if (buy === "bell") {
    const fl = g.tomb.floors[g.buildFloor];
    if (!fl || g.buildFloor <= 0) shopSay(false, "Not on the throne.");
    else if (ringBell(g.tomb, g.buildFloor)) { voices.bell(); shopSay(true, "", "The bell pulls them back."); }
    else shopSay(false, "The purse will not cover it.");
  } else if (TRAPS[buy]) {
    const q = trapQuote(g.tomb, g.buildFloor, buy);
    if (!q.ok) shopSay(false, q.why);
    else if (buildTrap(g.tomb, g.buildFloor, buy)) { voices.spike(); shopSay(true, "", TRAPS[buy].name + " is set."); }
    else shopSay(false, "The purse will not cover it.");
  } else if (DEF[buy]) {
    const fl = g.tomb.floors[g.buildFloor];
    if (!fl || g.buildFloor <= 0) shopSay(false, "Not on the throne.");
    else if (fl.defenders.length >= (fl.cap || 3)) shopSay(false, "That landing is full.");
    else if (shutMark(buy)) shopSay(false, shutMark(buy));
    else shopSay(buyDefender(g.tomb, g.buildFloor, buy, g.tallies), "The purse will not cover it.");
  } else if (RECIPES[buy]) {
    const q = craftQuote(g.tomb, g.buildFloor, buy, g.aim | 0, g.tallies);
    shopSay(craft(g.tomb, g.buildFloor, buy, g.aim | 0, g.tallies), q.why, RECIPES[buy].name + ' is bound.');
  } else if (DISCIPLINES[buy]) {
    const q=trainingQuote(g.tomb,g.buildFloor,buy,g.aim|0);
    shopSay(train(g.tomb,g.buildFloor,buy,g.aim|0),q.why,DISCIPLINES[buy].name+' is chosen.');
  } else if (WARES[buy]) {
    const fl = g.tomb.floors[g.buildFloor];
    if (!fl || g.buildFloor <= 0) shopSay(false, "Not on the throne.");
    else if (shutMark(buy)) shopSay(false, shutMark(buy));
    else if (buyWare(g.tomb, g.buildFloor, buy, g.aim | 0, g.tallies)) {
      if (buy === "can") voices.can();
      else if (buy === "phial") voices.phial();
      shopSay(true, "", "Set.");
    } else shopSay(false, wareWhy(buy));
  } else if (buy === "aim") {
    const fl = g.tomb.floors[g.buildFloor];
    const n = fl && fl.defenders ? fl.defenders.length : 0;
    if (!fl || g.buildFloor <= 0 || !n) shopSay(false, "No one stands there to aim.");
    else {
      g.aim = ((g.aim | 0) + 1) % n;
      shopSay(true, "", "Aimed at the " + fl.defenders[g.aim].type + ".");
    }
  }
  landings();
});
$("shaft").addEventListener("click", (e) => {
  if (!g) return;
  const canvas = $("shaft");
  const rect = canvas.getBoundingClientRect();
  const y = (e.clientY - rect.top) * (canvas.height / Math.max(1, rect.height));
  const frame = stairFrame(g.tomb, canvas.width, canvas.height, g.buildFloor | 0);
  let hit = null;
  for (const fl of frame) {
    if (y >= fl.top && y < fl.top + fl.band) hit = fl;
  }
  if (!hit) return;
  if (hit.i <= 0) {
    $("shopnote").textContent = "The throne takes no one.";
    return;
  }
  g.buildFloor = hit.i;
  g.aim = 0;
  shopMark = "";
  landings();
});

paintHall();

async function boot() {
  await hydrateSaves();
  paintHall();
  $("ver").textContent = "v" + VERSION;
  $("ver2").textContent = "v" + VERSION;
  const errs = runSelfCheck();
  if (errs.length) console.warn(errs.join("\n"));
  bootAudio();
  try {
    dict = await loadDict();
    $("lexline").textContent = "public-domain word list · " + dict.total.toLocaleString() + " words";
  } catch (e) {
    dict = { has: () => false, size: 0, total: 0 };
    $("lexline").textContent = "word list failed to open";
  }
  try{const opening=openingFromTicket(await reserveOpening());g=createGame(dict,opening.seed,opening);g.wagers.mode=readWagerMode();}
  catch(e){console.error(e);$("toast").textContent='The next opening could not be remembered. Try again.';return;}
  const pg = await loadAll();
  await loadLanguageJobs();
  await loadCipher();
  LANGUAGE_STATUS['Malbolge cipher'] = CIPHER_STATUS.vm;
  texCache.clear(); drawn = -1;
  try { const r=await fetch(new URL('./topic-hints.json',import.meta.url));if(r.ok)topicHints=await r.json(); } catch(_) { /* authored JS examples remain */ }
  Object.assign(pg.loaded, LANGUAGE_STATUS);
  $("jobs").textContent = jobsLine();
  const note = Object.entries(pg.loaded).map(([k, v]) => k + " " + v).join(" · ");
  $("lines").textContent = (note + "\n" + LINECOUNT).trim();
  try {
    view = mount();
    loadFangSheet();
    loadStairSheet();
    loadRemnantSheet();
    loadDevilSheet();
    mascot = createMascot(view.scene);
    ambience = createAmbience(view);
    topicArt = createTopicArt(view);
    if (new URLSearchParams(location.search).has('probe')) {
      window.__WW = { get game() { return g; }, view, ambience, mascot, pg, runSelfCheck, redraw, drawShaft, hud, landings,updateChanceReveals,chanceDing,updateWordChoices,answerWordChoice };
    }
  } catch (e) {
    console.error(e);
    $("toast").textContent = "The well could not open.";
    return;
  }
  try { await document.fonts.load('16px "Press Start 2P"'); } catch (_) { /* the Georgia fallback still draws */ }
  requestAnimationFrame(loop);
  if (startArmed) begin();
}

boot();
