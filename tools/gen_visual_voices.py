"""Motive: brag. Original ward, shadow-life and study cues, with WAV twins."""
from pathlib import Path
import sys
sys.path.insert(0,'D:/DPS Polyasset UE5 Tool')
from polyasset.formats import doa
from polyasset.formats.io import load_sound
from gen_voices import write,pluck,knock,sweep
root=Path(__file__).resolve().parent.parent
ward=[0.0]*4410;knock(310,0,ward,.35,.035);pluck(930,.18,.02,ward,.3,.055)
ash=[0.0]*6615;knock(80,0,ash,.5,.08);sweep(90,230,.24,.02,ash,.35)
study=[0.0]*5292;pluck(1174,.17,0,study,.24,.035);pluck(1568,.17,.05,study,.22,.055)
for name,samples in [('ward',ward),('ash',ash),('study',study)]:
    write(name,samples);wav=root/'live/assets/audio'/ (name+'.wav');house=root/'live/polyasset/sound'/(name+'.doa')
    doa.encode_file(load_sound(wav),house);print(name,wav.stat().st_size,house.stat().st_size)
