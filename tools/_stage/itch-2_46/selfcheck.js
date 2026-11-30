// Sim probes. No renderer in here, so node can run it.
import { FLOOR, LAST, WALL_H, floorCell, floorCellPacked, worldOfFloor, worldOfWall, wallFlightEnd, alongOpposite, pickWall, tileAxes, cornerDip, CAMERAS, cameraSeesFloor, orbitOffset, frostSeat, frostSheetAxes } from "./geom.js";
import { wwScore, wwPeel, wwScale, letterValue } from "./score.js";
import { makeLetter, makePlug, slide, resolve, quarterTurn, resolveWall } from "./thaw.js";
import { createGame as makeFixtureGame, scoreFloor, scoreParkedWalls, fits, shift, softDrop, rotate, cellPlace, livingCells, beginRush, spawn, commit, quarter, quarterWall } from "./well.js";
import { selfCheckSpelling } from './spelling-check.js';
import { selfCheckGrowth } from './growth-check.js';
import { selfCheckCipher } from './cipher.js';
import { selfCheck as selfCheckCrafting } from './crafting.js';
import { selfCheck as selfCheckTraining } from './training.js';
import { selfCheck as selfCheckOpenings } from './openings.js';
import {selfCheck as selfCheckEffects} from './stair-effects.js';
// These historical fixtures isolate scoring and movement. Pacing has its own
// production-default checks below; instant fixtures must opt out explicitly.
function createGame(dict, seed) { const g = makeFixtureGame(dict, seed); g.shortGrace = 0; return g; }
import { createTomb, stepTomb, buyTrap, buyDefender, buyCenser, ringBell, buyWare, selfCheckRemnants } from "./tomb.js";
import { MARKS, noteTallies } from "./tallies.js";
import { wardenSoak, censerMend, bellPull, threatMark, humLow, humHigh } from "./stair.js";
import { drawLetter, stepLetter, rotateCells } from "./pieces.js";
import { clearNotice } from "./words.js";
import { createBoard, kindAt, weigh, keepsakeRelics, ELEVATED } from "./bonuses.js";
import { unlockedBy, hallQualifies, hallPlace, hallBoard, hallMerge, hallGlide, carveLetters } from "./deeds.js";
import { VERSION } from "./version.js";
import { selfCheckDetail } from './detail.js';
import { selfCheckEnrichment } from './enrichment.js';
import { selfCheckLanguageJobs } from './language-jobs.js';
import { selfCheckParcels } from './bonuses.js';
import { selfCheckWordPolicy } from './word-policy.js';
import { selfCheckFaces } from "./faces.js";
import { selfCheckRounds } from "./rounds.js";
import { selfCheckShaft } from "./shaft.js";
import { selfCheckMark } from "./mark.js";
import { armMode, noteClearRim, advanceRim, advanceIce, devilScore, vesselPay, IRON_ROWS, DEVIL_HOLD, DEVIL_PAY, DEVIL_COMBO, VESSEL_WORD, ICE_HOLD, THAW_PAY, DRY_AFTER, dryDevilChance, noteClearClock } from "./rim.js";
import { DEMOS, demoPays, exerciseDemos } from "./demos.js";
import {selfCheck as selfCheckFairFill} from './fair-fill.js';
import {selfCheck as selfCheckChance} from './multichance.js';
import {selfCheck as selfCheckWagers} from './word-wagers.js';
import {selfCheck as selfCheckTraps} from './traps.js';
import {selfCheck as selfCheckInsignia} from './insignia.js';
import {selfCheck as selfCheckChart} from './chart.js';
import {selfCheck as selfCheckTouch} from './touch.js';

function empty() {
  return Array.from({ length: 8 }, () => Array(8).fill(null));
}

// 1.49: on the floor a stone still moves and turns; once rushed it does neither.
function selfCheckFloorSteer() {
  const failed = [];
  const dict = { has: () => false, gloss: () => '' };
  const g = makeFixtureGame(dict, 31);
  g.floor.forEach(r => r.fill(null)); g.walls.forEach(w => w.forEach(r => r.fill(null)));
  spawn(g);
  let guard = 0;
  while (guard++ < 40 && !g.piece.cells.some(c => { const pl = cellPlace(g.piece, c); return pl && pl.row >= WALL_H; })) if (!softDrop(g)) break;
  const onFloorNow = g.piece.cells.some(c => { const pl = cellPlace(g.piece, c); return pl && pl.row >= WALL_H; });
  if (!onFloorNow) failed.push('fixture stone never reached the floor');
  const before = g.piece.col;
  if (!shift(g, 1) && !shift(g, -1)) failed.push('a stone on the floor would not move');
  if (g.piece.col === before) failed.push('the floor move did not change the column');
  if (!rotate(g, 1)) failed.push('a stone on the floor would not turn');
  beginRush(g);
  if (shift(g, 1) || shift(g, -1) || rotate(g, 1)) failed.push('a rushed stone still steered');
  return failed;
}

export function runSelfCheck() {
  const errors = [];
  errors.push(...selfCheckWagers().map(e=>'wagers: '+e));
  errors.push(...selfCheckTraps().map(e=>'traps: '+e),...selfCheckInsignia().map(e=>'insignia: '+e),...selfCheckChart().map(e=>'chart: '+e),...selfCheckTouch().map(e=>'touch: '+e));
  errors.push(...selfCheckFairFill().map(e=>'fair fill: '+e),...selfCheckChance().map(e=>'hidden readings: '+e));
  errors.push(...selfCheckLanguageJobs());
  errors.push(...selfCheckSpelling());
  errors.push(...selfCheckGrowth().map(e => 'growth: ' + e));
  errors.push(...selfCheckFloorSteer().map(e => 'steer: ' + e));
  errors.push(...selfCheckCipher().map(e => 'cipher: ' + e));
  errors.push(...selfCheckCrafting().map(e => 'crafting: ' + e));
  errors.push(...selfCheckTraining().map(e => 'training: ' + e));
  errors.push(...selfCheckOpenings().map(e => 'openings: ' + e));
  errors.push(...selfCheckEffects().map(e=>'stair effects: '+e));
  errors.push(...selfCheckRemnants().map(e => 'remnants: ' + e));
  errors.push(...selfCheckEnrichment());
  errors.push(...selfCheckParcels(), ...selfCheckWordPolicy());
  errors.push(...selfCheckDetail().map(e => 'detail: ' + e));
  const eq = (name, got, want) => {
    if (got !== want) errors.push(`${name}: ${got} != ${want}`);
  };

  eq("version", VERSION, "2.46");
  eq("N0", JSON.stringify(floorCell(0, 0, 0)), JSON.stringify({ x: 0, z: 0 }));
  eq("N14", JSON.stringify(floorCell(0, LAST, LAST)), JSON.stringify({ x: LAST, z: LAST }));
  eq("N8", JSON.stringify(floorCell(0, 8, 0)), JSON.stringify({ x: 8, z: 0 }));
  eq("E0", JSON.stringify(floorCell(1, 0, 0)), JSON.stringify({ x: LAST, z: 0 }));
  eq("E14", JSON.stringify(floorCell(1, LAST, LAST)), JSON.stringify({ x: 0, z: LAST }));
  eq("S0", JSON.stringify(floorCell(2, 0, 0)), JSON.stringify({ x: LAST, z: LAST }));
  eq("S14", JSON.stringify(floorCell(2, LAST, LAST)), JSON.stringify({ x: 0, z: 0 }));
  eq("W0", JSON.stringify(floorCell(3, 0, 0)), JSON.stringify({ x: 0, z: LAST }));
  eq("W14", JSON.stringify(floorCell(3, LAST, LAST)), JSON.stringify({ x: LAST, z: 0 }));
  eq("miss", floorCellPacked(0, LAST + 1, 0), -1);
  eq("pack", floorCellPacked(1, 3, 2), (LAST - 2) | (3 << 8));

  eq("alignN", worldOfWall(0, 3, 11).x, worldOfFloor(3, 0).x);
  eq("alignE", worldOfWall(1, 4, 11).z, worldOfFloor(0, 4).z);
  eq("alignS", worldOfWall(2, 1, 11).x, worldOfFloor(LAST - 1, 0).x);
  eq("alignW", worldOfWall(3, 2, 11).z, worldOfFloor(0, LAST - 2).z);
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
  for (let w = 0; w < 4; w++) {
    const ax = tileAxes("wall", w);
    const a = worldOfWall(w, 4, 3);
    const b = worldOfWall(w, 5, 3);
    const step = [b.x - a.x, b.y - a.y, b.z - a.z];
    const len = Math.hypot(step[0], step[1], step[2]);
    if (!same(step.map((v) => v / len), ax.right)) errors.push("wall " + w + " right disagrees with the column step");
    if (!same(cross(ax.right, ax.up), ax.normal)) errors.push("wall " + w + " normal is not right × up");
    if (!(ax.normal[1] === 0 && ax.up[1] === 1)) errors.push("wall " + w + " does not stand upright");
  }
  const floorAx = tileAxes("floor", 0);
  const f0 = worldOfFloor(4, 4);
  const f1 = worldOfFloor(5, 4);
  if (!same([f1.x - f0.x, f1.y - f0.y, f1.z - f0.z], floorAx.right)) errors.push("floor right is not +x");
  if (!same(floorAx.up, [0, 0, -1])) errors.push("floor glyph does not point north");
  if (!same(cross(floorAx.right, floorAx.up), floorAx.normal)) errors.push("floor normal is not right × up");
  if (!(cornerDip(2).ySouth < 0)) errors.push("south tilt does not lower +z");
  if (!(cornerDip(0).ySouth > 0)) errors.push("north tilt does not raise +z");
  const parked = { x: 0, y: 29, z: 14 };
  const swung = orbitOffset(parked, 40, 0);
  if (!(swung.x < -0.05 && swung.z > 0)) errors.push("drag right did not swing the camera west");
  const risen = orbitOffset(parked, 0, -40);
  if (!(risen.y > parked.y)) errors.push("drag up did not raise the camera");
  const radius = (p) => Math.hypot(p.x, p.y, p.z);
  if (Math.abs(radius(parked) - radius(swung)) > 0.02) errors.push("orbit changed the distance");
  const spun = rotateCells([
    { x: 0, y: 0, letter: "T", rime: 0 },
    { x: 1, y: 0, letter: "T", rime: 0 },
    { x: 2, y: 0, letter: "T", rime: 0 },
    { x: 1, y: 1, letter: "T", rime: 0 },
  ]).map((c) => c.x + "," + c.y).sort().join(" ");
  eq("clockwise turn", spun, "0,1 1,0 1,1 1,2");
  if (!(cornerDip(1).yEast < 0)) errors.push("east tilt does not lower +x");
  if (!(cornerDip(3).yEast > 0)) errors.push("west tilt does not raise +x");
  for (const name of Object.keys(CAMERAS)) {
    const cam = CAMERAS[name];
    const hx = cam.look[0] - cam.pos[0];
    const hz = cam.look[2] - cam.pos[2];
    if (hx * hx + hz * hz < 0.25) errors.push(name + " looks straight down");
    if (!cameraSeesFloor(name)) errors.push(name + " is walled off from the floor");
  }

  eq("score", wwScore(3, 3, 2, 1, 0) + wwScore(0, 0, 2, 2, 1), 3 * 3 * 2 + 50 * 2 + 200);
  eq("peel", wwPeel(4, 3), 3);
  eq("peel0", wwPeel(0, 5), 0);
  eq("Q", letterValue("Q"), 10);
  eq("?", letterValue("?"), 0);
  const weighed = weigh("CAT", ["gleam", null, "oath"], { keystoneLive: true });
  eq("weigh sum", weighed.sum, 8);
  eq("weigh factor", weighed.wordFactor, 2);
  eq("scale", wwScale(18, 2), 36);
  eq("scale1", wwScale(18, 1), 18);
  eq("hush sum", weigh("CAT", ["hush", null, null]).sum, 2);
  eq("blank gleam", weigh("?", ["gleam"]).sum, 0);
  eq("cinder", weigh("C", ["cinder"]).sum, 6);
  eq("stacked", weigh("AT", ["oath", "vow"]).wordFactor, 6);
  const board = createBoard();
  eq("keystone", kindAt(board, 7, 7), "keystone");
  eq("gleam cell", kindAt(board, 8, 9), "gleam");
  eq("corner bare", kindAt(board, 0, 0), null);
  eq("edge bare", kindAt(board, 0, 7), null);
  eq("north bare", kindAt(board, 7, 0), null);
  eq("far corner", kindAt(board, 14, 14), null);
  eq("cells", board.cells.size, 69);
  const fake = { cells: new Map([["0,0", "keepsake"]]), keystoneSpent: false };
  const long = { word: "QUARTZ", cells: [{ x: 0, z: 0 }] };
  eq("keepsake once", keepsakeRelics([long, long], fake), 1);
  eq("keepsake short", keepsakeRelics([{ word: "CAT", cells: [{ x: 0, z: 0 }] }], fake), 0);
  const deedIds = unlockedBy({ kinds: new Set(["gleam", "oath", "hush"]), hushPays: true, score: 0 });
  if (!deedIds.includes("first-gleam") || !deedIds.includes("three-kinds") || !deedIds.includes("hush-still-pays")) {
    errors.push("deeds missed a clear");
  }
  if (deedIds.includes("first-flare")) errors.push("deeds invented a flare");
  eq("zero does not stand", hallQualifies(0, []), false);
  eq("an open twenty takes a score", hallQualifies(10, []), true);
  eq("letters carved", carveLetters("cat"), "CAT");
  eq("short carve", carveLetters("z"), "Z··");
  eq("letters only", carveLetters("a1b2c3d"), "ABC");
  const carvedCat = hallPlace([], 10, "cat");
  eq("one carved name", carvedCat.length, 1);
  eq("carved name", carvedCat[0].name, "CAT");
  eq("carved score", carvedCat[0].score, 10);
  let fullTwenty = [];
  for (let n = 1; n <= 20; n++) fullTwenty = hallPlace(fullTwenty, n * 10, "A");
  eq("twenty kept", fullTwenty.length, 20);
  eq("highest stands first", fullTwenty[0].score, 200);
  eq("lowest stands last", fullTwenty[19].score, 10);
  eq("the last place does not yield to a tie", hallQualifies(10, fullTwenty), false);
  eq("a greater score stands", hallQualifies(11, fullTwenty), true);
  fullTwenty = hallPlace(fullTwenty, 11, "zed");
  eq("still twenty", fullTwenty.length, 20);
  eq("the new name is kept", fullTwenty.some((row) => row.name === "ZED" && row.score === 11), true);
  eq("the ten is gone", fullTwenty.some((row) => row.score === 10), false);
  eq("a tie for the last place does not stand", hallQualifies(11, fullTwenty), false);
  const tiedOut = hallPlace(fullTwenty, 11, "NO");
  eq("a tie for last stays out", tiedOut.some((row) => row.name === "NO·"), false);
  eq("the last name stays", tiedOut.some((row) => row.score === 11 && row.name === "ZED"), true);
  const tiedRank = hallPlace(hallPlace([], 50, "AAA"), 50, "BBB");
  eq("an earlier tie stays above", tiedRank[0].name, "AAA");
  eq("a later tie follows", tiedRank[1].name, "BBB");
  const blankBoard = hallBoard([]);
  eq("twenty places", blankBoard.length, 20);
  eq("an empty first place", blankBoard[0].empty, true);
  eq("the twentieth place", blankBoard[19].place, 20);
  const joined = hallMerge(
    Array.from({ length: 20 }, (_, n) => ({ name: "OLD", score: n + 1, seq: n + 1 })),
    [{ name: "NEW", score: 1000, seq: 1 }],
  );
  eq("a merged twenty", joined.length, 20);
  eq("a merge keeps the greater", joined[0].name, "NEW");
  eq("a merge drops the least", joined.some((row) => row.score === 1), false);
  eq("the twenty waits while held", hallGlide(10, 400, 80, 16, true), 10);
  eq("a short list stays", hallGlide(4, 100, 80, 50, false), 4);
  eq("the twenty steps", hallGlide(0, 400, 80, 1000, false), 18);
  eq("the twenty wraps", hallGlide(190, 400, 80, 1000, false), 8);

  const dict = {
    has(w) {
      return new Set(["CAT", "CATS", "DOG", "BONE", "STONE", "WORD", "WELL"]).has(w);
    },
    gloss(w) {
      if (w === "CAT") return "a small animal";
      if (w === "DOG") return "a domestic animal";
      return "";
    },
  };

  const floor = empty();
  floor[7][0] = makeLetter("C");
  floor[7][1] = makeLetter("A");
  floor[7][2] = makeLetter("T");
  floor[7][3] = makeLetter("S", 4);
  const peeled = resolve(floor, dict, 2, wwPeel);
  eq("cat", peeled.words.map((w) => w.word).join(","), "CAT");
  eq("rime left", floor[7][3] && floor[7][3].rime, 1);
  eq("cat gone", floor[7][0], null);

  const rimed = empty();
  rimed[7][0] = makeLetter("C");
  rimed[7][1] = makeLetter("A");
  rimed[7][2] = makeLetter("T");
  rimed[7][3] = makeLetter("S", 5);
  const wellBoard = { cells: new Map([["1,7", "rimewell"]]), keystoneSpent: false };
  resolve(rimed, dict, 2, wwPeel, wellBoard);
  eq("rimewell extra", rimed[7][3] && rimed[7][3].rime, 1);

  const chain = empty();
  chain[6][0] = makeLetter("C");
  chain[6][1] = makeLetter("A");
  chain[6][2] = makeLetter("T", 3);
  chain[7][0] = makeLetter("D");
  chain[7][1] = makeLetter("O");
  chain[7][2] = makeLetter("G");
  const chained = resolve(chain, dict, 2, wwPeel);
  eq("chains", chained.chains, 2);
  if (!chained.words.some((w) => w.word === "DOG")) errors.push("chain missed DOG");
  if (!chained.words.some((w) => w.word === "CAT")) errors.push("thawed CAT did not score");

  const slideFloor = empty();
  slideFloor[0][0] = makeLetter("A");
  slideFloor[7][0] = makePlug();
  slideFloor[0][1] = makeLetter("B", 0);
  slideFloor[0][1].coffin = 2;
  slide(slideFloor, 2);
  eq("plug stayed", !!slideFloor[7][0].plug, true);
  eq("letter fell", slideFloor[6][0] && slideFloor[6][0].letter, "A");
  eq("coffin stayed", slideFloor[0][1] && slideFloor[0][1].letter, "B");

  const tomb = createTomb();
  eq("floors", tomb.floors.length, 7);
  tomb.floors[2].defenders.push({ type: "skeleton", hp: 6, max: 6, pace: 0, dir: 1 });
  tomb.heroes.push({ archetype: "squire", hp: 10, maxHp: 10, sanity: 4, floor: 2, progress: 0, step: 1, broke: false });
  tomb.heroes.push({ archetype: "thief", hp: 10, maxHp: 10, sanity: 4, floor: 2, progress: 0, step: 1.25, broke: false });
  stepTomb(tomb);
  const squire = tomb.heroes.find((h) => h.archetype === "squire");
  const thief = tomb.heroes.find((h) => h.archetype === "thief");
  eq("squire held", squire && squire.progress, 0);
  eq("unpaired thief crossed", thief && thief.floor, 1);

  const g = createGame(dict, 1);
  if (!fits(g, { wall: 0, col: 2, row: 0, cells: [{ x: 0, y: 0, letter: "A", rime: 0 }] })) {
    errors.push("spawn cell rejected");
  }
  g.floor[7][0] = makeLetter("C");
  g.floor[7][1] = makeLetter("A");
  g.floor[7][2] = makeLetter("T");
  scoreFloor(g);
  if (g.score <= 0) errors.push("score did not move");

  const bag = drawLetter(1, 1, 3);
  let s = 1;
  let letter = "";
  for (let i = 0; i <= 3; i++) {
    const step = stepLetter(s, 1);
    s = step.seed;
    letter = step.letter;
  }
  eq("bag", bag.letter, letter);

  const bar = [
    { x: 0, y: 0, letter: "Q", rime: 0 },
    { x: 1, y: 0, letter: "Z", rime: 0 },
    { x: 2, y: 0, letter: "X", rime: 0 },
    { x: 3, y: 0, letter: "J", rime: 0 },
  ];
  g.piece = { name: "I", wall: 0, col: 0, row: 0, cells: bar.map((c) => ({ ...c })) };
  const circled = new Set([0]);
  for (let i = 0; i < FLOOR * 4; i++) {
    if (!shift(g, 1)) errors.push("right circuit blocked at step " + i);
    circled.add(g.piece.wall);
  }
  eq("circled", circled.size, 4);
  eq("circle home", g.piece.wall, 0);
  eq("circle col", g.piece.col, 0);

  g.piece = { name: "I", wall: 0, col: 0, row: 0, cells: bar.map((c) => ({ ...c })) };
  const leftWalls = new Set([0]);
  for (let i = 0; i < FLOOR * 4; i++) {
    if (!shift(g, -1)) errors.push("left circuit blocked at step " + i);
    leftWalls.add(g.piece.wall);
  }
  eq("left circled", leftWalls.size, 4);

  g.piece = { name: "I", wall: 0, col: 0, row: 0, cells: bar.map((c) => ({ ...c })) };
  for (let i = 0; i < 12; i++) shift(g, 1);
  const hung = new Set();
  for (const c of g.piece.cells) hung.add(cellPlace(g.piece, c).wall);
  eq("hung walls", hung.size, 2);
  eq("still on first", g.piece.wall, 0);
  if (!rotate(g, 1) || !fits(g, g.piece)) errors.push("corner rotate failed");

  g.walls[1][2][0] = makeLetter("Q");
  g.piece = { name: "I", wall: 0, col: 11, row: 4, cells: bar.map((c) => ({ ...c })) };
  eq("backlog still shifts", shift(g, 1), true);
  eq("backlog not frozen", g.piece.col, 12);

  g.piece = { name: "I", wall: 0, col: 13, row: WALL_H, cells: bar.map((c) => ({ ...c })) };
  const before = g.piece.cells.map((c) => floorCell(cellPlace(g.piece, c).wall, cellPlace(g.piece, c).col, 0));
  // 1.49: a stone on the floor still steers until it is rushed. Step out and back.
  eq("corner shift on the floor", shift(g, 1), true);
  eq("corner shift back", shift(g, -1), true);
  eq("back where it was", g.piece.col, 13);
  eq("floor seats", livingCells(g).filter((item) => item.cell.live && item.where === "floor").length, 3);
  if (!softDrop(g)) errors.push("halves did not slide");
  const after = g.piece.cells.map((c) => {
    const place = cellPlace(g.piece, c);
    return floorCell(place.wall, place.col, place.row - WALL_H);
  });
  if (!(after[0].z > before[0].z && after[1].z > before[1].z)) errors.push("north half did not slide inward");
  if (!(after[2].x < before[2].x && after[3].x < before[3].x)) errors.push("east half did not slide inward");

  g.piece = { name: "I", wall: 0, col: 13, row: WALL_H, cells: bar.map((c) => ({ ...c })) };
  g.floor[1][14] = makePlug();
  eq("one hit stops both", softDrop(g), false);
  eq("east half held", g.piece.row, WALL_H);

  const stray = empty();
  stray[4][0] = makeLetter("C");
  stray[4][1] = makeLetter("A");
  stray[4][2] = makeLetter("T");
  stray[4][3] = makeLetter("Q");
  const strayResult = resolve(stray, dict, 2, wwPeel);
  eq("stray word", strayResult.words.map((w) => w.word).join(","), "CAT");
  eq("stray not elevated", !!strayResult.words[0].elevated, false);
  eq("q stuck", stray[4][3] && stray[4][3].letter, "Q");

  const wordChain = empty();
  wordChain[2][0] = makeLetter("C");
  wordChain[2][1] = makeLetter("A");
  wordChain[2][2] = makeLetter("T");
  wordChain[0][1] = makeLetter("D");
  wordChain[1][1] = makeLetter("O");
  wordChain[3][1] = makeLetter("G");
  wordChain[0][5] = makeLetter("Q");
  wordChain[5][1] = makeLetter("R");
  const wordChainResult = resolve(wordChain, dict, 2, wwPeel);
  eq("word chains", wordChainResult.chains, 2);
  if (!wordChainResult.words.some((w) => w.word === "CAT")) errors.push("word chain missed CAT");
  if (!wordChainResult.words.some((w) => w.word === "DOG")) errors.push("word chain missed DOG");
  eq("off the run stayed", wordChain[0][5] && wordChain[0][5].letter, "Q");
  eq("inner side stayed", wordChain[5][1] && wordChain[5][1].letter, "R");

  const blocked = empty();
  blocked[2][0] = makeLetter("C");
  blocked[2][1] = makeLetter("A");
  blocked[2][2] = makeLetter("T");
  blocked[0][1] = makeLetter("B");
  blocked[1][1] = makeLetter("Z");
  blocked[1][1].coffin = 3;
  resolve(blocked, dict, 2, wwPeel);
  eq("coffin held the step", blocked[0][1] && blocked[0][1].letter, "B");
  eq("coffin stayed put", blocked[1][1] && blocked[1][1].letter, "Z");

  const plugged = empty();
  plugged[3][0] = makeLetter("C");
  plugged[3][1] = makeLetter("A");
  plugged[3][2] = makeLetter("T");
  plugged[0][1] = makeLetter("B");
  plugged[1][1] = makePlug();
  resolve(plugged, dict, 2, wwPeel);
  eq("plug held the step", plugged[0][1] && plugged[0][1].letter, "B");
  eq("plug stayed put", !!(plugged[1][1] && plugged[1][1].plug), true);

  const two = empty();
  "QZXJQZXJ".split("").forEach((ch, x) => { two[1][x] = makeLetter(ch); });
  "QZXJQZXJ".split("").forEach((ch, x) => { two[2][x] = makeLetter(ch); });
  two[0][4] = makeLetter("B");
  two[6][4] = makeLetter("S");
  const twoResult = resolve(two, dict, 2, wwPeel);
  eq("two lines", twoResult.fullLines, 2);
  eq("two stepped", two[2][4] && two[2][4].letter, "B");
  eq("two left home", two[0][4], null);
  eq("south of two stayed", two[6][4] && two[6][4].letter, "S");

  const vert = empty();
  vert[0][5] = makeLetter("D");
  vert[1][5] = makeLetter("O");
  vert[2][5] = makeLetter("G");
  vert[0][6] = makeLetter("B");
  vert[5][6] = makeLetter("Q");
  const vertResult = resolve(vert, dict, 2, wwPeel);
  eq("vert word", vertResult.words.map((w) => w.word).join(","), "DOG");
  eq("vert closed", vert[0][5] && vert[0][5].letter, "B");
  eq("vert left outer", vert[0][6], null);
  eq("vert off span", vert[5][6] && vert[5][6].letter, "Q");

  const lineChain = empty();
  lineChain[5][0] = makeLetter("C");
  lineChain[5][1] = makeLetter("A");
  lineChain[5][2] = makeLetter("T");
  "QZXJQZX".split("").forEach((ch, i) => { lineChain[6][i + 1] = makeLetter(ch); });
  lineChain[7][0] = makeLetter("B");
  lineChain[7][1] = makeLetter("Q");
  lineChain[7][2] = makeLetter("Z");
  const lineChainResult = resolve(lineChain, dict, 2, wwPeel);
  eq("word made a line", lineChainResult.chains, 2);
  eq("word made a line count", lineChainResult.fullLines, 1);
  if (!lineChainResult.words.some((w) => w.word === "CAT")) errors.push("line chain missed CAT");

  const shape = empty();
  "QZXJQZXJ".split("").forEach((ch, x) => { shape[3][x] = makeLetter(ch); });
  shape[2][0] = makeLetter("B");
  const shapeResult = resolve(shape, dict, 2, wwPeel);
  eq("shape words", shapeResult.words.length, 0);
  eq("shape lines", shapeResult.fullLines, 1);
  eq("b closed", shape[3][0] && shape[3][0].letter, "B");
  eq("b left the outer row", shape[2][0], null);

  const both = empty();
  "CATQZXJB".split("").forEach((ch, x) => { both[5][x] = makeLetter(ch); });
  const bothResult = resolve(both, dict, 2, wwPeel);
  const catHit = bothResult.words.find((w) => w.word === "CAT");
  eq("both elevated", !!(catHit && catHit.elevated), true);
  eq("both line", bothResult.fullLines >= 1, true);
  eq("line empty", both[5].every((c) => c == null), true);

  eq("elevated base", weigh("CAT", [null, null, null], { elevated: true }).sum, (3 + 1 + 1) * ELEVATED);
  eq("tile after base", weigh("CAT", ["gleam", null, null], { elevated: true }).sum, 3 * ELEVATED * 2 + ELEVATED + ELEVATED);
  eq("hush after base", weigh("A", ["hush"], { elevated: true }).sum, 0);

  const scored = createGame(dict, 3);
  scored.floor = Array.from({ length: 15 }, () => Array(15).fill(null));
  scored.floor[8][0] = makeLetter("C");
  scored.floor[8][1] = makeLetter("A");
  scored.floor[8][2] = makeLetter("T");
  scored.floor[0][0] = makeLetter("Q");
  scored.floor[0][1] = makeLetter("Z");
  scored.score = 0;
  scoreFloor(scored);
  const wordOnly = scored.score;
  eq("word message", scored.message, "CAT — a small animal");
  eq("leftover stayed", scored.floor[0][0] && scored.floor[0][0].letter, "Q");
  scored.floor = Array.from({ length: 15 }, () => Array(15).fill(null));
  "CATQZXJBQZXJBQZ".split("").forEach((ch, x) => { scored.floor[8][x] = makeLetter(ch); });
  scored.score = 0;
  const dual = scoreFloor(scored);
  if (!(scored.score > wordOnly)) errors.push("elevated line did not outscore the word");
  if (!dual.words.some((w) => w.word === "CAT" && w.elevated)) errors.push("score path missed the elevated word");

  scored.floor = Array.from({ length: 15 }, () => Array(15).fill(null));
  "QZXJQZXJQZXJQZX".split("").forEach((ch, x) => { scored.floor[4][x] = makeLetter(ch); });
  scored.floor[1][1] = makeLetter("B");
  scored.score = 0;
  scoreFloor(scored);
  if (scored.score <= 0) errors.push("a full line of non-words did not score");
  eq("line message", scored.message, "Cleared only on shape");
  eq("shape notice", clearNotice([], 1, () => ""), "Cleared only on shape");
  eq("word notice", clearNotice([{ word: "CAT", elevated: false }], 0, () => "a small animal"), "CAT — a small animal");
  eq("listed notice", clearNotice([{ word: "AAA", elevated: false }], 0, () => ""), "AAA — a word");
  eq("word not shape", clearNotice([{ word: "CAT", elevated: true, cells: [{}, {}, {}] }], 1, () => "a small animal"), "CAT — a small animal");
  eq("word and shape", clearNotice([{ word: "CAT", elevated: false }], 1, () => "a small animal"), "CAT — a small animal · Cleared only on shape");
  eq("b stepped in", scored.floor[2][1] && scored.floor[2][1].letter, "B");
  eq("b left outer", scored.floor[1][1], null);

  scored.piece = { name: "I", wall: 0, col: 2, row: 0, cells: [{ x: 0, y: 0, letter: "E", rime: 0 }] };
  beginRush(scored);
  eq("rush armed", scored.rush, true);
  eq("rush holds", scored.piece.row, 0);
  if (!softDrop(scored) || scored.piece.row !== 1) errors.push("rush teleported");
  if (spawn(null) !== false) errors.push("spawn of nothing did not refuse");
  eq("theme pay", scored.themeBonus, 0);
  const catGame = createGame(dict, 2);
  catGame.floor = Array.from({ length: 15 }, () => Array(15).fill(null));
  catGame.floor[8][0] = makeLetter("C");
  catGame.floor[8][1] = makeLetter("A");
  catGame.floor[8][2] = makeLetter("T");
  catGame.floor[0][0] = makeLetter("Q");
  catGame.score = 0;
  scoreFloor(catGame);
  eq("theme bonus", catGame.themeBonus, 300);
  eq("cat comes", catGame.summon, "cat");
  for (const problem of selfCheckFaces()) errors.push(problem);
  for (const problem of selfCheckRounds()) errors.push(problem);
  for (const problem of selfCheckShaft()) errors.push(problem);
  for (const problem of selfCheckMark()) errors.push(problem);

  const open = createGame(dict, 11);
  eq("open rim", open.rim, 0);
  eq("open pay", open.pay, 1);
  open.piece = { name: "O", wall: 0, col: 2, row: 6, cells: [{ x: 0, y: 0, letter: "E", rime: 0 }] };
  commit(open);
  eq("mid wall lives", open.over, null);
  eq("mid wall kept", open.walls[0][6][2] && open.walls[0][6][2].letter, "E");
  eq("wall not locked", open.wallLock[0], 0);
  const topped = createGame(dict, 11);
  topped.piece = { name: "O", wall: 0, col: 2, row: -1, cells: [{ x: 0, y: 0, letter: "E", rime: 0 }] };
  commit(topped);
  eq("out the top", topped.over, "well");
  const iron = createGame(dict, 11);
  armMode(iron, "iron");
  eq("iron line", iron.rim, IRON_ROWS);
  eq("iron pay", iron.pay, 2);
  iron.piece = { name: "O", wall: 0, col: 3, row: 6, cells: [{ x: 0, y: 0, letter: "E", rime: 0 }] };
  commit(iron);
  eq("below the line lives", iron.over, null);
  iron.piece = { name: "O", wall: 1, col: 3, row: 2, cells: [{ x: 0, y: 0, letter: "E", rime: 0 }] };
  commit(iron);
  eq("into the line", iron.over, "well");
  const lift = createGame(dict, 11);
  armMode(lift, "iron");
  eq("one lift", noteClearRim(lift, 20), "lift");
  eq("line moved", lift.rim, IRON_ROWS - 1);
  lift.rim = 1;
  eq("opens", noteClearRim(lift, 20), "open");
  eq("quiet", lift.honey, 20);
  eq("pay held", lift.pay, 2);
  lift.floor[0][0] = makeLetter("D");
  lift.floor[0][0].devil = true;
  lift.floor[0][0].devilAt = 0;
  eq("quiet holds the square", advanceRim(lift, 19), "");
  eq("quiet ends", advanceRim(lift, 2), "quiet-end");
  eq("hold restarts", lift.floor[0][0].devilAt > 0, true);
  lift.clock = lift.floor[0][0].devilAt;
  eq("within the hold", advanceRim(lift, DEVIL_HOLD - 1), "");
  eq("square overstays", advanceRim(lift, 2), "iron-back");
  eq("line restored", lift.rim, IRON_ROWS);
  eq("pay still iron", lift.pay, 2);
  eq("devil pay", devilScore({ devils: 1, devilCombo: 0 }), DEVIL_PAY);
  eq("devil combo", devilScore({ devils: 1, devilCombo: 1 }), DEVIL_PAY * DEVIL_COMBO);
  const devilFloor = empty();
  devilFloor[0][0] = makeLetter("C");
  devilFloor[0][0].devil = true;
  devilFloor[0][1] = makeLetter("A");
  devilFloor[0][2] = makeLetter("T");
  for (let x = 3; x < 8; x++) devilFloor[0][x] = makeLetter("B");
  const devilClear = resolve(devilFloor, dict, 2, wwPeel);
  eq("devil left", devilClear.devils, 1);
  eq("devil with word and line", devilClear.devilCombo, 1);
  const plain = createGame(dict, 21);
  const doubled = createGame(dict, 21);
  const catRow = () => {
    const floor = Array.from({ length: 15 }, () => Array(15).fill(null));
    floor[8][0] = makeLetter("C");
    floor[8][1] = makeLetter("A");
    floor[8][2] = makeLetter("T");
    return floor;
  };
  plain.floor = catRow();
  doubled.floor = catRow();
  plain.score = 0;
  doubled.score = 0;
  armMode(doubled, "iron");
  scoreFloor(plain);
  scoreFloor(doubled);
  eq("iron score", doubled.score, plain.score * 2);

  const turned = empty();
  turned[0][0] = makeLetter("A");
  quarterTurn(turned, 1);
  eq("quarter corner", turned[0][7] && turned[0][7].letter, "A");
  eq("quarter left empty", turned[0][0], null);
  const bare = createGame(dict, 31);
  bare.floor = Array.from({ length: 15 }, () => Array(15).fill(null));
  eq("no red no turn", quarter(bare), false);
  eq("bare down held", bare.down, 2);
  const vesselGame = createGame(dict, 31);
  vesselGame.floor = Array.from({ length: 15 }, () => Array(15).fill(null));
  vesselGame.floor[14][0] = makeLetter("C");
  vesselGame.floor[14][1] = makeLetter("A");
  vesselGame.floor[14][2] = makeLetter("T");
  vesselGame.floor[14][3] = makeLetter("Z");
  vesselGame.floor[14][3].devil = true;
  const vesselResult = quarter(vesselGame);
  eq("red allows the turn", !!vesselResult, true);
  eq("down quartered", vesselGame.down, 3);
  eq("turn found CAT", !!(vesselResult && vesselResult.words && vesselResult.words.some((w) => w.word === "CAT")), true);
  eq("turn pay", vesselGame.vesselBonus >= VESSEL_WORD, true);
  eq("turn rose", vesselGame.risen && vesselGame.risen.length >= 3, true);
  eq("pay formula", vesselPay({ words: [{}], fullLines: 1, devils: 1 }) > VESSEL_WORD, true);

  const north = wallFlightEnd(0, 7, 6);
  const northStart = worldOfWall(0, 7, 6);
  eq("flight still inside", alongOpposite(0, northStart) < 0, true);
  eq("flight past the far wall", alongOpposite(0, north) > 1, true);
  eq("east flight crosses", alongOpposite(1, wallFlightEnd(1, 4, 3)) > 1, true);
  eq("pick north", pickWall({ x: 0, y: 4, z: 0 }, { x: 0, y: 0, z: -1 }), 0);
  eq("pick south", pickWall({ x: 0, y: 4, z: 0 }, { x: 0, y: 0, z: 1 }), 2);
  eq("pick east", pickWall({ x: 0, y: 4, z: 0 }, { x: 1, y: 0, z: 0 }), 1);
  eq("pick west", pickWall({ x: 0, y: 4, z: 0 }, { x: -1, y: 0, z: 0 }), 3);

  const wallGame = createGame(dict, 5);
  for (let r = 0; r < WALL_H; r++) for (let c = 0; c < FLOOR; c++) wallGame.walls[0][r][c] = null;
  wallGame.walls[0][4][0] = makeLetter("C");
  wallGame.walls[0][4][1] = makeLetter("A");
  wallGame.walls[0][4][2] = makeLetter("T");
  wallGame.score = 0;
  wallGame.themeBonus = 0;
  wallGame.wordsCleared = 0;
  eq("wall word clears", scoreParkedWalls(wallGame), true);
  eq("wall word fifth", wallGame.gained, 3);
  eq("wall theme fifth", wallGame.themeBonus, 60);
  eq("wall word gone", wallGame.walls[0][4][0], null);

  const shapeWall = createGame(dict, 5);
  for (let r = 0; r < WALL_H; r++) for (let c = 0; c < FLOOR; c++) shapeWall.walls[1][r][c] = null;
  for (let r = 0; r < WALL_H; r++) shapeWall.walls[1][r][2] = makeLetter("Q");
  shapeWall.score = 0;
  shapeWall.themeBonus = 0;
  shapeWall.gained = 0;
  eq("wall shape clears", scoreParkedWalls(shapeWall), true);
  eq("wall shape fifth", shapeWall.gained, 20);

  const cold = createGame(dict, 7);
  cold.walls[2][3][1] = makeLetter("Z");
  cold.walls[2][3][1].ice = true;
  cold.walls[2][3][1].iceAt = 0;
  cold.clock = ICE_HOLD - 1;
  eq("ice waits", advanceIce(cold).length, 0);
  cold.clock = ICE_HOLD;
  const froze = advanceIce(cold);
  eq("ice freezes one", froze.length, 1);
  eq("one wall locked", cold.wallLock.reduce((n, v) => n + (v > 0 ? 1 : 0), 0), 1);
  eq("ice spent", cold.walls[2][3][1].ice, false);
  eq("frozen wall refuses", fits(cold, { wall: froze[0], col: 2, row: 1, cells: [{ x: 0, y: 0, letter: "E", rime: 0 }] }), false);
  eq("open wall still fits", fits(cold, { wall: (froze[0] + 1) % 4, col: 2, row: 1, cells: [{ x: 0, y: 0, letter: "E", rime: 0 }] }), true);

  const spin = createGame(dict, 9);
  for (let r = 0; r < WALL_H; r++) for (let c = 0; c < FLOOR; c++) spin.walls[0][r][c] = null;
  eq("no red no wall turn", quarterWall(spin, 0), false);
  spin.walls[0][0][14] = makeLetter("A");
  spin.walls[0][0][14].devil = true;
  spin.wallLock = [1, 1, 1, 1];
  spin.round = 2;
  spin.score = 0;
  spin.gained = 0;
  eq("wall turn", quarterWall(spin, 0), true);
  eq("thawed", spin.wallLock.join(""), "0000");
  eq("thaw pay", spin.score, THAW_PAY * 2);
  eq("letter stayed on the wall", !!(spin.walls[0][11][0] && spin.walls[0][11][0].letter === "A"), true);

  const wide = Array.from({ length: 3 }, () => Array(5).fill(null));
  wide[0][4] = makeLetter("C");
  wide[1][4] = makeLetter("A");
  wide[2][4] = makeLetter("T");
  const wideHit = resolveWall(wide, dict, 2);
  eq("far column word", wideHit.words.some((w) => w.word === "CAT"), true);

  const shaft = createTomb();
  shaft.bank.bones = 2;
  eq("buy spikes", buyTrap(shaft, 3), true);
  eq("spike stock", shaft.floors[3].spike, 3);
  shaft.heroes.push({ archetype: "squire", hp: 10, maxHp: 10, sanity: 4, floor: 3, progress: 0, step: 1, broke: false });
  stepTomb(shaft);
  stepTomb(shaft);
  eq("two crossings", shaft.floors[3].spike, 1);
  stepTomb(shaft);
  eq("spike spent", shaft.floors[3].trap, false);
  const hp = shaft.heroes[0] ? shaft.heroes[0].hp : 0;
  stepTomb(shaft);
  eq("spent spike is quiet", shaft.heroes[0] ? shaft.heroes[0].hp : hp, hp);

  const seat = frostSeat(0);
  eq("glow toward the stone", seat.glow.z < seat.face.z, true);
  eq("lamp into the shaft", seat.lamp.z > seat.face.z, true);
  eq("north sheet faces up", frostSheetAxes(0).normal.join(","), "0,1,0");
  eq("north sheet reaches south", frostSheetAxes(0).up.join(","), "0,0,1");
  eq("east sheet reaches west", frostSheetAxes(1).up.join(","), "-1,0,0");

  eq("dry waits", dryDevilChance({ clock: 17, clearAt: 0, honey: 0 }), 0);
  eq("dry rises", dryDevilChance({ clock: DRY_AFTER + 22, clearAt: 0, honey: 0 }) > 0.18, true);
  eq("honey is not dry", dryDevilChance({ clock: 80, clearAt: 0, honey: 3 }), 0);
  const stamped = { clock: 40, clearAt: 0, honey: 0 };
  noteClearClock(stamped);
  eq("a clear restarts the quiet", dryDevilChance(stamped), 0);

  const dryGame = createGame(dict, 12);
  dryGame.drops = 0;
  dryGame.honey = 0;
  dryGame.clock = 9;
  dryGame.clearAt = 0;
  dryGame.piece = null;
  dryGame.next = { name: "I", wall: 0, col: 2, row: 0, cells: [{ x: 0, y: 0, letter: "E", rime: 0 }] };
  let nRoll = 0;
  dryGame.rng = () => (nRoll++ % 2 === 0 ? 0.2 : 0.5);
  spawn(dryGame);
  eq("no red square yet", dryGame.next.cells.some((c) => c.devil), false);
  nRoll = 0;
  dryGame.clock = DRY_AFTER + 30;
  dryGame.clearAt = 0;
  dryGame.honey = 0;
  dryGame.rng = () => {
    nRoll += 1;
    if (nRoll === 1) return 0.2;
    if (nRoll === 2) return 0.5;
    return 0;
  };
  spawn(dryGame);
  eq("a long quiet brings a red square", dryGame.next.cells.some((c) => c.devil), true);
  nRoll = 0;
  dryGame.honey = 6;
  dryGame.clock = 100;
  dryGame.rng = () => (nRoll++ === 0 ? 0.3 : 0);
  spawn(dryGame);
  eq("the quiet holds them off", dryGame.next.cells.some((c) => c.devil), false);

  function blankGame(seed) {
    const game = createGame(dict, seed);
    for (let z = 0; z < FLOOR; z++) game.floor[z].fill(null);
    for (let w = 0; w < 4; w++) for (let r = 0; r < WALL_H; r++) for (let c = 0; c < FLOOR; c++) game.walls[w][r][c] = null;
    game.score = 0;
    game.gained = 0;
    game.themeBonus = 0;
    game.wordsCleared = 0;
    game.doubleNext = false;
    return game;
  }
  const stay = blankGame(8);
  stay.floor[4][4] = makeLetter("E");
  stay.walls[0][WALL_H - 1][0] = makeLetter("C");
  stay.walls[0][WALL_H - 1][1] = makeLetter("A");
  stay.walls[0][WALL_H - 1][2] = makeLetter("T");
  scoreFloor(stay);
  eq("a letter holds the walls", stay.walls[0][WALL_H - 1][0] && stay.walls[0][WALL_H - 1][0].letter, "C");
  eq("the edge stays empty", stay.floor[0][0], null);

  const gift = blankGame(4);
  gift.floor[8][0] = makeLetter("D");
  gift.floor[8][1] = makeLetter("O");
  gift.floor[8][2] = makeLetter("G");
  gift.walls[0][WALL_H - 1][0] = makeLetter("C");
  gift.walls[0][WALL_H - 1][1] = makeLetter("A");
  gift.walls[0][WALL_H - 1][2] = makeLetter("T");
  gift.walls[0][WALL_H - 1][4] = makeLetter("E");
  gift.walls[0][WALL_H - 2][5] = makeLetter("Z");
  gift.walls[2][0][0] = makeLetter("Y");
  gift.walls[1][WALL_H - 1][3] = makeLetter("Q");
  const blockedCell = floorCell(1, 3, 0);
  gift.floor[blockedCell.z][blockedCell.x] = makePlug();
  gift.clock = 12;
  scoreFloor(gift);
  eq("the step is said", gift.message.indexOf("The walls step down.") >= 0, true);
  eq("CAT left the wall", gift.walls[0][WALL_H - 1][0], null);
  eq("Z came down one", gift.walls[0][WALL_H - 1][5] && gift.walls[0][WALL_H - 1][5].letter, "Z");
  eq("Y came down one", gift.walls[2][1][0] && gift.walls[2][1][0].letter, "Y");
  const yFloor = floorCell(2, 0, 0);
  eq("Y is not on the floor yet", gift.floor[yFloor.z][yFloor.x], null);
  eq("a blocked column stays", gift.walls[1][WALL_H - 1][3] && gift.walls[1][WALL_H - 1][3].letter, "Q");
  eq("two words", gift.gainWords, 2);
  eq("floor theme, not a fifth", gift.themeBonus, 300);
  eq("floor pay", gift.gained > 3, true);
  eq("the clear restarted the quiet", gift.clearAt, 12);
  eq("E remains on the floor", gift.floor[0][4] && gift.floor[0][4].letter, "E");

  function comboGame(devil) {
    const game = blankGame(6);
    game.floor[8][0] = makeLetter("D");
    game.floor[8][1] = makeLetter("O");
    game.floor[8][2] = makeLetter("G");
    const letters = "CATQQQQQQQQQQQQ";
    for (let col = 0; col < FLOOR; col++) {
      const cell = makeLetter(letters[col]);
      if (devil && col === 0) cell.devil = true;
      game.walls[0][WALL_H - 1][col] = cell;
    }
    scoreFloor(game);
    return game;
  }
  const plainLine = comboGame(false);
  const markedLine = comboGame(true);
  eq("the step reads a line", markedLine.gainLines >= 1, true);
  eq("the step reads the word", markedLine.gainWords >= 2, true);
  eq("word and line together", markedLine.gained - plainLine.gained, DEVIL_PAY * DEVIL_COMBO);

  eq("soak shrugs one", wardenSoak(4), 3);
  eq("soak keeps a point", wardenSoak(1), 1);
  eq("censer mends", censerMend(5, 8), 6);
  eq("censer is full", censerMend(8, 8), 8);
  eq("bell pulls", bellPull(800), 450);
  eq("bell stays", bellPull(200), 0);
  eq("landing weighs", threatMark(2, 3, 4), 8);

  const held = createTomb();
  held.bank.bones = 4;
  held.bank.ichor = 1;
  eq("buy warden", buyDefender(held, 3, "warden"), true);
  const warden = held.floors[3].defenders[0];
  held.heroes.push({ archetype: "squire", hp: 10, maxHp: 10, sanity: 4, floor: 3, progress: 0.2, step: 1, broke: false });
  held.heroes.push({ archetype: "thief", hp: 10, maxHp: 10, sanity: 5, floor: 3, progress: 0.4, step: 1.25, broke: false });
  stepTomb(held);
  eq("warden shrugged", warden.hp, 11);
  eq("the second hero is held", held.heroes[1].progress, 0.4);
  eq("the second hero is cut", held.heroes[1].hp < 10, true);

  const scent = createTomb();
  scent.bank.ichor = 1;
  scent.floors[2].defenders.push({ type: "skeleton", hp: 4, max: 6, pace: 0, dir: 1 });
  eq("buy censer", buyCenser(scent, 2), true);
  stepTomb(scent);
  eq("censer mended", scent.floors[2].defenders[0].hp, 5);
  eq("censer burns down", scent.floors[2].censer, 3);

  const softened = createTomb();
  softened.bank.ichor = 1;
  softened.floors[2].defenders.push({ type: "banshee", hp: 4, max: 4, pace: 0, dir: 1 });
  buyCenser(softened, 2);
  softened.heroes.push({ archetype: "squire", hp: 8, maxHp: 8, sanity: 10, floor: 2, progress: 0, step: 1, broke: false });
  stepTomb(softened);
  eq("censer softens the banshee", softened.heroes[0].sanity, 8);

  const rung = createTomb();
  rung.bank.shards = 1;
  rung.heroes.push({ archetype: "squire", hp: 8, maxHp: 8, sanity: 4, floor: 3, progress: 0.8, step: 1, broke: false });
  rung.heroes.push({ archetype: "thief", hp: 8, maxHp: 8, sanity: 5, floor: 4, progress: 0.5, step: 1, broke: false });
  rung.heroes.push({ archetype: "cleric", hp: 8, maxHp: 8, sanity: 8, floor: 2, progress: 0.9, step: 1, broke: false });
  eq("ring the bell", ringBell(rung, 3), true);
  eq("this landing pulled", rung.heroes[0].progress, 0.45);
  eq("the landing above pulled", rung.heroes[1].progress, 0.15);
  eq("the landing below stays", rung.heroes[2].progress, 0.9);
  eq("hum at the throne", humLow(0, 7), 11600);
  eq("hum high at the throne", humHigh(0, 7), 16900);
  eq("hum one landing up", humLow(6, 7), 11600 - Math.floor((1800 * 6) / 7));
  eq("hum above the stair", humHigh(9, 4), 16900 - Math.floor((2200 * 3) / 4));
  eq("twenty demonstrations", DEMOS.length, 20);
  eq("demonstrations draw", exerciseDemos(), 20); // 2.40: forge chart, veteran road, traps
  const shown = demoPays();
  eq("a shown word pays", shown.floor > 0, true);
  eq("a shown wall pays less", shown.wall > 0 && shown.wall < shown.floor, true);

  const laid = createBoard();
  const markCells = new Set();
  for (const m of MARKS) {
    eq("mark free " + m.id, kindAt(laid, m.x, m.z), null);
    const key = m.x + "," + m.z;
    eq("mark once " + m.id, markCells.has(key), false);
    markCells.add(key);
  }
  eq("fifteen marks", MARKS.length, 15);

  const quietAsh = blankGame(21);
  quietAsh.floor[0][0] = makeLetter("Q");
  scoreFloor(quietAsh);
  eq("a quiet square stays", quietAsh.tallies.ash | 0, 0);

  const ashGame = blankGame(22);
  ashGame.floor[0][0] = makeLetter("C");
  ashGame.floor[0][1] = makeLetter("A");
  ashGame.floor[0][2] = makeLetter("T");
  scoreFloor(ashGame);
  eq("ash counted", ashGame.tallies.ash, 1);
  eq("post counted", ashGame.tallies.post, 1);
  eq("grit stays", ashGame.tallies.grit | 0, 0);
  noteTallies(ashGame, [{ x: 0, z: 0 }, { x: 0, z: 0 }]);
  eq("a repeated cell adds one", ashGame.tallies.ash, 2);

  const markedRow = blankGame(23);
  for (let x = 0; x < FLOOR; x++) markedRow.floor[0][x] = makeLetter("Q");
  scoreFloor(markedRow);
  eq("a shape counts ash", markedRow.tallies.ash, 1);
  eq("a shape counts the edge", markedRow.tallies.edge, 1);

  const wallOnly = blankGame(24);
  wallOnly.walls[0][WALL_H - 1][0] = makeLetter("C");
  wallOnly.walls[0][WALL_H - 1][1] = makeLetter("A");
  wallOnly.walls[0][WALL_H - 1][2] = makeLetter("T");
  scoreParkedWalls(wallOnly);
  eq("a wall clear leaves the marks", wallOnly.tallies.ash | 0, 0);

  const houndGate = createTomb();
  houndGate.bank.bones = 8;
  eq("hound without a tally", buyDefender(houndGate, 2, "hound"), false);
  eq("hound stays shut", buyDefender(houndGate, 2, "hound", {}), false);
  eq("a skeleton needs no mark", buyDefender(houndGate, 2, "skeleton"), true);
  eq("hound opens", buyDefender(houndGate, 2, "hound", { ash: 1 }), true);

  const hexBolt = createTomb();
  hexBolt.bank.ichor = 1;
  hexBolt.bank.shards = 1;
  eq("hexer opens", buyDefender(hexBolt, 2, "hexer", { wick: 1 }), true);
  const hex = hexBolt.floors[2].defenders[0];
  hexBolt.heroes.push({ archetype: "squire", hp: 20, maxHp: 20, sanity: 8, floor: 2, progress: 0.2, step: 1, broke: false });
  hexBolt.heroes.push({ archetype: "knight", hp: 20, maxHp: 20, sanity: 8, floor: 2, progress: 0.5, step: 0.55, broke: false });
  const heardBolt = stepTomb(hexBolt);
  eq("bolt hits the furthest", hexBolt.heroes[1].hp, 17);
  eq("the nearer one is unburned", hexBolt.heroes[0].hp, 20);
  eq("mana spent", hex.mana, 3);
  eq("the bolt was heard", heardBolt.includes("bolt"), true);
  hex.mana = 0;
  const hexHp = hex.hp;
  stepTomb(hexBolt);
  eq("an empty hexer holds still", hex.hp, hexHp);

  const mageBolt = createTomb();
  mageBolt.bank.ichor = 1;
  mageBolt.bank.shards = 1;
  buyDefender(mageBolt, 2, "hexer", { wick: 1 });
  mageBolt.ire = true;
  mageBolt.heroes.push({ archetype: "mage", hp: 20, maxHp: 20, sanity: 8, floor: 2, progress: 0.4, step: 0.85, broke: false });
  stepTomb(mageBolt);
  eq("a mage takes the heavier bolt", mageBolt.heroes[0].hp, 13);
  eq("the hexer is struck back", mageBolt.floors[2].defenders[0].hp, 4);

  const rangeCross = createTomb();
  rangeCross.heroes.push({ archetype: "ranger", hp: 8, maxHp: 8, sanity: 5, floor: 3, progress: 0, step: 1.1, broke: false });
  rangeCross.heroes.push({ archetype: "squire", hp: 8, maxHp: 8, sanity: 4, floor: 3, progress: 0, step: 1, broke: false });
  stepTomb(rangeCross);
  eq("ranger crosses faster", rangeCross.heroes[0].progress > rangeCross.heroes[1].progress, true);

  const dragged = createTomb();
  dragged.floors[2].defenders.push({ type: "wight", hp: 10, max: 10, pace: 0, dir: 1 });
  dragged.heroes.push({ archetype: "squire", hp: 10, maxHp: 10, sanity: 6, floor: 2, progress: 0.5, step: 1, broke: false });
  stepTomb(dragged);
  eq("a wight pulls them back", dragged.heroes[0].progress, 0.3);

  const openMarks = { rivet: 1, edge: 1, tin: 1, phial: 1, grit: 1, post: 1, brand: 1, nail: 1, lamp: 1, salt: 1, crown: 1, crumb: 1 };
  const plated = createTomb();
  plated.bank.bones = 20;
  plated.bank.ichor = 8;
  plated.bank.shards = 8;
  plated.bank.relics = 4;
  plated.floors[2].defenders.push({ type: "skeleton", hp: 6, max: 6, pace: 0, dir: 1 });
  eq("mail stays shut", buyWare(plated, 2, "mail", 0, {}), false);
  eq("mail", buyWare(plated, 2, "mail", 0, openMarks), true);
  eq("mail life", plated.floors[2].defenders[0].hp, 9);
  eq("mail once", buyWare(plated, 2, "mail", 0, openMarks), false);

  const honed = createTomb();
  honed.bank.ichor = 1;
  honed.floors[2].defenders.push({ type: "skeleton", hp: 6, max: 6, pace: 0, dir: 1 });
  eq("whetstone", buyWare(honed, 2, "whet", 0, openMarks), true);
  honed.heroes.push({ archetype: "squire", hp: 10, maxHp: 10, sanity: 6, floor: 2, progress: 0.4, step: 1, broke: false });
  stepTomb(honed);
  eq("an edge cuts deeper", honed.heroes[0].hp, 7);

  const tinned = createTomb();
  tinned.bank.ichor = 2;
  tinned.floors[2].defenders.push({ type: "skeleton", hp: 2, max: 6, pace: 0, dir: 1 });
  eq("canned mend", buyWare(tinned, 2, "can", 0, openMarks), true);
  eq("the can fills", tinned.floors[2].defenders[0].hp, 6);
  eq("a whole one refuses the can", buyWare(tinned, 2, "can", 0, openMarks), false);

  const sipped = createTomb();
  sipped.bank.shards = 2;
  sipped.floors[2].defenders.push({ type: "skeleton", hp: 6, max: 6, pace: 0, dir: 1 });
  eq("a skeleton refuses a phial", buyWare(sipped, 2, "phial", 0, openMarks), false);
  sipped.floors[2].defenders[0] = { type: "hexer", hp: 7, max: 7, mana: 1, maxMana: 4, pace: 0, dir: 1 };
  eq("mana phial", buyWare(sipped, 2, "phial", 0, openMarks), true);
  eq("the phial fills", sipped.floors[2].defenders[0].mana, 4);
  eq("a full phial stays", buyWare(sipped, 2, "phial", 0, openMarks), false);

  const oiled = createTomb();
  oiled.bank.bones = 2;
  oiled.floors[2].trap = true;
  oiled.floors[2].spike = 1;
  eq("oil", buyWare(oiled, 2, "oil", 0, openMarks), true);
  eq("oil feeds a spike", oiled.floors[2].spike, 2);
  oiled.floors[2].spike = 3;
  eq("full spikes refuse oil", buyWare(oiled, 2, "oil", 0, openMarks), false);

  const roomy = createTomb();
  roomy.bank.bones = 8;
  roomy.bank.relics = 1;
  const rats = { crumb: 1, post: 1 };
  eq("rat one", buyDefender(roomy, 2, "rat", rats), true);
  eq("rat two", buyDefender(roomy, 2, "rat", rats), true);
  eq("rat three", buyDefender(roomy, 2, "rat", rats), true);
  eq("rat four shut", buyDefender(roomy, 2, "rat", rats), false);
  eq("banner", buyWare(roomy, 2, "banner", 0, rats), true);
  eq("rat four", buyDefender(roomy, 2, "rat", rats), true);
  eq("the landing widens", roomy.floors[2].cap, 4);

  const branded = createTomb();
  branded.bank.shards = 2;
  eq("brand", buyWare(branded, 2, "brand", 0, openMarks), true);
  eq("the brand is on", branded.ire, true);
  eq("brand once", buyWare(branded, 2, "brand", 0, openMarks), false);

  const nailed = createTomb();
  nailed.bank.bones = 1;
  nailed.bank.shards = 1;
  eq("nail needs someone", buyWare(nailed, 2, "nail", 0, openMarks), false);
  nailed.heroes.push({ archetype: "squire", hp: 8, maxHp: 8, sanity: 6, floor: 2, progress: 0.2, step: 1, broke: false });
  eq("nail", buyWare(nailed, 2, "nail", 0, openMarks), true);
  eq("nail drains", nailed.heroes[0].sanity, 4);

  const lamped = createTomb();
  lamped.bank.ichor = 1;
  lamped.floors[2].defenders.push({ type: "skeleton", hp: 6, max: 6, pace: 0, dir: 1 });
  eq("lamp", buyWare(lamped, 2, "lamp", 0, openMarks), true);
  lamped.heroes.push({ archetype: "squire", hp: 10, maxHp: 10, sanity: 6, floor: 2, progress: 0.4, step: 1, broke: false });
  stepTomb(lamped);
  eq("a lamp softens a blow", lamped.floors[2].defenders[0].hp, 5);
  eq("a lamp burns down", lamped.floors[2].defenders[0].lamp, 1);

  const salted = createTomb();
  salted.floors[2].defenders.push({ type: "skeleton", hp: 2, max: 6, salt: 1, pace: 0, dir: 1 });
  salted.heroes.push({ archetype: "knight", hp: 16, maxHp: 16, sanity: 6, floor: 2, progress: 0.4, step: 0.55, broke: false });
  stepTomb(salted);
  eq("salt holds", salted.floors[2].defenders[0].hp, 1);
  eq("salt is spent", salted.floors[2].defenders[0].salt, 0);

  const crowned = createTomb();
  crowned.floors[2].defenders.push({ type: "skeleton", hp: 14, max: 14, crown: 1, pace: 0, dir: 1 });
  crowned.heroes.push({ archetype: "knight", hp: 20, maxHp: 20, sanity: 6, floor: 2, progress: 0.4, step: 0.55, broke: true });
  stepTomb(crowned);
  eq("crown soaks once", crowned.floors[2].defenders[0].hp, 11);

  return errors;
}
