"""Motive: need. Original cues for the 2.40 traps and branches (cage, stone, blades, thorn, keen),
synthesized here; each WAV is the twin of its DOA. Nothing sampled from elsewhere."""
from pathlib import Path
import sys
sys.path.insert(0,'D:/DPS Polyasset UE5 Tool')
from polyasset.formats import doa
from polyasset.formats.io import load_sound
from gen_voices import write,pluck,knock,sweep
root=Path(__file__).resolve().parent.parent
cage=[0.0]*6615;knock(240,0,cage,.4,.05);pluck(196,.2,.03,cage,.3,.1);pluck(185,.2,.11,cage,.28,.12)
stone=[0.0]*9261;knock(60,0,stone,.6,.12);sweep(140,55,.3,.02,stone,.45);knock(110,.09,stone,.3,.06)
blades=[0.0]*5292
for i in range(4):pluck(1760-i*120,.12,i*.035,blades,.18,.03)
thorn=[0.0]*4410;knock(520,0,thorn,.25,.025);pluck(1320,.14,.02,thorn,.22,.03);pluck(990,.14,.06,thorn,.2,.04)
keen=[0.0]*8820;sweep(700,1110,.28,0,keen,.22);pluck(1480,.12,.18,keen,.18,.12)
for name,samples in [('cage',cage),('stone',stone),('blades',blades),('thorn',thorn),('keen',keen)]:
    write(name,samples);wav=root/'live/assets/audio'/(name+'.wav');house=root/'live/polyasset/sound'/(name+'.doa')
    doa.encode_file(load_sound(wav),house);print(name,wav.stat().st_size,house.stat().st_size)
