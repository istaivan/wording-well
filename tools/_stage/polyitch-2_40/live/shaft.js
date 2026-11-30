// The stair as a side view. The throne is the bottom floor.
// Each landing's ladder is at the other end from the landing above.
// Attackers and defenders are raster figures: two frames, stepped in time.

import { threatMark } from "./stair.js";
import { JOBS } from "./language-jobs.js";

const WALK = [
  ["..##..", ".####.", "..##..", ".####.", "######", ".####.", ".#..#.", "#....#"],
  ["..##..", ".####.", "..##..", ".####.", "######", ".####.", "..##..", "..##.."],
];
const CLIMB = [
  ["..##..", "######", "..##..", ".####.", "######", ".#..#.", "#....#", ".#..#."],
  ["..##..", ".#..#.", "..##..", ".####.", "######", "..##..", ".#..#.", "#....#"],
];
const STRIKE = [
  ["..##..", ".####.", "..##..", ".####o", "######", ".####.", ".#..#.", "#....#"],
  ["..##..", ".####.", "..##o.", ".####.", "######", ".####.", "..##..", "..##.."],
];
const SHEET = [
  [".####.", "..##..", ".####.", "..##..", ".####.", "..##..", ".####.", "..##.."],
  ["..##..", ".####.", "..##..", ".####.", "..##..", ".####.", "..##..", ".####."],
];

export function ladderEnd(i) {
  return (i % 2) === 0 ? "left" : "right";
}

export function actorRows(kind, pose, frame) {
  const f = frame & 1;
  const src = kind === "banshee" ? SHEET : pose === "climb" ? CLIMB : pose === "strike" ? STRIKE : WALK;
  const rows = src[f].map((row) => row.split(""));
  if (kind === "skeleton" && rows[4]) {
    rows[4][2] = ".";
    rows[4][3] = ".";
  }
  if (kind === "warden") {
    rows[0][1] = "#";
    rows[0][4] = "#";
    rows[2] = "######".split("");
    if (rows[5]) {
      rows[5][0] = "#";
      rows[5][5] = "#";
    }
  }
  if (kind === "knight" && rows[3]) rows[3][0] = "o";
  if (kind === "ghoul" && rows[1]) rows[1][5] = "#";
  if (kind === "cleric" && rows[2]) rows[2][5] = "o";
  if (kind === "thief" && rows[0]) rows[0] = ".####.".split("");
  if (kind === "hound") {
    rows[0] = "......".split("");
    rows[1] = "..##..".split("");
    rows[6] = "######".split("");
    rows[7] = "#.##.#".split("");
  }
  if (kind === "hexer") {
    rows[0] = ".####.".split("");
    rows[1] = "#.##.#".split("");
    if (rows[2]) rows[2][0] = "o";
  }
  if (kind === "wight") {
    rows[0] = "######".split("");
    rows[1] = "######".split("");
    rows[7] = "######".split("");
  }
  if (kind === "rat") {
    rows[0] = "......".split("");
    rows[1] = "......".split("");
    rows[2] = "..##..".split("");
    rows[3] = ".####.".split("");
    rows[6] = ".#..#.".split("");
    rows[7] = "......".split("");
  }
  if (kind === "mage") {
    rows[0] = "..##..".split("");
    rows[1] = ".####.".split("");
    if (rows[3]) rows[3][5] = "o";
  }
  if (kind === "ranger") {
    rows[0] = ".####.".split("");
    rows[1] = "######".split("");
    if (rows[6]) rows[6][0] = "#";
  }
  return rows.map((row) => row.join(""));
}

export function paintActor(ctx, x, y, kind, pose, frame, face, scale) {
  const rows = actorRows(kind, pose, frame);
  const u = Math.max(1, scale | 0);
  const ink = {
    skeleton: "#efe6d6", ghoul: "#6e8f78", banshee: "#c9d4e0", knight: "#8f3b3b", warden: "#8a6a4a",
    hound: "#8a5a3a", hexer: "#6a4a8a", wight: "#9aa0a8", rat: "#6a5a4a",
    squire: "#f3e2a4", thief: "#9a8f6e", cleric: "#d7e4ea", mage: "#d7c4ea", ranger: "#6e8f72",
  }[kind] || "#efe6d6";
  const top = y - rows.length * u;
  rows.forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx++) {
      const ch = row[rx];
      if (ch === ".") continue;
      const col = face < 0 ? row.length - 1 - rx : rx;
      ctx.fillStyle = ch === "o" ? "#f3e2a4" : ink;
      ctx.fillRect(x + col * u, top + ry * u, u, u);
    }
  });
  return top;
}

function endX(end, w) {
  return end === "left" ? 10 : Math.max(28, w - 22);
}

export function stairFrame(tomb, w, h, buildFloor) {
  const floors = tomb.floors || [];
  const n = Math.max(1, floors.length);
  const pad = 6;
  const band = (h - pad * 2) / n;
  const walkL = 30;
  const walkR = Math.max(walkL + 8, w - 36);
  return floors.map((fl, i) => {
    const top = pad + (n - 1 - i) * band;
    const platform = top + band - 8;
    const ladder = ladderEnd(i);
    const arrive = ladder === "left" ? "right" : "left";
    const defenders = (fl.defenders || []).map((d) => ({
      ref: d,
      type: d.type,
      hp: d.hp,
      max: d.max || d.hp,
      x: walkL + (d.pace || 0) * (walkR - walkL),
      y: platform,
      face: (d.dir || 1) >= 0 ? 1 : -1,
      pose: "walk",
    }));
    const blockers = defenders.filter(d => d.hp > 0 && d.type !== 'banshee' && d.type !== 'hexer');
    const heroes = (tomb.heroes || []).filter((hero) => hero.floor === i && hero.hp > 0).map((hero, k) => {
      const mate = blockers[k] || null;
      const progress = hero.progress || 0;
      const xA = endX(arrive, w);
      const xB = endX(ladder, w);
      let x = xA + progress * (xB - xA);
      let y = platform;
      let pose = "walk";
      if (mate) {
        mate.pose = 'strike';
        pose = "strike";
        x = mate.x + (mate.x >= (xA + xB) / 2 ? -14 : 14);
        y = platform - (progress < 0.2 ? (0.2 - progress) / 0.2 * Math.min(16, band * 0.35) : 0);
      } else if (progress < 0.28) {
        pose = "climb";
        x = xA;
        y = platform - (1 - progress / 0.28) * Math.min(18, band * 0.45);
      } else {
        x = xA + ((progress - 0.28) / 0.72) * (xB - xA);
      }
      return {
        ref: hero,
        type: hero.archetype,
        hp: hero.hp,
        max: hero.maxHp || hero.hp,
        x, y, pose,
        face: mate ? (x < mate.x ? 1 : -1) : (xB >= xA ? 1 : -1),
        fighting: pose === "strike",
      };
    });
    defenders.forEach((d, k) => {
      if (heroes[k] && heroes[k].fighting) {
        d.pose = "strike";
        d.face = heroes[k].x < d.x ? 1 : -1;
      }
    });
    const remnants = (fl.remnants || []).map((r) => ({
      kind: r.kind, type: r.type, age: r.age,
      x: Math.round(walkL + (((r.slot | 0) * 0.23 + 0.08) % 1) * (walkR - walkL)),
      y: platform,
      fade: JOBS.remnantLeft(r.age | 0) / 4,
    }));
    return {
      i, top, platform, band, ladder, arrive, remnants,
      trap: !!fl.trap,
      spike: fl.trap ? (fl.spike == null ? 3 : fl.spike) : 0,
      censer: fl.censer | 0,
      bell: fl.bell | 0,
      cage: fl.cage | 0, stone: fl.stone | 0, blades: fl.blades | 0, rubble: fl.rubble | 0, spin: fl.spin | 0,
      threat: threatMark((fl.defenders || []).length, fl.trap ? (fl.spike == null ? 3 : fl.spike) : 0, fl.censer | 0),
      throne: i === 0,
      selected: i === buildFloor,
      defenders, heroes,
    };
  });
}

// A remnant on the platform: a heap of bones for a hero, a broken helm for a defender.
export function paintRemnant(ctx, x, y, kind, type, fade) {
  ctx.save();
  ctx.globalAlpha = Math.max(0.15, fade == null ? 1 : fade);
  if (kind === "hero") {
    const cloth = { squire: "#f3e2a4", knight: "#8f3b3b", cleric: "#d7e4ea", thief: "#9a8f6e", mage: "#d7c4ea", ranger: "#6e8f72" }[type] || "#c4b49a";
    ctx.fillStyle = cloth; ctx.fillRect(x - 1, y - 2, 12, 2);
    ctx.fillStyle = "#efe6d6";
    ctx.fillRect(x, y - 4, 6, 1); ctx.fillRect(x + 4, y - 5, 6, 1); ctx.fillRect(x + 2, y - 3, 7, 1);
    ctx.fillRect(x + 8, y - 7, 3, 3);
    ctx.fillStyle = "#1a1218"; ctx.fillRect(x + 9, y - 6, 1, 1);
  } else {
    ctx.fillStyle = "#6a6470"; ctx.fillRect(x, y - 3, 8, 3); ctx.fillRect(x + 1, y - 5, 5, 2);
    ctx.fillStyle = "#1a1218"; ctx.fillRect(x + 3, y - 5, 1, 4);
    ctx.fillStyle = "#c4b49a"; ctx.fillRect(x + 9, y - 2, 3, 2);
  }
  ctx.restore();
}

export function selfCheckShaft() {
  const problems = [];
  const floors = Array.from({ length: 7 }, () => ({ defenders: [], trap: false }));
  const tomb = { floors, heroes: [] };
  const h = 7 * 46 + 12;
  const frame = stairFrame(tomb, 220, h, 6);
  if (frame.length !== 7) problems.push("the dungeon is not seven floors");
  if (!(frame[0].platform > frame[6].platform)) problems.push("the throne is not the bottom floor");
  for (let i = 0; i < 6; i++) {
    if (frame[i].ladder === frame[i + 1].ladder) problems.push("a ladder repeats the end above it");
  }
  if (!(frame[6].selected && !frame[5].selected)) problems.push("the chosen landing is not marked");
  floors[6].defenders.push({ type: "skeleton", hp: 6, max: 6, pace: 0, dir: 1 });
  const parked = stairFrame(tomb, 220, h, 6);
  floors[6].defenders[0].pace = 1;
  const paced = stairFrame(tomb, 220, h, 6);
  if (!(paced[6].defenders[0].x > parked[6].defenders[0].x)) problems.push("a defender does not pace");
  tomb.heroes.push({ archetype: "squire", hp: 8, maxHp: 8, floor: 5, progress: 0 });
  const climbing = stairFrame(tomb, 220, h, 6);
  tomb.heroes[0].progress = 1;
  const crossed = stairFrame(tomb, 220, h, 6);
  if (!(crossed[5].heroes[0].y > climbing[5].heroes[0].y)) problems.push("a hero does not descend");
  if (climbing[5].heroes[0].pose !== "climb") problems.push("a hero on a ladder does not climb");
  floors[6].defenders.length = 0;
  tomb.heroes[0].floor = 6;
  tomb.heroes[0].progress = 0.6;
  floors[6].defenders.push({ type: "skeleton", hp: 6, max: 6, pace: 0.5, dir: 1 });
  const fight = stairFrame(tomb, 220, h, 6);
  if (!fight[6].heroes[0].fighting || fight[6].heroes[0].pose !== "strike") problems.push("a hero does not strike");
  floors[6].defenders[0].type = 'hexer';
  const ranged = stairFrame(tomb, 220, h, 6);
  if (ranged[6].heroes[0].fighting) problems.push('a nonblocking hexer holds a painted hero');
  floors[6].defenders[0].type = 'skeleton';
  const a = actorRows("skeleton", "walk", 0).join("");
  const b = actorRows("skeleton", "walk", 1).join("");
  if (a === b) problems.push("a walker has only one frame");
  if (actorRows("banshee", "walk", 0).join("") === a) problems.push("a banshee shares a body");
  if (actorRows("warden", "walk", 0).join("") === a) problems.push("a warden shares a body");
  for (const kind of ["hound", "hexer", "wight", "rat", "mage", "ranger"]) {
    if (actorRows(kind, "walk", 0).join("") === a) problems.push("a " + kind + " shares a body");
  }
  floors[6].censer = 4;
  floors[6].bell = 2;
  const marked = stairFrame(tomb, 220, h, 6);
  if (marked[6].censer !== 4 || marked[6].bell !== 2) problems.push("a censer or a bell is not on the landing");
  if (marked[6].threat < 2) problems.push("a landing with a defender does not weigh");
  floors[6].remnants = [{ kind: "hero", type: "mage", age: 1, slot: 2 }];
  const fallen = stairFrame(tomb, 220, h, 6);
  if (fallen[6].remnants.length !== 1 || !(fallen[6].remnants[0].fade < 1)) problems.push("a remnant is not on its landing");
  return problems;
}
