"""The red square, four menace frames. Original art, drawn here with Pillow.

    python tools/gen_devil.py

Writes live/assets/vessel/devil-menace.png, a 256x64 strip of four 64x64 frames:
menace 0, 1-2, 3, and 4 or more. The letter is not in the art; the page draws it on top.
Deterministic: every random draw comes from a fixed seed. Drawn at 4x and reduced, so
edges are smooth at the size the well shows them. main.js paints the same idea on a
canvas when this strip (and its DOI house copy) cannot be opened.
"""
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

S = 4                       # supersample
CELL = 64
OUT = Path(__file__).resolve().parent.parent / "live" / "assets" / "vessel" / "devil-menace.png"

STONE = [(143, 36, 48), (122, 28, 40), (106, 20, 32), (64, 8, 14)]
EMBER = [(224, 110, 70), (238, 120, 64), (250, 140, 60), (255, 120, 90)]
HORN = [(26, 6, 8), (36, 10, 12), (48, 12, 14), (226, 58, 58)]
EYE = [(243, 226, 164), (247, 214, 150), (255, 196, 140), (255, 180, 168)]


def frame(level, rng):
    big = CELL * S
    img = Image.new("RGBA", (big, big), STONE[level] + (255,))
    px = img.load()
    # Grain: a few octaves of blocky value noise, darker toward the edge.
    for octave, cell, amp in ((0, 16, 16), (1, 8, 10), (2, 4, 6)):
        grid = [[rng.uniform(-1, 1) for _ in range(big // (cell * S) + 2)] for _ in range(big // (cell * S) + 2)]
        for y in range(big):
            for x in range(big):
                gx, gy = x / (cell * S), y / (cell * S)
                ix, iy = int(gx), int(gy)
                fx, fy = gx - ix, gy - iy
                a = grid[iy][ix] * (1 - fx) + grid[iy][ix + 1] * fx
                b = grid[iy + 1][ix] * (1 - fx) + grid[iy + 1][ix + 1] * fx
                v = (a * (1 - fy) + b * fy) * amp
                r, g, bl, al = px[x, y]
                px[x, y] = (max(0, min(255, int(r + v))), max(0, min(255, int(g + v * 0.4))), max(0, min(255, int(bl + v * 0.4))), al)
    d = ImageDraw.Draw(img)
    # Vignette, composited so the edge darkens instead of turning black.
    shade = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shade)
    for k in range(10):
        sd.rectangle([k * S, k * S, big - 1 - k * S, big - 1 - k * S], outline=(0, 0, 0, max(0, 70 - k * 7)), width=S)
    # A calm, darker field where the letter sits.
    sd.ellipse([16 * S, 20 * S, 48 * S, 52 * S], fill=(20, 0, 4, 46 + level * 10))
    img = Image.alpha_composite(img, shade.filter(ImageFilter.GaussianBlur(3 * S)))
    d = ImageDraw.Draw(img)
    # Ember cracks along the margins only, more and brighter with menace.
    margins = [(4, 4, 14, 60), (50, 4, 60, 60), (4, 52, 60, 60)]
    for k in range(2 + level * 2):
        x0, y0, x1, y1 = margins[k % len(margins)]
        x, y = rng.uniform(x0, x1) * S, rng.uniform(y0, y1) * S
        pts = [(x, y)]
        for _ in range(3):
            x = min(x1 * S, max(x0 * S, x + rng.uniform(-5, 5) * S))
            y = min(y1 * S, max(y0 * S, y + rng.uniform(-6, 6) * S))
            pts.append((x, y))
        d.line(pts, fill=(18, 4, 6, 255), width=3 * S)
        d.line(pts, fill=EMBER[level] + (255,), width=S if level < 2 else 2 * S)
    # Horns at the top corners, growing with menace.
    horn = (5 + level * 3) * S
    for side in (-1, 1):
        cx = 32 * S + side * 20 * S
        base = 12 * S
        d.polygon([(cx - 4 * S, base), (cx + side * 4 * S, max(S, base - horn)), (cx + 4 * S, base)], fill=HORN[level] + (255,))
        d.line([(cx - S, base - S), (cx + side * 3 * S, max(2 * S, base - horn + 3 * S))], fill=(255, 220, 200, 70), width=S)
    # Eyes along the brow, above the letter: slits that brighten, then glare.
    for side in (-1, 1):
        ex = 32 * S + side * 9 * S
        ey = 13 * S
        w = (3 + (1 if level >= 2 else 0)) * S
        d.ellipse([ex - w, ey - int(1.5 * S), ex + w, ey + int(1.5 * S)], fill=EYE[level] + (255,))
        d.rectangle([ex - S // 2, ey - int(1.5 * S), ex + S // 2, ey + int(1.5 * S)], fill=(26, 6, 8, 255))
    # Fangs along the bottom from menace 1-2 up.
    if level >= 1:
        n = level + 1
        for k in range(n):
            fx = 32 * S + (k - (n - 1) / 2) * 7 * S
            d.polygon([(fx - 2.5 * S, 55 * S), (fx, (59 + level) * S), (fx + 2.5 * S, 55 * S)], fill=(244, 240, 230, 255))
    if level >= 3:
        glow = Image.new("RGBA", (big, big), (0, 0, 0, 0))
        gd = ImageDraw.Draw(glow)
        for side in (-1, 1):
            ex = 32 * S + side * 9 * S
            gd.ellipse([ex - 8 * S, 13 * S - 6 * S, ex + 8 * S, 13 * S + 6 * S], fill=(255, 90, 60, 110))
        img = Image.alpha_composite(img, glow.filter(ImageFilter.GaussianBlur(5 * S)))
    return img.resize((CELL, CELL), Image.LANCZOS)


def main():
    rng = random.Random(1036)
    strip = Image.new("RGBA", (CELL * 4, CELL), (0, 0, 0, 0))
    for level in range(4):
        strip.paste(frame(level, rng), (level * CELL, 0))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    strip.convert("RGB").save(OUT, optimize=True)
    print("DEVIL-OK", OUT.name, strip.size)


if __name__ == "__main__":
    main()
