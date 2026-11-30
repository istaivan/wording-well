const LINE_RE = new RegExp(String.fromCharCode(92)+"r?"+String.fromCharCode(92)+"n");
// Trial: restrict short words to everyday headwords before writing the policy into the build.
//   node tools/_stage/policy_trial.mjs <mode: none|4|4e> <patience n3,g3,g4>
import fs from 'node:fs';
import { loadDict, sampleRun, summarize } from '../balance_sampler.mjs';
import { playableWord } from '../../live/word-policy.js';
import { THEMES } from '../../live/rounds.js';
import { JOBS } from '../../live/language-jobs.js';
import * as WELL from '../../live/well.js';

const pat = (process.argv[3] || '1,2,1').split(',').map(Number);
JOBS.patience = (length, waited, full, grows) => +(full !== 0 || length >= 5 ||
  (length === 4 ? (!grows || waited >= pat[2]) : waited >= (grows ? pat[1] : pat[0])));
const base = loadDict();
const lines = file => fs.readFileSync(file, 'utf8').split(/\r?\n/);
const lex = new Set(lines('live/assets/lexicon/words.js').map(w => w.trim().toUpperCase()));
const common = new Set(lines('tools/lexicon_src/COMMON.TXT').map(w => w.trim()).filter(w => /^[a-z]+$/.test(w)).map(w => w.toUpperCase()));
const rare = new Set(lines('tools/lexicon_src/rare_short_words.txt').filter(l => !l.startsWith('#')).join(' ').split(/\s+/).filter(Boolean));
const short3 = new Set([...lex].filter(w => w.length === 3 && playableWord(w)));
const ok = new Set();
for (const w of common) if (w.length === 4) ok.add(w);
for (const b of [...short3, ...[...common].filter(w => w.length === 3)]) {
  for (const suf of ['S', 'D', 'Y', 'R']) { const w = b + suf; if (w.length === 4 && lex.has(w)) ok.add(w); }
}
for (const t of THEMES) for (const w of t.words) ok.add(w);
for (const w of 'YEET SMOL VIBE STAN SIMP'.split(' ')) if (lex.has(w)) ok.add(w);
const mode = process.argv[2] || '4';
const scowl = lv => { const s = new Set(); const dir = 'tools/lexicon_src/scowl/';
  for (const f of fs.readdirSync(dir)) if (/-words\.\d+$/.test(f) && +f.split('.').pop() <= lv)
    for (const w of fs.readFileSync(dir + f, 'latin1').split(LINE_RE)) if (/^[a-z]{3,5}$/.test(w)) s.add(w.toUpperCase());
  for (const th of THEMES) for (const w of th.words) s.add(w);
  for (const w of 'YEET SMOL VIBE'.split(' ')) s.add(w);
  return s; };
const everyday = mode.startsWith('s') ? scowl(+mode.slice(1)) : null;
const dict = { ...base, has: w => {
  w = String(w).toUpperCase();
  if (!base.has(w)) return false;
  if (everyday && w.length <= (process.env.MAXLEN ? +process.env.MAXLEN : 5)) return everyday.has(w);
  if (mode.includes('e') && w.length === 3 && rare.has(w)) return false;
  if (mode.startsWith('4') && w.length === 4) return ok.has(w);
  return true;
} };
const runs = [];
for (let i = 0; i < 6; i++) runs.push(sampleRun(dict, 1009 + i * 7919, { drops: 400, bot: 'speller', grace: 2, hold: process.env.HOLD !== '0', ladder: process.env.LADDER !== '0', levelBy: process.env.LEVELBY || null, crowd: process.env.CROWD ? +process.env.CROWD : null, carveEvery: process.env.CARVE ? +process.env.CARVE : null }));
console.log('BALANCE', mode, pat.join(','), JSON.stringify(summarize(runs)));
if (process.env.TOP3) {
  const tally = {};
  for (const r of runs) for (const w of r.words3 || []) tally[w] = (tally[w] || 0) + 1;
  console.log(Object.entries(tally).sort((a, b) => b[1] - a[1]).slice(0, 60).map(([w, n]) => w + ':' + n).join(' '));
}
if (process.env.TOPL) {
  const tally = {};
  for (const r of runs) for (const w of r.wordsLong || []) tally[w] = (tally[w] || 0) + 1;
  for (const n of [4,5,6,7]) console.log(n, Object.entries(tally).filter(([w])=>w.length===n).sort((a,b)=>b[1]-a[1]).slice(0,50).map(([w,c])=>w+':'+c).join(' '));
}
