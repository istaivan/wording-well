// Planner cost (2.40): the scoped line scan against the full-floor scan on the same seeds.
// Records must be identical; only the time may change.
import fs from 'node:fs';
import { loadDict, sampleRun, setFullScan } from './balance_sampler.mjs';
const dict = loadDict(), arms = {}, failed = [];
for (const [bot, extra] of [['speller', {}], ['planner', {}], ['planner', { carveAware: true, unique: true }]]) {
  const name = bot + (extra.carveAware ? '-carve' : ''), pair = {};
  for (const full of [true, false]) {
    setFullScan(full); const t0 = Date.now();
    const runs = [1009, 8928].map(seed => sampleRun(dict, seed, { drops: 100, bot, beam: 4, ...extra }));
    pair[full ? 'full' : 'scoped'] = { seconds: (Date.now() - t0) / 1000, runs };
  }
  const same = JSON.stringify(pair.full.runs) === JSON.stringify(pair.scoped.runs);
  if (!same) failed.push(name + ' records differ');
  arms[name] = { identical: same, fullSeconds: pair.full.seconds, scopedSeconds: pair.scoped.seconds, speedup: +(pair.full.seconds / pair.scoped.seconds).toFixed(2), words: pair.scoped.runs.map(r => r.words) };
}
setFullScan(false);
fs.writeFileSync('docs/PLANNER_COST_2_40.json', JSON.stringify({ method: 'two matched seeds, 100-drop cap; full-floor scan versus rows and columns of the new stones only', failed, arms }, null, 1) + '\n');
console.log('PLANNER-COST-' + (failed.length ? 'FAIL' : 'OK'), JSON.stringify(arms));
process.exitCode = failed.length ? 1 : 0;
