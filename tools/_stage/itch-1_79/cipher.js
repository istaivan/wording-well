// Cipher stones. A rare stone hides its letter inside a strict Malbolge program
// (tools/malbolge_cipher.py). Each layer peeled beside it runs the program further; the
// stone shows the cell the instruction pointer stands on, re-encrypted as Malbolge does
// after every step. When the last layer goes, the program has printed: that is the letter.
// The VM answers only after all 26 programs print what the twin table says they print.
import { CIPHER_OUT, CIPHER_STEPS } from './cipher-table.js';

const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const CIPHER_LAYERS = 3;
export const CIPHER_COUNT = CIPHER_OUT.length;
export const CIPHER_STATUS = { vm: 'twin' };
let vm = null, programs = null;
const glyphs = new Map();

function runTo(p, steps) {
  const bytes = new TextEncoder().encode(programs[p]);
  new Uint8Array(vm.memory.buffer, vm.mb_src_ptr(), bytes.length).set(bytes);
  if (vm.mb_load(bytes.length) !== 0) throw Error('load');
  if (steps > 0) vm.mb_run(steps);
}

export async function loadCipher() {
  try {
    const [w, j] = await Promise.all([
      fetch(new URL('./polyitch/enrichment/malbolge.wasm', import.meta.url)),
      fetch(new URL('./polyitch/enrichment/cipher.json', import.meta.url)),
    ]);
    if (!w.ok || !j.ok) throw Error('absent');
    const { instance } = await WebAssembly.instantiate(await w.arrayBuffer(), {});
    vm = instance.exports; programs = (await j.json()).programs;
    if (programs.length !== CIPHER_COUNT) throw Error('count');
    for (let p = 0; p < CIPHER_COUNT; p++) {
      runTo(p, 200000);
      const out = new TextDecoder().decode(new Uint8Array(vm.memory.buffer, vm.mb_out_ptr(), vm.mb_out_len()));
      if (out !== CIPHER_OUT[p] || !vm.mb_halted() || vm.mb_steps() !== CIPHER_STEPS[p]) throw Error('parity ' + p);
    }
    CIPHER_STATUS.vm = 'ok';
  } catch (e) { vm = null; CIPHER_STATUS.vm = String(e.message); }
  glyphs.clear();
  return CIPHER_STATUS.vm;
}

// The letter a cipher program prints.
export function cipherLetter(p) { return CIPHER_OUT[((p % CIPHER_COUNT) + CIPHER_COUNT) % CIPHER_COUNT]; }

// Steps run after `peeled` of the layers, never reaching the print before the last layer.
export function stepsAt(p, peeled) {
  const total = CIPHER_STEPS[p];
  if (peeled >= CIPHER_LAYERS) return total;
  return Math.floor(((total - 1) * Math.max(0, peeled)) / CIPHER_LAYERS);
}

// The face of a sealed cipher stone: the instruction cell, mid-encryption, as a letter.
export function glyphAt(p, peeled) {
  const k = stepsAt(p, peeled), key = p + ':' + k;
  if (glyphs.has(key)) return glyphs.get(key);
  let g;
  if (vm) { try { runTo(p, k); g = AZ[vm.mb_cell(vm.mb_reg_c()) % 26]; } catch (_) { g = null; } }
  if (!g) g = AZ[(((Math.imul(p + 1, 0x9E3779B1) ^ Math.imul(k + 7, 0x85EBCA6B)) >>> 16) & 0xFFFF) % 26];
  glyphs.set(key, g);
  return g;
}

export function selfCheckCipher() {
  const failed = [];
  if (CIPHER_COUNT !== 26 || new Set(CIPHER_OUT).size !== 26) failed.push('cipher table is not 26 letters');
  for (let p = 0; p < CIPHER_COUNT; p++) {
    if (!(stepsAt(p, CIPHER_LAYERS - 1) < CIPHER_STEPS[p])) failed.push('cipher ' + p + ' prints before its last layer');
    if (stepsAt(p, 0) !== 0) failed.push('cipher ' + p + ' starts mid-run');
  }
  return failed;
}
