// A range is five levels. Most stones take letters from the range's words.
// One stone in five is any letter. A spelled theme word pays apart from the clear.

import { stepLetter } from "./pieces.js";
import { turnBoard } from "./bonuses.js";
import { EXTRA_TOPICS } from './topics.js';
import { JOBS, INSCRIPTION } from './language-jobs.js';

export const SPAN = 5;

export const THEMES = [
  {
    id: "cats",
    name: "Cats",
    mascot: "cat",
    words: ["CAT", "CATS", "KITTEN", "FELINE", "FELIS", "PURR", "MEOW", "CLAW", "PAW", "LION", "TIGER", "LYNX", "TABBY"],
  },
  {
    id: "well",
    name: "The well",
    mascot: "lantern",
    words: ["WELL", "STONE", "BONE", "TOMB", "STAIR", "FLOOR", "WALL", "SPELL", "LETTER", "RIME"],
  },
  {
    id: "mesopotamia",
    name: "Mesopotamia",
    mascot: "tablet",
    words: ["SUMER", "AKKAD", "BABYLON", "URUK", "TIGRIS", "EUPHRATES", "ENLIL", "INANNA"],
  },
  {
    id: "sea",
    name: "The sea",
    mascot: "fish",
    words: ["SEA", "SHIP", "WAVE", "TIDE", "SALT", "FISH", "SAIL", "GULF", "PORT", "OCEAN"],
  },
  {
    id: "night",
    name: "Night",
    mascot: "owl",
    words: ["NIGHT", "MOON", "STAR", "DARK", "DREAM", "SLEEP", "OWL", "DUSK", "SHADE"],
  },
];

THEMES.push(...EXTRA_TOPICS);

function missionFor(round, theme) {
  const kind = (round - 1) % 6;
  return { id: ['theme','long','shape','parcel','rare','variety'][kind], need: JOBS.need(kind), have: 0, done: false, seen: [], name: theme.name };
}

export function missionLine(g) {
  const m = g.mission;
  if (!m) return "";
  if (m.done) return "The task is done. " + INSCRIPTION.text + '.';
  if (m.id === "theme") return "Spell 2 words about " + m.name.toLowerCase() + ". " + Math.min(m.need,m.have) + '/' + m.need;
  if (m.id === "long") return "Spell a word of five letters.";
  if (m.id === 'parcel') return 'Gather 3 parcels. ' + m.have + '/3';
  if (m.id === 'rare') return 'Spell with J, Q, X or Z twice. ' + m.have + '/2';
  if (m.id === 'variety') return 'Spell 3 different words. ' + m.have + '/3';
  return "Clear a full line.";
}

export function bindRound(g, turn) {
  const round = 1 + Math.floor(((g.level || 1) - 1) / SPAN);
  if (g.round === round && g.theme) {
    g.missionLine = missionLine(g);
    return false;
  }
  const spec = THEMES[JOBS.topic(round, THEMES.length)];
  const words = spec.words.filter((w) => g.dict && g.dict.has(w));
  g.round = round;
  g.theme = { id: spec.id, name: spec.name, words, mascot: spec.mascot || "", family: spec.family || spec.id };
  g.themeBag = words.join("");
  g.mission = missionFor(round, g.theme);
  g.missionLine = missionLine(g);
  if (turn && g.board) g.board = turnBoard(g.board, round);
  return true;
}

export function letterFrom(seed, level, themeBag) {
  const stepped = stepLetter(seed, level);
  if (!themeBag || (stepped.seed % 5) === 0) {
    return { letter: stepped.letter, seed: stepped.seed, trickle: true };
  }
  const s = (Math.imul(stepped.seed, 1664525) + 1013904223) >>> 0;
  return { letter: themeBag[s % themeBag.length], seed: s, trickle: false };
}

export function noteTheme(g, result) {
  g.themeBonus = 0;
  g.themeHits = [];
  g.summon = "";
  g.missionPay = 0;
  if (!g.theme) return;
  const hits = [];
  for (const w of result.words || []) {
    if (g.theme.words.includes(w.word)) hits.push(w.word);
  }
  if (hits.length) {
    g.themeHits = hits;
    const pay = g.pay || 1;
    g.themeBonus = Math.round(hits.reduce((n, w) => n + 100 * w.length, 0) * pay);
    g.score += g.themeBonus;
    g.summon = g.theme.mascot || "";
  }
  const m = g.mission;
  if (m && !m.done) {
    if (m.id === "theme") m.have += hits.length;
    else if (m.id === "long" && (result.words || []).some((w) => w.word.length >= 5)) m.have += 1;
    else if (m.id === "shape" && result.fullLines) m.have += 1;
    else if (m.id === 'parcel') m.have += Object.values(result.parcels || {}).reduce((a,b)=>a+b,0);
    else if (m.id === 'rare') m.have += (result.words || []).filter(w=>/[JQXZ]/.test(w.word)).length;
    else if (m.id === 'variety') { m.seen = [...new Set([...(m.seen || []),...(result.words || []).map(w=>w.word)])];m.have=m.seen.length; }
    m.have = Math.min(m.have,m.need);
    if (m.have >= m.need) {
      m.done = true;
      g.missionPay = JOBS.reward(g.pay || 1);
      g.score += g.missionPay;
      const resource = ['ichor','shards','relics'][((g.round || 1)-1)%3];
      if(g.tomb?.bank)g.tomb.bank[resource]++;
      (g.awards ||= []).push('Task +' + g.missionPay + ' / +1 ' + resource);
    }
  }
  g.missionLine = missionLine(g);
  bindRound(g, false);
}

export function selfCheckRounds() {
  const problems = [];
  const dict = { has: (w) => w === "CAT" || w === "FELIS" || w === "WELL" };
  const g = { level: 1, dict, board: { cells: new Map([["0,5", "keepsake"], ["7,7", "keystone"]]), keystoneSpent: false } };
  bindRound(g, false);
  if (g.theme.id !== "cats") problems.push("round 1 is not cats");
  if (!g.theme.words.includes("CAT") || !g.theme.words.includes("FELIS")) problems.push("the cat list dropped a known word");
  if (g.theme.words.includes("KITTEN")) problems.push("a missing headword stayed in the bag");
  if (g.board.cells.get("0,5") !== "keepsake") problems.push("the opening squares moved");
  let trickle = 0;
  let seed = 1;
  for (let i = 0; i < 40; i++) {
    const step = letterFrom(seed, 1, "CAT");
    seed = step.seed;
    if (step.trickle) trickle++;
    else if (!"CAT".includes(step.letter)) problems.push("a theme stone left the theme");
  }
  if (trickle < 4 || trickle > 16) problems.push("the trickle is not about one stone in five: " + trickle);
  g.level = 6;
  bindRound(g, true);
  if (g.round !== 2 || g.theme.id !== "well") problems.push("level 6 did not enter the well");
  if (g.board.cells.get("7,7") !== "keystone") problems.push("the center square left the center");
  if (g.board.cells.get("0,5") === "keepsake") problems.push("the round did not turn the squares");
  const pay = { level: 1, dict, score: 0, theme: g.theme, mission: { id: "theme", need: 2, have: 0, done: false, name: "Cats" } };
  pay.theme = { id: "cats", name: "Cats", words: ["CAT"], mascot: "cat" };
  noteTheme(pay, { words: [{ word: "CAT" }], fullLines: 0 });
  if (pay.themeBonus !== 300 || pay.summon !== "cat") problems.push("a cat word did not pay apart");
  noteTheme(pay, { words: [{ word: "DOG" }], fullLines: 0 });
  if (pay.themeBonus !== 0 || pay.summon) problems.push("a word outside the theme paid the theme");
  return problems;
}
