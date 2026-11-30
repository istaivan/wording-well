// Builds tools/native/ww_native_probe.c with MSVC (the compiler UBT drives) and checks every
// printed answer against the JS twin. Writes docs/NATIVE_KERNEL_2_40.json.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { letterValue, wwScore, wwScale, wwHighBonus, wwPeel } from '../live/score.js';
execFileSync('cmd.exe', ['/c', ['tools', 'native', 'build_probe.bat'].join(String.fromCharCode(92))], { stdio: 'inherit' });
const out = execFileSync('tools/_stage/native/ww_native_probe.exe', { encoding: 'utf8' }).trim().split(/\r?\n/);
const failed = [], twin = {
  version: () => 50,
  letter: c => letterValue(String.fromCharCode(c)),
  score: (...a) => wwScore(...a), scale: (s, f) => wwScale(s, f), high: (h, l) => wwHighBonus(h, l), peel: (y, n) => wwPeel(y, n),
};
const counts = {};
for (const line of out) {
  const [kind, ...nums] = line.split(' '), args = nums.map(Number), got = args.pop();
  const want = twin[kind](...args);
  counts[kind] = (counts[kind] || 0) + 1;
  if (got !== want) failed.push(line + ' want ' + want);
}
const exe = fs.statSync('tools/_stage/native/ww_native_probe.exe');
fs.writeFileSync('docs/NATIVE_KERNEL_2_40.json', JSON.stringify({ compiler: 'MSVC cl (VS 18) /O2 /W4 /WX, C mode', source: 'c/ww_kernel.c via tools/native/ww_native_probe.c', exeBytes: exe.size, cases: out.length, counts, failed: failed.slice(0, 20) }, null, 1) + '\n');
console.log('NATIVE-PARITY-' + (failed.length ? 'FAIL' : 'OK'), out.length, 'cases', JSON.stringify(counts));
process.exitCode = failed.length ? 1 : 0;
