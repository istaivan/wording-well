#!/usr/bin/env python3
"""Two original loops. Sine and a soft noise tick. No borrowed recording."""
import math
import struct
import wave
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "live" / "assets" / "audio"
RATE = 22050


def tone(freq, secs, vol=0.2, harm=0.0):
    n = int(RATE * secs)
    out = []
    for i in range(n):
        t = i / RATE
        env = min(1.0, i / 200) * min(1.0, (n - i) / 400)
        s = math.sin(2 * math.pi * freq * t)
        if harm:
            s += harm * math.sin(2 * math.pi * freq * 2 * t)
        out.append(max(-1, min(1, s * vol * env)))
    return out


def mix(tracks):
    n = max(len(t) for t in tracks)
    out = [0.0] * n
    for t in tracks:
        for i, s in enumerate(t):
            out[i] += s
    peak = max(1e-6, max(abs(s) for s in out))
    return [max(-1, min(1, s / peak * 0.9)) for s in out]


def write(path, samples):
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "w") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(s * 32767)) for s in samples))
    print(path.name, path.stat().st_size)


def main():
    drone = []
    for bar in range(4):
        root = 110 if bar % 2 == 0 else 98
        drone += mix([
            tone(root, 2.0, 0.4),
            tone(root * 1.5, 2.0, 0.12, 0.2),
            tone(root * 2, 2.0, 0.08),
        ])
    write(OUT / "well.wav", drone)
    chime = mix([tone(523.25, 0.18, 0.5), tone(659.25, 0.22, 0.35), tone(783.99, 0.28, 0.25)])
    write(OUT / "chime.wav", chime)


if __name__ == "__main__":
    main()
