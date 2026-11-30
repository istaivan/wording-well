"""Original voices for Wording Well 1.36. Synthesized here, not recorded or sampled.

    python tools/gen_voices.py

Writes 22,050 Hz mono 16-bit WAVs into live/assets/audio/. Deterministic: the noise
uses a fixed seed, so a re-run writes the same bytes. The page plays the DOA house copy
when it decodes, this WAV when it does not, and a live tone when neither opens.

treasure  a parcel is gathered: two bright plucks rising a fourth
task      a task is done: a three-note figure on a soft square
dive      the walls step down: a falling sweep with a low thud
fall      a hero falls on the stair: a cloth-and-bone tumble
salvage   a remnant pays its bone: dry clicks, a hollow knock
veteran   a defender takes rank: a short horn interval
carve     a carved word is spelled whole: a chisel tap and a rising fifth (1.43)
"""
import math
import random
import struct
import wave
from pathlib import Path

RATE = 22050
OUT = Path(__file__).resolve().parent.parent / "live" / "assets" / "audio"


def env(t, attack, decay):
    if t < attack:
        return t / attack
    return math.exp(-(t - attack) / decay)


def pluck(freq, dur, start, out, gain=0.5, decay=0.12):
    for i in range(int(dur * RATE)):
        t = i / RATE
        s = math.sin(2 * math.pi * freq * t) + 0.35 * math.sin(4 * math.pi * freq * t)
        j = int((start + t) * RATE)
        if j < len(out):
            out[j] += gain * env(t, 0.004, decay) * s


def square(freq, dur, start, out, gain=0.25, decay=0.18):
    for i in range(int(dur * RATE)):
        t = i / RATE
        phase = (freq * t) % 1.0
        s = 1.0 if phase < 0.5 else -1.0
        s = 0.6 * s + 0.4 * math.sin(2 * math.pi * freq * t)
        j = int((start + t) * RATE)
        if j < len(out):
            out[j] += gain * env(t, 0.006, decay) * s


def sweep(f0, f1, dur, start, out, gain=0.4):
    phase = 0.0
    for i in range(int(dur * RATE)):
        t = i / RATE
        f = f0 * (f1 / f0) ** (t / dur)
        phase += 2 * math.pi * f / RATE
        j = int((start + t) * RATE)
        if j < len(out):
            out[j] += gain * env(t, 0.01, dur * 0.6) * math.sin(phase)


def knock(freq, start, out, gain=0.6, decay=0.05, rng=None):
    for i in range(int(0.18 * RATE)):
        t = i / RATE
        s = math.sin(2 * math.pi * freq * t * (1 - 0.3 * t))
        if rng is not None:
            s = 0.7 * s + 0.3 * (rng.random() * 2 - 1) * math.exp(-t / 0.01)
        j = int((start + t) * RATE)
        if j < len(out):
            out[j] += gain * env(t, 0.002, decay) * s


def click(start, out, rng, gain=0.5):
    last = 0.0
    for i in range(int(0.012 * RATE)):
        t = i / RATE
        n = rng.random() * 2 - 1
        last = 0.55 * last + 0.45 * n
        j = int((start + t) * RATE)
        if j < len(out):
            out[j] += gain * math.exp(-t / 0.003) * (n - last)


def write(name, samples):
    peak = max(1e-9, max(abs(s) for s in samples))
    scale = 0.85 / peak
    OUT.mkdir(parents=True, exist_ok=True)
    with wave.open(str(OUT / (name + ".wav")), "w") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, s * scale)) * 32767)) for s in samples))


def main():
    rng = random.Random(1036)
    buf = lambda seconds: [0.0] * int(seconds * RATE)

    treasure = buf(0.42)
    pluck(784, 0.3, 0.0, treasure, 0.5)
    pluck(1046.5, 0.32, 0.09, treasure, 0.45)
    write("treasure", treasure)

    task = buf(0.62)
    for k, f in enumerate((523.25, 659.25, 880.0)):
        square(f, 0.26, k * 0.11, task, 0.22, 0.14 + k * 0.05)
    write("task", task)

    dive = buf(0.7)
    sweep(660, 110, 0.55, 0.0, dive, 0.35)
    knock(70, 0.48, dive, 0.7, 0.09)
    write("dive", dive)

    fall = buf(0.6)
    for k in range(5):
        knock(140 - k * 14, 0.05 + k * 0.08 + rng.random() * 0.02, fall, 0.45 - k * 0.05, 0.04, rng)
    for k in range(9):
        click(0.08 + rng.random() * 0.42, fall, rng, 0.25)
    write("fall", fall)

    salvage = buf(0.45)
    for k in range(4):
        click(0.02 + k * 0.06 + rng.random() * 0.01, salvage, rng, 0.55)
    knock(220, 0.27, salvage, 0.5, 0.06)
    write("salvage", salvage)

    veteran = buf(0.6)
    for f, s, g in ((392.0, 0.0, 0.3), (587.33, 0.14, 0.32)):
        for i in range(int(0.42 * RATE)):
            t = i / RATE
            v = sum(math.sin(2 * math.pi * f * h * t) / h for h in (1, 2, 3, 4))
            j = int((s + t) * RATE)
            if j < len(veteran):
                veteran[j] += g * env(t, 0.03, 0.22) * v
    write("veteran", veteran)
    carve = buf(0.55)
    click(0.0, carve, rng, 0.6)
    knock(320, 0.01, carve, 0.35, 0.03)
    pluck(659.25, 0.3, 0.06, carve, 0.45, 0.14)
    pluck(987.77, 0.36, 0.15, carve, 0.42, 0.18)
    write("carve", carve)
    print("VOICES-OK", ", ".join(("treasure", "task", "dive", "fall", "salvage", "veteran", "carve")))


if __name__ == "__main__":
    main()
