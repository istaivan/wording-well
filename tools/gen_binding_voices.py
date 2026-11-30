"""Motive: brag. Original combat cues with live GLD/DOA and unchanged WAV twins."""
from pathlib import Path
import sys,math,struct,wave
sys.path.insert(0,'D:/DPS Polyasset UE5 Tool')
from polyasset.formats import gld,doa
from polyasset.formats.io import load_sound
from gen_voices import pluck,write
root=Path(__file__).resolve().parent.parent
out=root/'live/assets/audio';out.mkdir(exist_ok=True)
grain=[round(24000*math.sin(2*math.pi*880*i/22050)*math.exp(-i/110)*min(1,i/8)) for i in range(440)]
grain[0]=grain[-1]=0
with wave.open(str(out/'ember.wav'),'wb') as wav:
    wav.setnchannels(1);wav.setsampwidth(2);wav.setframerate(22050)
    wav.writeframes(struct.pack('<'+'h'*len(grain)*8,*(grain*8)))
reserve=[0.0]*int(0.30*22050)
pluck(523.25,0.22,0,reserve,0.35,0.05);pluck(784,0.22,0.07,reserve,0.4,0.08)
write('reserve',reserve)
house=root/'live/polyasset/sound'
gld.encode_file(load_sound(out/'ember.wav'),house/'ember.gld',grain_samples=440)
doa.encode_file(load_sound(out/'reserve.wav'),house/'reserve.doa')
print('BINDING-VOICES-OK',[(n,(out/(n+'.wav')).stat().st_size,(house/(n+'.'+fmt)).stat().st_size)for n,fmt in [('ember','gld'),('reserve','doa')]])
