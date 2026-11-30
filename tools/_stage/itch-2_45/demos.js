// Splash scenes. Each one plays a mechanic the well already has.
// The numbers come from the same scoring the game uses.

import { createGame, scoreFloor, scoreParkedWalls } from "./well.js";
import { makeLetter } from "./thaw.js";
import { paintActor } from "./shaft.js";
import { craft, paintBinding } from './crafting.js';
import { createTomb, buyDefender, buyWare } from './tomb.js';
import { scarLanding, stepTomb } from './tomb.js';
import { train, paintDiscipline } from './training.js';
import { paintChance, dingRate } from './multichance.js';
import { paintForgeChart, paintVeteranChart } from './chart.js';
import { TRAPS, buildTrap, stepTraps, paintCage, paintCagedBars, paintStone, paintRubble, paintBlades } from './traps.js';
import { paintChevrons, paintRankSquare } from './insignia.js';
import { onPress } from './touch.js';

export const DEMOS = [
  { id: "word", short: "Word", title: "A word leaves", line: "A word of the range's theme spells, and the stones lift off the floor." },
  {id:'chance',short:'Hidden',title:'The stone has another reading',line:'A pale frame and violet raster mark a rare stone. One to four hidden letters share its square. The well checks them whenever it reads a spelling. A hidden reading flashes into view and pays extra; several answering stones lift the ding higher.'},
  { id: "shape", short: "Line", title: "A full line", line: "A line that spells nothing still leaves. The well calls that a clear on shape." },
  { id: "turn", short: "Turn", title: "The floor turns", line: "While a red square sits on the floor, the floor turns and the cleared stones rise toward you." },
  { id: "wall", short: "Wall", title: "A wall turns", line: "A wall with a red square turns. What leaves flies at the far wall, and the pay is a fifth." },
  { id: "iron", short: "Iron", title: "The iron line", line: "The iron line sits down from the top. A strong stretch lifts it, and for a while no red square falls." },
  { id: "quiet", short: "Quiet", title: "A long quiet", line: "Go too long without a word or a full line, and the red squares stir and come thicker." },
  { id: "step", short: "Step", title: "The walls step", line: "When no lettered stone is left on the floor, every wall steps down and the well reads again." },
  { id: "light", short: "Light", title: "A pale light", line: "A blue square that stays freezes a wall. The stone holds a pale light until a turn opens it." },
  { id: "stair", short: "Stair", title: "The stair", line: "A warden holds the landing. A censer mends. A bell pulls them back. Spikes wear down." },
  { id: "grow", short: "Grow", title: "Words grow", line: "A three- or four-letter word may be collected or staked; the well names the longer words one stone away. Y waits up to three drops, N takes the word. A staked stone wears a gold coin. A two that can grow waits one quiet drop on its own." },
  { id: "carve", short: "Carve", title: "A carved word", line: "A notched stone carries the start of a long word. The next stone carries the rest. Lay it at the open end." },
  { id: "cipher", short: "Cipher", title: "The cipher stone", line: "A violet stone keeps its letter in a small program. Each layer you peel beside it runs the program on, until it prints the letter." },
  { id: "parcel", short: "Parcel", title: "Parcels and tasks", line: "A word over a marked square collects a bone, ichor, relic or shard. Each range sets a task, and finishing it pays." },
  { id: "fallen", short: "Fallen", title: "The fallen", line: "The fallen leave remnants. A hero's bones pay a bone as they fade. A defender who sees two heroes fall becomes a veteran." },
  { id: 'bindings', short: 'Bind', title: 'Bound parts', line: 'Score the parts\' marks, equip a defender, then bind once. Graveplate strengthens mail and edge. Wickglass gives a hexer room for six mana. Thornsalt answers three blows with a point of its own.' },
  {id:'forge',short:'Forge',title:'What the stair can make',line:'Words fill four purses. A scored floor mark opens its ware. Two wares on one defender, and the purse, make a binding. The lit path walks each binding in turn.'},
  {id:'training',short:'Veteran',title:'The veteran chooses',line:'A veteran chooses once, for one relic. Patient mends life; Vigilant banks a ward; Studious draws a hexer\'s mana; Keening readies a banshee\'s deeper cry, each four stair steps. Emberedge burns three strikes; Saltglass keeps reserve mana; Ashcrown holds two shadow lives. The pips and flashes tell when they answer.'},
  {id:'road',short:'Road',title:'The veteran\'s road',line:'Two heroes fall on its landing and a defender becomes a veteran, rank I. More scars raise it to V, each rank a life, its chevrons and corner numeral showing how far it has come. Then it may choose one discipline.'},
  {id:'traps',short:'Traps',title:'Traps on the landing',line:'Spikes wear with each crossing. A cage takes the first hero and holds it three steps, unable to climb or strike back. A hung stone falls once on the strongest. A blade wheel cuts everyone on the landing for four turns. They stack.'},
];

const PAINT = {
  word: paintWord,
  chance:paintChanceDemo,
  shape: paintShape,
  turn: paintTurn,
  wall: paintWall,
  iron: paintIron,
  quiet: paintQuiet,
  step: paintStep,
  light: paintLight,
  stair: paintStair,
  grow: paintGrow,
  carve: paintCarve,
  cipher: paintCipher,
  parcel: paintParcel,
  fallen: paintFallen,
  bindings: paintBindings,
  forge: (ctx, w, h, t) => { backdrop(ctx, w, h); const id = paintForgeChart(ctx, w, h, t); banner(ctx, w, h, describeRecipe(id)); },
  training: paintTraining,
  road: (ctx, w, h, t) => { backdrop(ctx, w, h); paintVeteranChart(ctx, w, h, t); },
  traps: paintTraps,
};

function tinyDict() {
  const words = new Set(["CAT", "DOG", "WELL"]);
  return {
    has: (w) => words.has(String(w || "").toUpperCase()),
    gloss: (w) => (String(w).toUpperCase() === "CAT" ? "a small hunter" : ""),
    size: words.size,
    total: words.size,
  };
}

function emptyWell(g) {
  for (const row of g.floor) row.fill(null);
  for (let w = 0; w < 4; w++) for (const row of g.walls[w]) row.fill(null);
  g.score = 0;
  g.gained = 0;
  g.themeBonus = 0;
  g.wordsCleared = 0;
  g.doubleNext = false;
}

export function demoPays() {
  const dict = tinyDict();
  const floorGame = createGame(dict, 4);
  floorGame.shortGrace = 0; // The attract diagram shows the clear, not the intervening locks.
  emptyWell(floorGame);
  floorGame.floor[7][5] = makeLetter("C");
  floorGame.floor[7][6] = makeLetter("A");
  floorGame.floor[7][7] = makeLetter("T");
  scoreFloor(floorGame);
  const wallGame = createGame(dict, 5);
  wallGame.shortGrace = 0;
  emptyWell(wallGame);
  const h = wallGame.walls[0].length - 1;
  wallGame.walls[0][h][0] = makeLetter("C");
  wallGame.walls[0][h][1] = makeLetter("A");
  wallGame.walls[0][h][2] = makeLetter("T");
  scoreParkedWalls(wallGame);
  return { floor: floorGame.gained | 0, wall: wallGame.gained | 0 };
}

let pays = null;
function pay() {
  if (!pays) pays = demoPays();
  return pays;
}

function spanPhase(t, spans) {
  const total = spans.reduce((a, b) => a + b, 0);
  let u = t % total;
  for (let i = 0; i < spans.length; i++) {
    if (u < spans[i]) return { i, u: spans[i] ? u / spans[i] : 1 };
    u -= spans[i];
  }
  return { i: spans.length - 1, u: 1 };
}

function smooth(u) {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
}

function backdrop(ctx, w, h) {
  ctx.fillStyle = "#100c10";
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createRadialGradient(w * 0.5, h * 0.46, 40, w * 0.5, h * 0.5, w * 0.62);
  g.addColorStop(0, "#2a201c");
  g.addColorStop(1, "#100c10");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function stone(ctx, x, y, s, o) {
  const opt = o || {};
  ctx.save();
  ctx.globalAlpha = opt.alpha == null ? 1 : opt.alpha;
  ctx.translate(x + s / 2, y + s / 2);
  ctx.scale(opt.scale || 1, opt.scale || 1);
  ctx.translate(-s / 2, -s / 2);
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.fillRect(4, 5, s, s);
  let fill = opt.live ? "#f3e2a4" : "#c4b49a";
  if (opt.devil) fill = "#8f2430";
  if (opt.ice) fill = "#2f6fbe";
  if (opt.plug) fill = "#8d8474";
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, s, s);
  if(opt.alternates?.length)paintChance(ctx,0,0,s,opt.alternates.length);
  ctx.strokeStyle = "rgba(255,248,230,0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, s - 4, s - 4);
  if (opt.devil) {
    ctx.fillStyle = "#f3e2a4";
    ctx.beginPath();
    ctx.moveTo(s * 0.26, s * 0.62);
    ctx.lineTo(s * 0.38, s * 0.92);
    ctx.lineTo(s * 0.5, s * 0.62);
    ctx.moveTo(s * 0.5, s * 0.62);
    ctx.lineTo(s * 0.62, s * 0.92);
    ctx.lineTo(s * 0.74, s * 0.62);
    ctx.fill();
  }
  if (opt.ice) {
    ctx.strokeStyle = "#cfeaff";
    ctx.strokeRect(s * 0.22, s * 0.16, s * 0.56, s * 0.68);
  }
  if (opt.rime) {
    ctx.fillStyle = "rgba(186,214,222,0.5)";
    ctx.fillRect(0, 0, s, s * 0.42);
  }
  ctx.fillStyle = "#1a1218";
  ctx.font = "bold " + Math.floor(s * 0.46) + "px Georgia";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (opt.plug) ctx.fillText("∩", s / 2, s / 2 + 2);
  else if (opt.letter) ctx.fillText(opt.letter, s / 2, s * 0.46);
  ctx.restore();
}

function pit(ctx, x, y, cols, rows, s) {
  ctx.fillStyle = "#1a1418";
  ctx.fillRect(x - 18, y - 18, cols * s + 36, rows * s + 36);
  ctx.strokeStyle = "#3a2c32";
  ctx.lineWidth = 8;
  ctx.strokeRect(x - 14, y - 14, cols * s + 28, rows * s + 28);
  ctx.strokeStyle = "#6e6256";
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 4, y - 4, cols * s + 8, rows * s + 8);
}

function banner(ctx, w, h, text) {
  ctx.fillStyle = "#f3e2a4";
  ctx.font = "16px Georgia";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, w / 2, h - 28);
}

function paintWord(ctx, w, h, t) {
  backdrop(ctx, w, h);
  const s = 64;
  const x0 = w / 2 - s * 1.5;
  const y0 = h / 2 - s * 0.2;
  pit(ctx, x0, y0, 3, 1, s);
  const ph = spanPhase(t, [1400, 400, 1600, 800]);
  const letters = ["C", "A", "T"];
  for (let i = 0; i < 3; i++) {
    let y = y0;
    let alpha = 1;
    let scale = 1;
    if (ph.i === 0) y = y0 - (1 - smooth(Math.max(0, ph.u * 1.4 - i * 0.18))) * 180;
    if (ph.i === 2) {
      const u = smooth(ph.u);
      y = y0 - u * 90;
      scale = 1 + u * 1.1;
      alpha = 1 - u;
    }
    if (ph.i === 3) alpha = 0;
    stone(ctx, x0 + i * s, y, s, { letter: letters[i], alpha, scale, live: ph.i === 0 });
  }
  if (ph.i >= 2) banner(ctx, w, h, "CAT — a small hunter   +" + pay().floor);
  else banner(ctx, w, h, "The stones settle");
}

export function chanceExample(){
  const dict=tinyDict(),build=hidden=>{const g=createGame(dict,19,null,{fairFill:false,multichance:false});emptyWell(g);g.shortGrace=0;for(let i=0;i<3;i++)g.floor[7][5+i]=makeLetter('CXT'[i]);if(hidden)g.floor[7][6].alternates=['A','O','U','E'];return g;};
  const face=build(false),hidden=build(true);scoreFloor(face);const result=scoreFloor(hidden);
  return {faceWords:face.wordsCleared,hiddenWords:hidden.wordsCleared,word:result.words[0]?.word,score:hidden.gained,used:hidden.chanceDing,rate:dingRate(hidden.chanceDing),reveals:hidden.chanceReveals};
}
let chanceShown;
function paintChanceDemo(ctx,w,h,t){
  chanceShown ||= chanceExample();backdrop(ctx,w,h);const ph=spanPhase(t,[1300,1200,1000,1800]),s=72,x=w/2-s*1.5,y=h*0.46;
  pit(ctx,x,y,3,1,s);
  for(let i=0;i<3;i++){let letter='CXT'[i],rise=0,alpha=1;if(ph.i>=2){if(i===1)letter=chanceShown.reveals[0].letter;if(ph.i===3){rise=ph.u*90;alpha=1-ph.u;}}stone(ctx,x+i*s,y-rise,s,{letter,alternates:i===1?['A','O','U','E']:null,alpha,scale:ph.i===2&&i===1?1+0.2*Math.sin(ph.u*Math.PI*4):1});}
  if(ph.i>=2){ctx.strokeStyle='#bffaff';ctx.lineWidth=4;ctx.beginPath();ctx.arc(w/2,y+s/2,45+ph.u*35,0,Math.PI*2);ctx.stroke();}
  banner(ctx,w,h,['The patterned stone arrives','The face alone spells no word','The hidden letter answers: '+chanceShown.word,'+'+chanceShown.score+' points; the ding rises '+Math.round((chanceShown.rate-1)*100)+'%'][ph.i]);
}

function paintShape(ctx, w, h, t) {
  backdrop(ctx, w, h);
  const s = 48;
  const n = 8;
  const x0 = (w - n * s) / 2;
  const y0 = h / 2 - s * 0.1;
  pit(ctx, x0, y0, n, 1, s);
  const ph = spanPhase(t, [1200, 1500, 900]);
  const letters = ["Q", "Z", "Q", "X", "Q", "J", "Q", "Z"];
  for (let i = 0; i < n; i++) {
    let alpha = 1;
    let scale = 1;
    let y = y0;
    if (ph.i === 0) y = y0 - (1 - smooth(Math.max(0, ph.u * 1.3 - i * 0.06))) * 140;
    if (ph.i === 1) {
      const u = smooth(ph.u);
      y = y0 - u * 70;
      scale = 1 + u * 0.8;
      alpha = 1 - u;
    }
    if (ph.i === 2) alpha = 0;
    stone(ctx, x0 + i * s, y, s, { letter: letters[i], alpha, scale });
  }
  banner(ctx, w, h, ph.i === 0 ? "A line fills" : "Cleared only on shape");
}

function paintTurn(ctx, w, h, t) {
  backdrop(ctx, w, h);
  const s = 54;
  const x0 = w / 2 - s * 1.5;
  const y0 = h / 2 - s * 0.4;
  const ph = spanPhase(t, [900, 1100, 1600, 700]);
  ctx.save();
  ctx.translate(w / 2, y0 + s / 2);
  if (ph.i === 1) ctx.rotate(smooth(ph.u) * Math.PI / 2);
  ctx.translate(-w / 2, -(y0 + s / 2));
  pit(ctx, x0, y0, 3, 1, s);
  const show = ph.i < 2;
  if (show) {
    stone(ctx, x0, y0, s, { letter: "D", devil: true });
    stone(ctx, x0 + s, y0, s, { letter: "O" });
    stone(ctx, x0 + s * 2, y0, s, { letter: "G" });
  }
  ctx.restore();
  if (ph.i >= 2) {
    const u = ph.i === 2 ? smooth(ph.u) : 1;
    for (let i = 0; i < 3; i++) {
      const scale = 1 + u * 2.2;
      const y = y0 - u * 150;
      stone(ctx, x0 + i * s - (scale - 1) * s * 0.2, y, s, {
        letter: "DOG"[i], devil: true, scale, alpha: 1 - u,
      });
    }
  }
  banner(ctx, w, h, ph.i < 2 ? "The floor turns" : "The cleared stones rise");
}

function paintWall(ctx, w, h, t) {
  backdrop(ctx, w, h);
  const s = 46;
  const left = 70;
  const floorX = 200;
  const y0 = h / 2 - s * 2;
  ctx.fillStyle = "#241c20";
  ctx.fillRect(floorX, y0, s * 6, s * 4);
  ctx.strokeStyle = "#6e6256";
  ctx.strokeRect(floorX, y0, s * 6, s * 4);
  const ph = spanPhase(t, [800, 1800, 900]);
  const letters = ["C", "A", "T"];
  for (let i = 0; i < 3; i++) {
    let x = left;
    let y = y0 + i * s;
    let scale = 1;
    let alpha = 1;
    if (ph.i === 1) {
      const u = smooth(Math.max(0, ph.u - i * 0.08));
      x = left + u * (floorX + s * 6 - left);
      y = y0 + s * 1.2 + (i - 1) * s * (1 - u * 0.4);
      scale = 1 + u * 1.6;
      alpha = 1 - u * 0.85;
    }
    if (ph.i === 2) alpha = 0;
    stone(ctx, x, y, s, { letter: letters[i], devil: i === 0, scale, alpha });
  }
  ctx.fillStyle = "#c4b49a";
  ctx.font = "14px Georgia";
  ctx.textAlign = "left";
  ctx.fillText("near wall", left, y0 - 18);
  ctx.textAlign = "right";
  ctx.fillText("far wall", floorX + s * 6, y0 - 18);
  const nums = pay();
  banner(ctx, w, h, "Floor +" + nums.floor + "    wall +" + nums.wall);
}

function paintIron(ctx, w, h, t) {
  backdrop(ctx, w, h);
  const s = 36;
  const cols = 4;
  const rows = 7;
  const x0 = w / 2 - (cols * s) / 2;
  const y0 = 70;
  ctx.fillStyle = "#241c20";
  ctx.fillRect(x0 - 10, y0, cols * s + 20, rows * s);
  const ph = spanPhase(t, [1600, 1400, 1600]);
  const drop = ph.i === 0 ? 2 : ph.i === 2 ? 2 : 0;
  const lineY = y0 + drop * s;
  ctx.strokeStyle = "#8f2430";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x0 - 16, lineY);
  ctx.lineTo(x0 + cols * s + 16, lineY);
  ctx.stroke();
  for (let r = 3; r < rows; r++) {
    stone(ctx, x0 + s, y0 + r * s + 4, s - 6, { letter: "WELL"[r - 3] || "E" });
  }
  const reds = ph.i === 1 ? 0 : 2;
  for (let i = 0; i < reds; i++) {
    const bob = ph.i === 2 ? Math.sin(t / 180 + i) * 4 : 0;
    stone(ctx, x0 + (i + 2) * s, y0 + (rows - 1) * s + bob, s - 6, { letter: "X", devil: true });
  }
  const say = ph.i === 0 ? "The iron line holds" : ph.i === 1 ? "A quiet. No red squares." : "The quiet ends";
  banner(ctx, w, h, say);
}

function paintQuiet(ctx, w, h, t) {
  backdrop(ctx, w, h);
  const s = 58;
  const x0 = w / 2 - s * 2;
  const y0 = h / 2 - 20;
  pit(ctx, x0, y0, 4, 1, s);
  const ph = spanPhase(t, [1000, 2200, 1000]);
  const n = ph.i === 0 ? 1 : ph.i === 1 ? 1 + Math.floor(ph.u * 3) : 4;
  for (let i = 0; i < 4; i++) {
    if (i >= n) continue;
    const bob = Math.sin(t / 160 + i) * (ph.i === 0 ? 0 : 6);
    stone(ctx, x0 + i * s, y0 + bob, s, { letter: "QRZX"[i], devil: true, menace: n });
  }
  banner(ctx, w, h, ph.i === 0 ? "The floor is quiet" : "The red squares smell a long quiet");
}

function paintStep(ctx, w, h, t) {
  backdrop(ctx, w, h);
  const s = 40;
  const x0 = w / 2 - s * 2;
  const y0 = 78;
  const ph = spanPhase(t, [1100, 1200, 1400]);
  ctx.fillStyle = "#1a1418";
  ctx.fillRect(x0, y0, s * 4, s * 6);
  const drop = ph.i === 0 ? 0 : 1;
  const letters = ["C", "A", "T", "S"];
  for (let i = 0; i < 4; i++) {
    const y = y0 + (1 - drop) * s + i * 0;
    stone(ctx, x0 + 8, y0 + s * (0.4 + i * 0.72) + (ph.i > 0 ? s * 0.35 : 0), s - 8, { letter: letters[i] });
  }
  if (ph.i === 0) {
    stone(ctx, x0 + s * 1.3, y0 + s * 4.3, s - 4, { letter: "E" });
  }
  if (ph.i >= 1) {
    const landed = ["C", "A", "T"];
    for (let i = 0; i < 3; i++) {
      let alpha = 1;
      let scale = 1;
      if (ph.i === 2) {
        const u = smooth(ph.u);
        scale = 1 + u;
        alpha = 1 - u;
      }
      stone(ctx, x0 + s * (0.4 + i), y0 + s * 4.35, s - 6, { letter: landed[i], alpha, scale });
    }
  }
  banner(ctx, w, h, ph.i === 0 ? "A letter still sits on the floor" : ph.i === 1 ? "The walls step down" : "The well reads them again");
}

function paintLight(ctx, w, h, t) {
  backdrop(ctx, w, h);
  const s = 42;
  const x0 = w / 2 - 30;
  const y0 = 64;
  ctx.fillStyle = "#241c20";
  ctx.fillRect(x0, y0, s + 24, s * 7);
  const ph = spanPhase(t, [900, 2000, 1200]);
  const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t / 140));
  if (ph.i === 1) {
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.4 * pulse;
    const glow = ctx.createLinearGradient(x0, y0, x0 + s, y0);
    glow.addColorStop(0, "rgba(159,212,255,0)");
    glow.addColorStop(0.5, "#9fd4ff");
    glow.addColorStop(1, "rgba(159,212,255,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x0 - 80, y0, 200, s * 7);
    for (let i = 0; i < 3; i++) {
      const yy = y0 + ((t / 18 + i * 70) % (s * 7));
      ctx.fillStyle = "rgba(207,234,255,0.85)";
      ctx.fillRect(x0 + 8, yy, s, 8);
    }
    ctx.restore();
    ctx.fillStyle = "rgba(159,212,255,0.18)";
    ctx.fillRect(x0 + s + 30, y0 + 40, 180, 120);
  }
  for (let r = 0; r < 6; r++) {
    stone(ctx, x0 + 8, y0 + 10 + r * (s - 4), s - 10, { letter: "STONE"[r] || "E", ice: ph.i === 1 && r === 2 });
  }
  if (ph.i === 0) stone(ctx, x0 + s + 70, y0 + s * 4, s, { letter: "B", ice: true });
  banner(ctx, w, h, ph.i === 0 ? "A blue square rests" : ph.i === 1 ? "The wall holds a pale light" : "A turn opens the wall");
}

function paintStair(ctx, w, h, t) {
  backdrop(ctx, w, h);
  const floors = 4;
  const band = 86;
  const top = 36;
  const left = 80;
  const right = w - 80;
  const ph = spanPhase(t, [1600, 1400, 1400, 1200]);
  for (let i = 0; i < floors; i++) {
    const y = top + (floors - 1 - i) * band;
    ctx.fillStyle = i === 0 ? "#3a2428" : "#241c20";
    ctx.fillRect(left, y, right - left, band - 16);
    ctx.fillStyle = "#3a2c32";
    ctx.fillRect(left, y + band - 20, right - left, 6);
    ctx.fillStyle = "#6e6256";
    const lx = i % 2 === 0 ? left + 24 : right - 36;
    ctx.fillRect(lx, y, 8, band - 16);
  }
  const ground = top + (floors - 1) * band + band - 36;
  const heroX = ph.i === 2 ? right * 0.55 - smooth(ph.u) * 80 : right * 0.62;
  paintActor(ctx, left + 120, ground, "warden", "walk", (t / 180) & 1, 1, 3);
  paintActor(ctx, heroX, ground - (ph.i === 0 ? 10 : 0), "squire", ph.i === 0 ? "climb" : "strike", (t / 160) & 1, -1, 3);
  paintActor(ctx, heroX + 70, ground, "thief", "walk", (t / 160) & 1, -1, 3);
  if (ph.i === 1 || ph.i === 3) {
    const bowl = left + 250;
    ctx.fillStyle = "#5a463c";
    ctx.fillRect(bowl, ground - 8, 28, 14);
    ctx.fillStyle = (t / 120) & 1 ? "#f3e2a4" : "#c47a3a";
    for (let i = 0; i < 4; i++) ctx.fillRect(bowl + 4 + i * 6, ground - 22 - (i % 2) * 4, 4, 10);
  }
  if (ph.i === 2) {
    ctx.fillStyle = "#f3e2a4";
    ctx.fillRect(w / 2, top + 20, 6, 10);
    ctx.fillRect(w / 2 - 8, top + 30, 22, 16);
  }
  const teeth = ph.i === 3 ? 1 : 3;
  ctx.fillStyle = teeth === 3 ? "#8f3b3b" : "#c4b49a";
  for (let i = 0; i < teeth; i++) ctx.fillRect(left + 300 + i * 28, ground + 8, 6, 16);
  const say = ["The warden holds them", "The censer burns", "The bell pulls them back", "The spikes wear"][ph.i];
  banner(ctx, w, h, say);
}

function heldMark(ctx, x, y, s) {
  ctx.strokeStyle = "rgba(243,226,164,0.95)";
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 6, y + 6, s - 12, s - 12);
}

function notch(ctx, x, y, s) {
  ctx.fillStyle = "#5a3a22";
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s * 0.26, y); ctx.lineTo(x, y + s * 0.26); ctx.closePath(); ctx.fill();
}

function paintGrow(ctx, w, h, t) {
  backdrop(ctx, w, h);
  const s = 64, x0 = w / 2 - s * 2, y0 = h / 2 - s * 0.2;
  pit(ctx, x0, y0, 4, 1, s);
  const ph = spanPhase(t, [1600, 900, 1500, 700]);
  const word = ["D", "O", "G"];
  for (let i = 0; i < 3; i++) {
    const leave = ph.i === 2 ? smooth(ph.u) : ph.i === 3 ? 1 : 0;
    stone(ctx, x0 + i * s, y0 - leave * 90, s, { letter: word[i], alpha: 1 - leave, scale: 1 + leave });
    if (ph.i === 0 && !leave) heldMark(ctx, x0 + i * s, y0, s);
  }
  if (ph.i >= 1) {
    const fall = ph.i === 1 ? 1 - smooth(ph.u) : 0;
    const leave = ph.i === 2 ? smooth(ph.u) : ph.i === 3 ? 1 : 0;
    stone(ctx, x0 + 3 * s, y0 - fall * 180 - leave * 90, s, { letter: "S", live: ph.i === 1, alpha: 1 - leave, scale: 1 + leave });
  }
  banner(ctx, w, h, ["DOG waits, held to grow", "An S at the open end", "DOGS leaves", "Longer words pay more"][ph.i]);
}

function paintCarve(ctx, w, h, t) {
  backdrop(ctx, w, h);
  const s = 56, x0 = w / 2 - s * 3, y0 = h / 2 - s * 0.2;
  pit(ctx, x0, y0, 6, 1, s);
  const ph = spanPhase(t, [1400, 1100, 1500, 700]);
  const word = "KITTEN";
  for (let i = 0; i < 6; i++) {
    const tail = i >= 4;
    if (tail && ph.i === 0) continue;
    const fall = tail && ph.i === 1 ? 1 - smooth(ph.u) : 0;
    const leave = ph.i === 2 ? smooth(ph.u) : ph.i === 3 ? 1 : 0;
    stone(ctx, x0 + i * s, y0 - fall * 160 - leave * 90, s, { letter: word[i], live: tail && ph.i === 1, alpha: 1 - leave, scale: 1 + leave });
    if (!leave) notch(ctx, x0 + i * s, y0 - fall * 160, s);
  }
  banner(ctx, w, h, ["Carved: KITT, the start of a long word", "The next stone carries EN", "KITTEN, carved whole: a relic", "Lay the rest at the open end"][ph.i]);
}

const CIPHER_FACES = "QXMBRDVKZ";
function paintCipher(ctx, w, h, t) {
  backdrop(ctx, w, h);
  const s = 96, x = w / 2 - s / 2, y = h / 2 - s * 0.6;
  pit(ctx, x, y, 1, 1, s);
  const ph = spanPhase(t, [900, 900, 900, 1800]);
  const layers = 3 - Math.min(3, ph.i);
  if (layers > 0) {
    ctx.fillStyle = "#3a2450"; ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = "#b48ce0"; ctx.lineWidth = 4; ctx.strokeRect(x + 5, y + 5, s - 10, s - 10);
    ctx.fillStyle = "#e6d8ff"; ctx.font = "bold 46px Georgia"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(CIPHER_FACES[(Math.floor(t / 110) + ph.i * 3) % CIPHER_FACES.length], x + s / 2, y + s / 2 + 2);
    ctx.font = "16px Georgia"; ctx.fillStyle = "#b48ce0"; ctx.fillText(String(layers), x + s - 16, y + 16);
  } else stone(ctx, x, y, s, { letter: "W", live: true });
  for (let i = 0; i < 3; i++) stone(ctx, x - 3.6 * 48 + i * 48, y + s + 24, 48, { letter: "OWL"[i], alpha: ph.i < 3 && Math.floor(t / 300) % 3 === i ? 1 : 0.35 });
  banner(ctx, w, h, layers > 0 ? "A word beside it peels a layer and runs the program on" : "The program prints W. The stone is a W.");
}

function paintParcel(ctx, w, h, t) {
  backdrop(ctx, w, h);
  const s = 64, x0 = w / 2 - s * 1.5, y0 = h / 2 - s * 0.4;
  pit(ctx, x0, y0, 3, 1, s);
  const ph = spanPhase(t, [1300, 1200, 1700]);
  ctx.fillStyle = "#8a2a3a"; ctx.fillRect(x0 + s + 8, y0 + 8, s - 16, s - 16);
  ctx.fillStyle = "#f3e2a4"; ctx.font = "bold 18px Georgia"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("+R", x0 + s * 1.5, y0 + s / 2);
  if (ph.i >= 1) {
    const leave = ph.i === 1 ? smooth(ph.u) : 1;
    for (let i = 0; i < 3; i++) stone(ctx, x0 + i * s, y0 - leave * 80, s, { letter: "OWL"[i], alpha: 1 - leave, scale: 1 + leave });
  } else for (let i = 0; i < 3; i++) stone(ctx, x0 + i * s, y0, s, { letter: "OWL"[i] });
  if (ph.i === 2) {
    ctx.fillStyle = "#f3e2a4"; ctx.font = "18px Georgia";
    ctx.fillText("Task: spell 2 words about night. 2/2", w / 2, y0 - 60);
  }
  banner(ctx, w, h, ["A word over the marked square", "+1 relic, at once", "The task is done: it pays, once"][ph.i]);
}

function paintFallen(ctx, w, h, t) {
  backdrop(ctx, w, h);
  const left = 100, right = w - 100, ground = h / 2 + 40;
  ctx.fillStyle = "#241c20"; ctx.fillRect(left, ground - 110, right - left, 110);
  ctx.fillStyle = "#3a2c32"; ctx.fillRect(left, ground, right - left, 8);
  const ph = spanPhase(t, [1300, 1300, 1500]);
  paintActor(ctx, left + 140, ground, "ghoul", ph.i === 0 ? "strike" : "walk", (t / 180) & 1, 1, 4);
  if (ph.i === 0) paintActor(ctx, left + 230, ground, "mage", "strike", (t / 160) & 1, -1, 4);
  else {
    ctx.save(); ctx.globalAlpha = ph.i === 1 ? 1 - ph.u * 0.6 : 0.4;
    ctx.fillStyle = "#d7c4ea"; ctx.fillRect(left + 220, ground - 4, 40, 4);
    ctx.fillStyle = "#efe6d6"; ctx.fillRect(left + 224, ground - 10, 22, 3); ctx.fillRect(left + 236, ground - 14, 22, 3); ctx.fillRect(left + 252, ground - 22, 10, 10);
    ctx.restore();
  }
  if (ph.i === 2) {
    ctx.fillStyle = "#e8b84a";
    const hx = left + 152, hy = ground - 50;
    ctx.fillRect(hx, hy, 8, 4); ctx.fillRect(hx + 8, hy - 4, 8, 4); ctx.fillRect(hx + 16, hy, 8, 4);
  }
  banner(ctx, w, h, ["The ghoul holds the landing", "The mage falls. Its bones pay a bone as they fade", "Two heroes fallen: the ghoul is a veteran"][ph.i]);
}

function bindingExample(id) {
  const t = createTomb(), marks = { rivet: 1, edge: 1, wick: 1, lamp: 1, phial: 1,salt:1,crown:1 };
  t.bank = { bones: 20, ichor: 20, relics: 20, shards: 20 };
  buyDefender(t,2,['graveplate','emberedge','ashcrown','thornsalt'].includes(id)?'skeleton':'hexer',marks);
  const gear={graveplate:['mail','whet'],wickglass:['lamp'],emberedge:['whet','lamp'],saltglass:['salt'],ashcrown:['crown','salt'],thornsalt:['whet','salt']}[id];
  for(const ware of gear)buyWare(t,2,ware,0,marks);
  const before = { ...t.floors[2].defenders[0] };
  craft(t, 2, id, 0, marks);
  return { before, after: t.floors[2].defenders[0] };
}
const bindingExamples = Object.fromEntries(['graveplate','wickglass','emberedge','saltglass','ashcrown','thornsalt'].map(id => [id, bindingExample(id)]));
import { RECIPES } from './crafting.js';
function describeRecipe(id) { const r = RECIPES[id]; return r ? r.name + ': ' + r.parts.join(' + ') + ', then the purse' : ''; }
function paintBindings(ctx, w, h, t) {
  backdrop(ctx, w, h);
  const ph = spanPhase(t, Array(Object.keys(bindingExamples).length*2).fill(1800));
  const id = Object.keys(bindingExamples)[Math.floor(ph.i/2)];
  const bound = !!(ph.i & 1), d = bindingExamples[id][bound ? 'after' : 'before'];
  const x = w / 2 - 18, y = h * 0.61;
  paintActor(ctx, x, y, d.type, 'walk', Math.floor(t / 280), 1, 6);
  if (bound) paintBinding(ctx, id, x - 80, y - 58, 48);
  ctx.fillStyle = '#f3e2a4'; ctx.font = 'bold 22px Georgia'; ctx.textAlign = 'center';
  const detail=id==='thornsalt'?(d.thorns||0)+' thorns · blow '+(2+d.edge):id==='ashcrown'?d.hp+' life · '+(d.lastStand||0)+' shadow lives':id==='graveplate'?d.hp+' life · blow '+(2+d.edge):id==='emberedge'?(d.embers||0)+' embers · blow '+(2+d.edge+(d.embers?1:0)):d.mana+' / '+d.maxMana+' mana'+(id==='saltglass'?' · reserve '+(d.reserve||0):'');
  ctx.fillText(detail,w/2,y+35);
  const say={graveplate:['Mail and whetstone, on one defender','Graveplate: mail and edge bound once'],wickglass:['A hexer with a lit lamp','Wickglass: six mana, filled once'],emberedge:['Whetstone and a lit lamp','Emberedge: three strikes burn harder'],saltglass:['A hexer with unused salt','Saltglass: two reserve mana answer'],ashcrown:['A crown and unused salt','Ashcrown: two shadow lives before the salt'],thornsalt:['Whetstone and unused salt','Thornsalt: three blows answered']}[id];
  banner(ctx,w,h,say[+bound]);
}

function trainingExample(id){const t=createTomb();t.bank={bones:3,relics:1,ichor:1,shards:1};buyDefender(t,2,id==='studious'?'hexer':id==='keening'?'banshee':'skeleton',{wick:1});scarLanding(t.floors[2]);scarLanding(t.floors[2]);if(id==='patient')t.floors[2].defenders[0].hp-=2;if(id==='studious')t.floors[2].defenders[0].mana=0;const before={...t.floors[2].defenders[0]};train(t,2,id,0);if(id==='patient'||id==='studious')for(let i=0;i<4;i++)stepTomb(t);return {before,after:t.floors[2].defenders[0]};}
const trainingExamples={steadfast:trainingExample('steadfast'),fervent:trainingExample('fervent'),patient:trainingExample('patient'),vigilant:trainingExample('vigilant'),studious:trainingExample('studious'),keening:trainingExample('keening')};
function paintTraining(ctx,w,h,t){
 backdrop(ctx,w,h);const ids=Object.keys(trainingExamples),ph=spanPhase(t,Array(ids.length*2).fill(1800)),id=ids[Math.floor(ph.i/2)];
 const chosen=!!(ph.i&1),d=trainingExamples[id][chosen?'after':'before'];
 paintActor(ctx,w/2-18,h*.6,d.type,'walk',Math.floor(t/280),1,6);
 paintChevrons(ctx,1,w/2+70,h*.6-110,4);paintRankSquare(ctx,1,w/2+112,h*.6-110,4);
 if(chosen)paintDiscipline(ctx,id,w/2-100,h*.6-55,48);
 ctx.fillStyle='#f3e2a4';ctx.font='bold 22px Georgia';ctx.textAlign='center';ctx.fillText(id==='keening'?(d.keen?'One keen ready':'Keen spent')+' · cry +2':id==='studious'?d.mana+' / '+d.maxMana+' mana':d.hp+' life · blow '+(2+(d.edge||0)+d.vet),w/2,h*.6+38);
 if(chosen&&id==='vigilant')ctx.fillText('One ward ready',w/2,h*.6+68);
 banner(ctx,w,h,chosen?(id==='steadfast'?'Steadfast: two more life':id==='fervent'?'Fervent: one harder blow':id==='patient'?'Patient: four steps mend one life':id==='vigilant'?'Vigilant: four steps ready one ward':id==='keening'?'Keening: four steps ready a deeper cry':'Studious: four steps draw one mana'):'Two heroes fell: the veteran may choose once');
}

// Traps: the real trap step on a small stair, played a beat at a time.
function trapStory() {
  const t = { floors: [{}, { defenders: [] }], heroes: [], bank: { bones: 20, ichor: 20, relics: 20, shards: 20 }, wave: 0 };
  for (const k of Object.keys(TRAPS)) buildTrap(t, 1, k);
  t.heroes = [{ archetype: 'knight', hp: 22, maxHp: 22, sanity: 9, floor: 1 }, { archetype: 'thief', hp: 9, maxHp: 9, sanity: 9, floor: 1 }];
  const beats = [JSON.parse(JSON.stringify(t))];
  for (let i = 0; i < 4; i++) { stepTraps(t, []); beats.push(JSON.parse(JSON.stringify(t))); }
  return beats;
}
const TRAP_BEATS = trapStory();
const TRAP_SAY = ['Cage, stone and blades wait on one landing', 'The cage takes the knight; the stone falls on it; the blades cut both', 'Held: no climb, no blow back. The blades turn again', 'The blades turn a third time; the rubble settles', 'The wheel stops; the cage lets go'];
function paintTraps(ctx, w, h, t) {
  backdrop(ctx, w, h);
  const ph = spanPhase(t, Array(TRAP_BEATS.length).fill(2000)), s = TRAP_BEATS[ph.i], fl = s.floors[1];
  const floor = h * 0.66, scale = 4;
  ctx.fillStyle = '#5a463c'; ctx.fillRect(60, floor, w - 120, 18); ctx.fillStyle = '#c4b49a'; ctx.fillRect(60, floor, w - 120, 4);
  ctx.save(); ctx.translate(0, 0); ctx.scale(scale, scale);
  const fy = floor / scale, top = fy - 52;
  if (fl.cage > 0) paintCage(ctx, 64, top + 26, 14);
  if (fl.stone > 0) paintStone(ctx, 26, top); else if (fl.rubble > 0) paintRubble(ctx, 26, fy, fl.rubble);
  if (fl.blades > 0) paintBlades(ctx, 104, fy, fl.blades, ph.i * 3 + Math.floor(t / 120));
  ctx.restore();
  s.heroes.forEach((hero, i) => {
    if (hero.hp <= 0) return;
    const x = 260 + i * 260;
    paintActor(ctx, x, floor, hero.archetype, 'walk', Math.floor(t / 280), -1, 6);
    if (hero.caged > 0) { ctx.save(); ctx.scale(scale, scale); paintCagedBars(ctx, Math.round(x / scale) + 3, Math.round(floor / scale)); ctx.restore(); }
    ctx.fillStyle = '#f3e2a4'; ctx.font = 'bold 18px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(hero.hp + ' life' + (hero.caged > 0 ? ' · held ' + hero.caged : ''), x + 36, floor + 46);
  });
  banner(ctx, w, h, TRAP_SAY[ph.i]);
}
export function trapExample() { return TRAP_BEATS; }

export function exerciseDemos() {
  const ctx = new Proxy({
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, fill() {},
    fillRect() {}, strokeRect() {}, fillText() {},
    createRadialGradient() { return { addColorStop() {} }; },
    createLinearGradient() { return { addColorStop() {} }; },
  }, { get: (t, p) => (p in t ? t[p] : () => {}), set: () => true });
  for (const d of DEMOS) PAINT[d.id](ctx, 880, 460, 1000);
  for (const d of DEMOS) PAINT[d.id](ctx, 880, 460, 2800);
  for(const d of DEMOS)PAINT[d.id](ctx,880,460,9400);
  for(const d of DEMOS)PAINT[d.id](ctx,880,460,13000);
  for(const d of DEMOS)PAINT[d.id](ctx,880,460,17000);
  return DEMOS.length;
}

export function mountDemos(goTo) {
  const title = document.querySelector('.card[data-card="0"]');
  if (!title || document.querySelector(".card.demo")) return;
  let after = title;
  for (const d of DEMOS) {
    const section = document.createElement("section");
    section.className = "card demo";
    section.dataset.demo = d.id;
    const h2 = document.createElement("h2");
    h2.textContent = d.title;
    const canvas = document.createElement("canvas");
    canvas.width = 880;
    canvas.height = 460;
    canvas.className = "demo-view";
    const lead = document.createElement("p");
    lead.className = "lead";
    lead.textContent = d.line;
    const jumps = document.createElement("div");
    jumps.className = "demojump";
    const enter = document.createElement("button");
    enter.type = "button";
    enter.dataset.enter = "1";
    enter.textContent = "Enter the well";
    section.append(h2, canvas, lead, jumps, enter);
    after.after(section);
    after = section;
  }
  const cards = [...document.querySelectorAll(".card")];
  const demos = cards.filter((el) => el.classList.contains("demo"));
  demos.forEach((section) => {
    const host = section.querySelector(".demojump");
    demos.forEach((other, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = DEMOS[i].short;
      if (other === section) b.setAttribute("aria-pressed", "true");
      onPress(b, () => goTo(cards.indexOf(other)));
      host.append(b);
    });
  });
}

export function paintDemos(now, stamp) {
  const deck = document.getElementById("deck");
  if (!deck || deck.classList.contains("hidden")) return;
  const on = deck.querySelector(".card.demo.on");
  if (!on) return;
  const canvas = on.querySelector("canvas");
  const fn = PAINT[on.dataset.demo];
  if (!canvas || !fn) return;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  fn(ctx, canvas.width, canvas.height, Math.max(0, now - stamp));
}
