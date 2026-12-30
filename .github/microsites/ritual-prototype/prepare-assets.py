from PIL import Image
from pathlib import Path
import sys
src=Path(sys.argv[1]); dest=Path(sys.argv[2]);dest.mkdir(exist_ok=True,parents=True)
reader=Image.open(src/'reader.png').convert('RGB');reader.thumbnail((1600,1000));reader.save(dest/'reader.webp',quality=88,method=6)
felt=reader.crop((int(reader.width*.2),int(reader.height*.82),int(reader.width*.8),int(reader.height*.97)));felt.save(dest/'felt.webp',quality=88,method=6)
hands=Image.open(src/'hands.png');assert 'A' in hands.getbands(),hands.mode
a=hands.getchannel('A');assert a.getextrema()[0]==0 and a.getextrema()[1]==255
for side,x0,x1 in [('left',0,hands.width//2),('right',hands.width//2,hands.width)]:
    part=hands.crop((x0,0,x1,hands.height));box=part.getchannel('A').getbbox();assert box is not None
    part=part.crop(box);part.thumbnail((750,650));assert part.getchannel('A').getextrema()[0]==0
    part.save(dest/f'hand-{side}.webp',quality=92,method=6)
print([(p.name,Image.open(p).size,p.stat().st_size) for p in dest.glob('*.webp')])
