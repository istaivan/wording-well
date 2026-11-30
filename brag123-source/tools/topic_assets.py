"""Author 36 compact in-fiction topic seals with a reproducible Pillow painter."""
from pathlib import Path
from PIL import Image, ImageDraw
import json, math
root=Path(__file__).resolve().parent.parent
topics=json.loads((root/'tools/_stage/topics.json').read_text())
im=Image.new('RGBA',(576,64),(0,0,0,0));d=ImageDraw.Draw(im)
colors={'cats':'#d6b17d','well':'#9ec3a6','mesopotamia':'#e2c37f','sea':'#9dd3e0','night':'#c6b4e0'}
for i,t in enumerate(topics):
 x=(i%18)*32;y=(i//18)*32;ink=colors[t.get('family',t['id'])]
 d.rectangle((x+1,y+1,x+30,y+30),fill='#201820',outline=ink,width=1)
 for n in range(3+i%5):
  a=n*math.tau/(3+i%5);px=x+16+int(math.cos(a)*11);py=y+14+int(math.sin(a)*10)
  d.line((x+16,y+14,px,py),fill=ink,width=1)
 d.rectangle((x+5,y+9,x+27,y+20),fill='#201820')
 d.text((x+7,y+9),t['id'][:3].upper(),fill=ink)
 d.rectangle((x+8,y+25,x+8+i%17,y+26),fill=ink)
target=root/'live/assets/ranges/topic-seals.png';im.save(target)
print('TOPIC-ART-OK',len(topics),target.stat().st_size)
