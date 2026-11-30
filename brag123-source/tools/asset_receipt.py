"""Independent Python codec oracle for the JS playback decoders; never plays sound."""
from pathlib import Path
import hashlib, json, math, sys, struct
sys.path.insert(0, 'D:/DPS Polyasset UE5 Tool')
from polyasset.formats import doi, doa, tld
from polyasset.formats.io import load_image, load_sound
ROOT = Path(__file__).resolve().parent.parent
rows = []
for name, source, ext in [
    ('fang-rise', 'vessel/fang-rise.png', 'doi'),
    ('stair-cast', 'stair/stair-cast.png', 'doi'),
    ('range-stone', 'ranges/range-stone.png', 'tld'),
    ('topic-seals', 'ranges/topic-seals.png', 'doi'),
]:
    house = ROOT / 'live/polyasset/stills' / (name + '.' + ext)
    twin = ROOT / 'live/assets' / source
    image = (doi if ext == 'doi' else tld).decode_file(house)
    original = load_image(twin)
    assert image.rgba == original.rgba, f'{name} is not pixel-identical'
    rows.append(dict(name=name, format=ext, width=image.width, height=image.height,
                     decoded_sha256=hashlib.sha256(image.rgba).hexdigest(), house_bytes=house.stat().st_size,
                     twin_bytes=twin.stat().st_size, comparison='pixel-identical'))
for name in ['spike', 'censer', 'bell']:
    house = ROOT / 'live/polyasset/sound' / (name + '.doa')
    twin = ROOT / 'live/assets/audio' / (name + '.wav')
    sound, original = doa.decode_file(house), load_sound(twin)
    assert sound.rate == original.rate and sound.channels == original.channels and len(sound.pcm) == len(original.pcm)
    a = struct.unpack('<' + 'h' * (len(original.pcm)//2), original.pcm)
    b = struct.unpack('<' + 'h' * (len(sound.pcm)//2), sound.pcm)
    noise = sum((x-y)**2 for x,y in zip(a,b))
    snr = 10 * math.log10(sum(x*x for x in a) / max(1, noise))
    assert snr > 12 and max(abs(x) for x in b) < 32767, f'{name} audio quality: {snr}'
    rows.append(dict(name=name, format='doa', rate=sound.rate, channels=sound.channels,
                     decoded_sha256=hashlib.sha256(sound.pcm).hexdigest(), house_bytes=house.stat().st_size,
                     twin_bytes=twin.stat().st_size, snr_db=round(snr,2), comparison='lossy IMA ADPCM'))
(ROOT/'docs/ASSET_RECEIPT.json').write_text(json.dumps(rows, indent=2)+'\n', encoding='utf-8')
print('ASSET-OK', json.dumps(rows))
