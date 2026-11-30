import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { runSelfCheck } from "../live/selfcheck.js";
import { letterValue, wwScore, wwHighBonus, wwPeel, wwScale } from "../live/score.js";
import { FLOOR, floorCellPacked } from "../live/geom.js";
import { drawLetter } from "../live/pieces.js";
import { checkDetails } from './detail_check.mjs';
import { checkEconomy } from './economy_check.mjs';
import { checkLanguages } from './language_check.mjs';
import { selfCheckEnrichment } from '../live/enrichment.js';
import { selfCheck as selfCheckCrafting } from '../live/crafting.js';
import { selfCheck as selfCheckTraining } from '../live/training.js';
import { selfCheck as selfCheckOpenings } from '../live/openings.js';
import {selfCheck as selfCheckEffects} from '../live/stair-effects.js';
import {selfCheck as selfCheckFairFill} from '../live/fair-fill.js';
import {selfCheck as selfCheckChance} from '../live/multichance.js';
import {selfCheck as selfCheckFairEffects} from './fair_fill_check.mjs';
import {selfCheck as selfCheckTLD} from './tld_check.mjs';
import {selfCheck as selfCheckWagers} from '../live/word-wagers.js';
import {selfCheck as selfCheckWagerEffects} from './wager_check.mjs';
import { selfCheck as selfCheckCodec } from './codec_check.mjs';
import { selfCheck as selfCheckGLD } from './gld_check.mjs';
import { selfCheck as selfCheckPlanner } from './planner_check.mjs';
import { selfCheck as selfCheckCraftEconomy } from './crafting_economy_check.mjs';
import { selfCheck as selfCheckTrapCombat } from './trap_check.mjs';
import { selfCheck as selfCheckTraps } from '../live/traps.js';
import { selfCheck as selfCheckInsignia } from '../live/insignia.js';
import { selfCheck as selfCheckChart } from '../live/chart.js';
import { selfCheck as selfCheckRises } from '../live/rises.js';
import { selfCheck as selfCheckTouch } from '../live/touch.js';
import { loadDict as balanceDict, sampleRun, summarize } from './balance_sampler.mjs';
import { playableWord as everydayWord } from '../live/word-policy.js';
import { wardenSoak, censerMend, bellPull, threatMark, humLow, humHigh, canHeal, manaSpend, boltDmg } from "../live/stair.js";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const errors = runSelfCheck();
const checks = { detail: await checkDetails(), economy: checkEconomy() };
checks.crafting = { failed: selfCheckCrafting() };
checks.training = { failed: selfCheckTraining() };
checks.openings={failed:selfCheckOpenings()};errors.push(...checks.openings.failed);
checks.stairEffects={failed:selfCheckEffects()};errors.push(...checks.stairEffects.failed);
checks.fairFill={failed:selfCheckFairFill()};errors.push(...checks.fairFill.failed);
checks.multichance={failed:selfCheckChance()};errors.push(...checks.multichance.failed);
checks.fairFillEffects={failed:selfCheckFairEffects()};errors.push(...checks.fairFillEffects.failed);
checks.tld={failed:selfCheckTLD()};errors.push(...checks.tld.failed);
checks.wagers={failed:selfCheckWagers()};errors.push(...checks.wagers.failed);
checks.wagerEffects={failed:selfCheckWagerEffects()};errors.push(...checks.wagerEffects.failed);
checks.codec={failed:selfCheckCodec()};errors.push(...checks.codec.failed);
checks.gld={failed:selfCheckGLD()};errors.push(...checks.gld.failed);
errors.push(...checks.training.failed);
errors.push(...checks.crafting.failed);
checks.planner = { failed: selfCheckPlanner() };
errors.push(...checks.planner.failed);
checks.traps={failed:[...selfCheckTraps(),...selfCheckTrapCombat()]};errors.push(...checks.traps.failed);
checks.insignia={failed:selfCheckInsignia()};errors.push(...checks.insignia.failed);
checks.chart={failed:selfCheckChart()};errors.push(...checks.chart.failed);
checks.stacked={failed:selfCheckRises()};errors.push(...checks.stacked.failed);
checks.touch={failed:selfCheckTouch()};errors.push(...checks.touch.failed);
checks.craftingEconomy = selfCheckCraftEconomy();
errors.push(...checks.craftingEconomy.failed);
errors.push(...checks.economy.failed);
checks.languages = await checkLanguages();
errors.push(...checks.languages.failed);
checks.enrichment = { failed: selfCheckEnrichment() };
{
  // A short long-session sample: every short clear is everyday, and long words keep their share.
  const bd = balanceDict();
  const runs = [0, 1, 2].map(i => sampleRun(bd, 1009 + i * 7919, { drops: 160 }));
  const sum = summarize(runs), failed = [];
  for (const r of runs) for (const w of [...r.words3, ...r.wordsLong]) if (w.length <= 4 && !everydayWord(w)) failed.push('not everyday: ' + w);
  // Foundations intentionally lower the mean: retain longer opportunity and
  // refuse a sample in which twos dominate more than half of all clears.
  if (sum.fourPlusShare < 0.2) failed.push('four-plus share ' + sum.fourPlusShare);
  if ((sum.twoShare||0) > 0.5) failed.push('foundations dominate clears ' + sum.twoShare);
  if (!((sum.share[5] || 0) + (sum.share[6] || 0) + (sum.share[7] || 0) >= 0.1)) failed.push('five-plus share under a tenth');
  checks.balance = { failed, meanLength: sum.meanLength,twoShare:sum.twoShare, fourPlusShare: sum.fourPlusShare, drops: sum.drops };
  errors.push(...failed.map(f => 'balance: ' + f));
}
errors.push(...checks.enrichment.failed);
errors.push(...checks.detail.failed);
console.log('checks', JSON.stringify(checks));

const metaPath = path.join(root, "live", "assets", "lexicon", "meta.json");
const wordsPath = path.join(root, "live", "assets", "lexicon", "words.js");
if (!fs.existsSync(metaPath)) errors.push("meta.json missing");
else {
  const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
  if (meta.total < 315000) errors.push("lexicon " + meta.total + " is under 315000");
  const need = ["quartz", "cat", "word", "well", "bone", "dictionary", "yeet", "blunt"];
  const have = new Set(fs.readFileSync(wordsPath, "utf8").split(/\r?\n/).map((w) => w.trim()).filter(Boolean));
  for (const w of need) if (!have.has(w)) errors.push("missing word " + w);
  console.log("lexicon", meta.total, "playable", meta.playable_3_to_8, "slang", meta.slang_headwords_in_lexicon);
}

async function wasm(file) {
  const buf = fs.readFileSync(file);
  const { instance } = await WebAssembly.instantiate(buf, {});
  return instance.exports;
}

const clang = path.join(root, "live", "polyitch", "pkg-clang", "ww_kernel.wasm");
const wat = path.join(root, "live", "polyitch", "pkg-wat", "floor_cell.wasm");
const zig = path.join(root, "live", "polyitch", "pkg-zig", "letterbag.wasm");
if (fs.existsSync(clang)) {
  const x = await wasm(clang);
  if (x.ww_kernel_version() !== 50) errors.push("kernel version");
  for (let c = 32; c < 127; c++) {
    if (x.ww_letter_value(c) !== letterValue(String.fromCharCode(c))) errors.push("letter " + c);
  }
  if (x.ww_score(5, 3, 2, 2, 1) !== wwScore(5, 3, 2, 2, 1)) errors.push("score parity");
  if (x.ww_peel(4, 3) !== wwPeel(4, 3)) errors.push("peel parity");
  if (x.ww_high_bonus(3, 2) !== wwHighBonus(3, 2)) errors.push("high parity");
  if (typeof x.ww_scale !== "function" || x.ww_scale(18, 2) !== wwScale(18, 2) || x.ww_scale(18, 1) !== 18) errors.push("scale parity");
  console.log("C ok");
} else errors.push("C wasm missing");

if (fs.existsSync(wat)) {
  const x = await wasm(wat);
  for (let w = -1; w <= 4; w++) for (let c = -1; c <= FLOOR; c++) for (let i = -1; i <= FLOOR; i++) {
    if (x.floor_cell(w, c, i) !== floorCellPacked(w, c, i)) errors.push(`floor ${w},${c},${i}`);
  }
  console.log("WAT ok");
} else errors.push("WAT wasm missing");

if (fs.existsSync(zig)) {
  const x = await wasm(zig);
  for (const seed of [1, 99, 0x574f5244]) for (const level of [1, 5]) for (const n of [0, 3, 12]) {
    const js = drawLetter(seed, level, n).letter.charCodeAt(0);
    if (x.ww_draw_letter(seed, level, n) !== js) errors.push(`bag ${seed} ${level} ${n}`);
  }
  console.log("Zig ok");
} else errors.push("Zig wasm missing");

const stairWasm = path.join(root, "live", "polyitch", "pkg-clang", "stair.wasm");
const bellWasm = path.join(root, "live", "polyitch", "pkg-wat", "bell.wasm");
const threatWasm = path.join(root, "live", "polyitch", "pkg-zig", "threat.wasm");
if (fs.existsSync(stairWasm)) {
  const x = await wasm(stairWasm);
  for (const n of [0, 1, 2, 4, 9]) if (x.ww_warden_soak(n) !== wardenSoak(n)) errors.push("soak " + n);
  for (const [hp, max] of [[0, 6], [5, 8], [8, 8]]) if (x.ww_censer_mend(hp, max) !== censerMend(hp, max)) errors.push("mend " + hp);
  for (const [hp, max, dose] of [[0, 6, 4], [5, 8, 4], [8, 8, 4], [2, 10, 0]]) {
    if (x.ww_can_heal(hp, max, dose) !== canHeal(hp, max, dose)) errors.push("heal " + hp);
  }
  for (const n of [0, 1, 4]) if (x.ww_mana_spend(n) !== manaSpend(n)) errors.push("mana " + n);
  for (const [mana, ire] of [[0, 0], [0, 1], [4, 0], [4, 1]]) {
    if (x.ww_bolt_dmg(mana, ire) !== boltDmg(mana, ire)) errors.push("bolt " + mana);
  }
  console.log("stair ok");
} else errors.push("stair wasm missing");
if (fs.existsSync(bellWasm)) {
  const x = await wasm(bellWasm);
  for (const n of [0, 200, 350, 800]) if (x.bell_pull(n) !== bellPull(n)) errors.push("bell " + n);
  console.log("bell ok");
} else errors.push("bell wasm missing");
if (fs.existsSync(threatWasm)) {
  const x = await wasm(threatWasm);
  for (const [d, s, c] of [[0, 0, 0], [2, 3, 4], [0, 1, 1]]) if (x.ww_threat(d, s, c) !== threatMark(d, s, c)) errors.push("threat " + d);
  console.log("threat ok");
} else errors.push("threat wasm missing");

const humWasm = path.join(root, "live", "polyitch", "pkg-wat", "hum.wasm");
if (fs.existsSync(humWasm)) {
  const x = await wasm(humWasm);
  for (const [n, s] of [[0, 7], [6, 7], [3, 7], [0, 1], [9, 4]]) {
    if (x.hum_low(n, s) !== humLow(n, s)) errors.push("hum low " + n);
    if (x.hum_high(n, s) !== humHigh(n, s)) errors.push("hum high " + n);
  }
  console.log("hum ok");
} else errors.push("hum wasm missing");

const sheet = path.join(root, "live", "assets", "stair", "stair-cast.png");
if (fs.existsSync(sheet)) {
  const buf = fs.readFileSync(sheet);
  const wide = buf.readUInt32BE(16);
  const high = buf.readUInt32BE(20);
  if (buf[0] !== 0x89 || wide !== 72 || high !== 240) errors.push("stair sheet " + wide + "x" + high);
  else console.log("stair sheet ok");
} else errors.push("stair sheet missing");
for (const name of ["spike.wav", "warden.wav", "censer.wav", "bell.wav"]) {
  const wav = path.join(root, "live", "assets", "audio", name);
  if (!fs.existsSync(wav)) errors.push(name + " missing");
  else {
    const buf = fs.readFileSync(wav);
    if (buf.slice(0, 4).toString() !== "RIFF" || buf.length < 64) errors.push(name + " short");
  }
}

const page = fs.readFileSync(path.join(root, "live", "index.html"), "utf8");
const glass = fs.readFileSync(path.join(root, "live", "style.css"), "utf8");
if (!page.includes('id="leave"')) errors.push("the end has no way back to the title");
if (!page.includes('id="initials"')) errors.push("the end has no letters to carve");
if (!page.includes('id="hall-card"')) errors.push("the twenty has no card");
if (!page.includes('id="hall-window"')) errors.push("the twenty has no window of its own");
if (!page.includes('id="again"')) errors.push("again is gone");
if (!page.includes('id="pause-leave"')) errors.push("pause has no way back to the title");
if (!page.includes('id="pause-again"')) errors.push("pause has no again");
const madeAt = page.lastIndexOf("How this was made");
const twentyAt = page.indexOf('id="hall-card"');
if (madeAt < 0 || twentyAt < 0 || madeAt < twentyAt) errors.push("the making card is no longer last");
if (!glass.includes("hall-window") || !glass.includes("overflow-y: auto")) errors.push("the twenty cannot scroll");

if (errors.length) {
  console.log("SMOKE-FAIL");
  for (const e of errors) console.log(e);
  process.exit(1);
}
console.log("SMOKE-OK");
