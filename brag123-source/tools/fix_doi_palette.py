"""Repair the shared codec's automatic palette census, with a focused regression."""
from pathlib import Path
import sys
root = Path('D:/DPS Polyasset UE5 Tool')
target = root/'polyasset/formats/doi.py'
old = '''        # Prefer indexed when the first frame is already sparse.
        _, pal_guess = quantize_median_cut(frames[0], 256)
        unique = len({p for p in pal_guess if p != (0, 0, 0, 0)}) + (
            1 if (0, 0, 0, 0) in pal_guess else 0
        )
        indexed = unique <= 256 and len(set(
            frames[0][i:i + 4] for i in range(0, min(len(frames[0]), 4096), 4)
        )) <= 256'''
new = '''        # Automatic mode is lossless across ALL frames. A sparse prefix says
        # nothing about a colorful tail; stop the census as soon as it overflows.
        palette = set()
        for frame in frames:
            for offset in range(0, len(frame), 4):
                palette.add(frame[offset:offset + 4])
                if len(palette) > colors:
                    break
            if len(palette) > colors:
                break
        indexed = len(palette) <= colors'''
source = target.read_text(encoding='utf-8')
if old in source:
    backup = root/'prior versions/doi-before-ww-palette-fix.py'
    if not backup.exists(): backup.write_text(source, encoding='utf-8')
    target.write_text(source.replace(old,new,1),encoding='utf-8')
else:
    assert new in source, 'unexpected codec source; refusing patch'
sys.path.insert(0,str(root))
from polyasset.formats import doi
from polyasset.formats.pixels import Image
prefix = bytes([0,0,0,0])*1024
tail = b''.join(bytes([i % 256,i // 256,117,255]) for i in range(512))
image = Image(48,32,prefix+tail)
assert doi.decode(doi.encode(image)).rgba == image.rgba
multi = Image(16,16,tail[:1024],frames=[tail[:1024],tail[1024:]],delays_ms=[80,80])
assert doi.decode(doi.encode(multi)).frames == multi.frames
print('DOI-REGRESSION-OK sparse prefix and multiframe palettes')
