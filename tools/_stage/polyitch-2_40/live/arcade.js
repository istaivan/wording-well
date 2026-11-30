// Original stereo voices. Short square and noise tones, panned apart.
// A wav plays when it opens. The tone underneath plays when it does not.
// Nothing here is a recording of another game.

import { STAIR } from "./stair.js";

let ctx = null;
let on = true;

function ac() {
  if (!ctx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

export function primeVoices() {
  ac();
  preloadHouseVoices();
}

export function setVoices(muted) {
  on = !muted;
  if (!on) stopBed();
}

function tone(freq, dur, when, pan, type, gain) {
  const a = ac();
  if (!a || !on) return;
  const t = a.currentTime + when;
  const osc = a.createOscillator();
  const g = a.createGain();
  const p = a.createStereoPanner();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  p.pan.setValueAtTime(pan, t);
  osc.connect(g);
  g.connect(p);
  p.connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, when, pan, gain) {
  const a = ac();
  if (!a || !on) return;
  const n = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, n, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource();
  src.buffer = buf;
  const filter = a.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 900;
  const g = a.createGain();
  const p = a.createStereoPanner();
  const t = a.currentTime + when;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  p.pan.setValueAtTime(pan, t);
  src.connect(filter);
  filter.connect(g);
  g.connect(p);
  p.connect(a.destination);
  src.start(t);
}

let bed = null;

function stopBed() {
  if (!bed) return;
  try { bed.low.stop(); bed.high.stop(); } catch (e) { /* already stopped */ }
  bed = null;
}

export function stairBed(near, span) {
  const a = ac();
  if (!a || !on || !(near >= 0)) {
    stopBed();
    return;
  }
  const floors = Math.max(1, span | 0);
  const close = 1 - Math.min(floors - 1, near) / floors;
  const t = a.currentTime;
  if (!bed) {
    const low = a.createOscillator();
    const high = a.createOscillator();
    const g = a.createGain();
    const p = a.createStereoPanner();
    low.type = "sine";
    high.type = "triangle";
    g.gain.setValueAtTime(0.0001, t);
    p.pan.setValueAtTime(-0.15, t);
    low.connect(g);
    high.connect(g);
    g.connect(p);
    p.connect(a.destination);
    low.start(t);
    high.start(t);
    bed = { low, high, g };
  }
  bed.low.frequency.setTargetAtTime(STAIR.humLow(near, span) / 100, t, 0.4);
  bed.high.frequency.setTargetAtTime(STAIR.humHigh(near, span) / 100, t, 0.4);
  bed.g.gain.setTargetAtTime(0.012 + close * 0.02, t, 0.5);
}

const files = {
  spike: "./assets/audio/spike.wav",
  warden: "./assets/audio/warden.wav",
  censer: "./assets/audio/censer.wav",
  bell: "./assets/audio/bell.wav",
  treasure: "./assets/audio/treasure.wav",
  task: "./assets/audio/task.wav",
  dive: "./assets/audio/dive.wav",
  fall: "./assets/audio/fall.wav",
  salvage: "./assets/audio/salvage.wav",
  veteran: "./assets/audio/veteran.wav",
  carve: "./assets/audio/carve.wav",
  ember:'./assets/audio/ember.wav',
  reserve:'./assets/audio/reserve.wav',
  ward:'./assets/audio/ward.wav',ash:'./assets/audio/ash.wav',study:'./assets/audio/study.wav',
  thorn:'./assets/audio/thorn.wav',keen:'./assets/audio/keen.wav',
  cage:'./assets/audio/cage.wav',stone:'./assets/audio/stone.wav',blades:'./assets/audio/blades.wav',
};
const clips = {};
const clipMiss = {};
export const voiceReceipt = {};
const houseClips = {};
let loadingHouse;
export function preloadHouseVoices() {
  if (!loadingHouse) loadingHouse = Promise.all(Object.keys(files).map(async name => {
      // The warden's sharp transient loses too much detail to IMA ADPCM.
      if (name === 'warden') { voiceReceipt[name] = 'WAV'; return; }
      try {
        const formats=name==='study'?['gld','doa']:name==='ember'?['gld']:['doa'];
        let loaded=false;
        for(const format of formats)try{
        await import('./polyasset/'+format+'.js');
        const res = await fetch(new URL('./polyasset/sound/' + name + '.'+format, import.meta.url));
        if (!res.ok) throw new Error('missing');
        const data = (format==='gld'?globalThis.decodeGLD:globalThis.decodeDOA)(await res.arrayBuffer());
        if (data.rate < 8000 || data.rate > 96000 || data.channels < 1 || data.channels > 2 || !data.pcm.length) throw new Error('bad voice');
        houseClips[name] = data; voiceReceipt[name] = format.toUpperCase();loaded=true;break;
        }catch(_){ /* next codec, then WAV/tone */ }
        if(!loaded)throw Error('no house voice');
      } catch (_) { voiceReceipt[name] = 'WAV/tone'; }
    }));
  return loadingHouse;
}

function playFile(name, fallback) {
  if (!on) return;
  const house = houseClips[name];
  if (house) {
    const a = ac();
    if (a) {
      if (!house.buffer) {
        house.buffer = a.createBuffer(house.channels, house.pcm.length / house.channels, house.rate);
        for (let c = 0; c < house.channels; c++) {
          const channel = house.buffer.getChannelData(c);
          for (let i = 0; i < channel.length; i++) channel[i] = house.pcm[i * house.channels + c] / 32768;
        }
      }
      const src = a.createBufferSource(), gain = a.createGain();
      src.buffer = house.buffer; gain.gain.value = 0.55;
      src.connect(gain); gain.connect(a.destination);
      src.onended = () => { src.disconnect(); gain.disconnect(); }; src.start(); return;
    }
  }
  if (clipMiss[name]) { fallback(); return; }
  let a = clips[name];
  if (!a) {
    try { a = new Audio(files[name]); } catch (e) { clipMiss[name] = true; fallback(); return; }
    a.preload = "auto";
    a.volume = 0.55;
    a.addEventListener("error", () => { clipMiss[name] = true; });
    clips[name] = a;
  }
  try { a.currentTime = 0; } catch (e) { /* not open yet */ }
  const played = a.play();
  if (played && played.catch) {
    played.catch(() => {
      if (a.error) clipMiss[name] = true;
      fallback();
    });
  }
}

export const voices = {
  lock() { tone(95, 0.045, 0, 0, 'triangle', 0.025); },
  entry() { tone(330, 0.15, 0, -0.25, 'sine', 0.04); tone(495, 0.24, 0.12, 0.25, 'triangle', 0.035); },
  word() {
    tone(520, 0.08, 0, -0.55, "square", 0.06);
    tone(660, 0.1, 0.06, 0.55, "square", 0.06);
    tone(880, 0.14, 0.12, 0, "square", 0.05);
  },
  shape() {
    noise(0.12, 0, -0.3, 0.08);
    tone(180, 0.1, 0, 0.3, "square", 0.05);
  },
  rowr() {
    const a = ac();
    if (!a || !on) return;
    const t = a.currentTime;
    const osc = a.createOscillator();
    const g = a.createGain();
    const p = a.createStereoPanner();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(70, t + 0.42);
    g.gain.setValueAtTime(0.07, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
    p.pan.setValueAtTime(-0.25, t);
    osc.connect(g);
    g.connect(p);
    p.connect(a.destination);
    osc.start(t);
    osc.stop(t + 0.5);
    noise(0.18, 0.05, 0.35, 0.05);
  },
  spike() {
    playFile("spike", () => {
      noise(0.06, 0, 0.2, 0.05);
      tone(90, 0.05, 0, -0.2, "square", 0.04);
    });
  },
  warden() {
    playFile("warden", () => {
      tone(140, 0.08, 0, -0.4, "square", 0.05);
      tone(110, 0.12, 0.06, 0.35, "sawtooth", 0.04);
    });
  },
  censer() {
    playFile("censer", () => {
      noise(0.16, 0, 0, 0.03);
      tone(660, 0.12, 0.02, 0.15, "sine", 0.03);
    });
  },
  bell() {
    playFile("bell", () => {
      tone(392, 0.28, 0, -0.35, "sine", 0.06);
      tone(588, 0.36, 0.04, 0.35, "sine", 0.04);
      tone(784, 0.22, 0.08, 0, "triangle", 0.03);
    });
  },
  bolt() {
    tone(880, 0.05, 0, 0.4, "square", 0.04);
    tone(220, 0.08, 0.04, -0.2, "sawtooth", 0.04);
  },
  can() {
    tone(520, 0.06, 0, 0, "sine", 0.04);
    tone(640, 0.08, 0.05, 0.2, "sine", 0.03);
  },
  phial() {
    tone(740, 0.07, 0, -0.15, "triangle", 0.035);
    tone(980, 0.09, 0.05, 0.25, "sine", 0.03);
  },
  // 1.36 voices: baked by tools/gen_voices.py; the tones are their live twins.
  treasure() {
    playFile("treasure", () => { tone(784, 0.18, 0, -0.2, "triangle", 0.05); tone(1046, 0.2, 0.09, 0.2, "triangle", 0.045); });
  },
  task() {
    playFile("task", () => { tone(523, 0.14, 0, -0.3, "square", 0.04); tone(659, 0.16, 0.11, 0, "square", 0.04); tone(880, 0.22, 0.22, 0.3, "square", 0.035); });
  },
  dive() {
    playFile("dive", () => { tone(440, 0.3, 0, 0, "sine", 0.05); tone(110, 0.2, 0.25, 0, "triangle", 0.06); });
  },
  fall() {
    playFile("fall", () => { noise(0.2, 0, -0.2, 0.06); tone(120, 0.14, 0.04, 0.2, "triangle", 0.05); });
  },
  salvage() {
    playFile("salvage", () => { noise(0.04, 0, -0.3, 0.05); noise(0.04, 0.07, 0.3, 0.05); tone(220, 0.1, 0.16, 0, "sine", 0.04); });
  },
  carve() {
    playFile("carve", () => { noise(0.05, 0, -0.2, 0.05); tone(659, 0.12, 0.05, 0, "triangle", 0.04); tone(988, 0.2, 0.12, 0.2, "triangle", 0.04); });
  },
  veteran() {
    playFile("veteran", () => { tone(392, 0.25, 0, -0.2, "sawtooth", 0.03); tone(587, 0.3, 0.14, 0.2, "sawtooth", 0.03); });
  },
  ember(){playFile('ember',()=>{for(let i=0;i<3;i++)tone(880,0.04,i*0.035,-0.25,'triangle',0.025);});},
  reserve(){playFile('reserve',()=>{tone(523.25,0.10,0,0.25,'sine',0.035);tone(784,0.14,0.06,0.25,'sine',0.025);});},
  ward(){playFile('ward',()=>tone(930,0.12,0,-0.3,'triangle',0.035));},
  ash(){playFile('ash',()=>{tone(110,0.15,0,0,'sine',0.05);tone(220,0.16,0.06,0,'triangle',0.035);});},
  study(){playFile('study',()=>{tone(1174,0.09,0,0.3,'sine',0.025);tone(1568,0.12,0.05,0.3,'sine',0.02);});},
  cage(){playFile('cage',()=>{noise(0.06,0,0,0.05);tone(196,0.18,0.03,0,'square',0.03);tone(185,0.2,0.1,0,'square',0.025);});},
  stone(){playFile('stone',()=>{tone(70,0.35,0,0,'sine',0.07);noise(0.25,0.02,0,0.07);});},
  blades(){playFile('blades',()=>{for(let i=0;i<4;i++)tone(1760-i*120,0.03,i*0.04,(i%2)*0.4-0.2,'sawtooth',0.012);});},
  thorn(){playFile('thorn',()=>{noise(0.03,0,-0.2,0.04);tone(1320,0.05,0.02,-0.2,'square',0.02);tone(990,0.06,0.06,0.2,'square',0.018);});},
  keen(){playFile('keen',()=>{tone(740,0.28,0,-0.1,'sine',0.03);tone(1109,0.32,0.08,0.1,'sine',0.022);tone(1480,0.2,0.22,0,'triangle',0.012);});},
};
