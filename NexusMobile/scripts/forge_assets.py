"""Build the original sprite atlases, key art and synthesized soundtrack."""
from pathlib import Path
import math
import struct
import sys
import wave
from draw_atlases import build_visuals

ROOT = Path(__file__).resolve().parents[1] / 'game/assets'
build_visuals(ROOT/'images')
if '--visual' in sys.argv:
    sys.exit(0)
# Original arpeggiated modal scores, seamless eight-bar loops and short sound cues.
AUDIO=ROOT/'audio'; AUDIO.mkdir(exist_ok=True)
def write(name, samples):
 with wave.open(str(AUDIO/(name+'.wav')),'wb') as f:
  f.setparams((1,2,12000,0,'NONE',''));f.writeframes(b''.join(struct.pack('<h',int(max(-1,min(1,v))*32767)) for v in samples))
for w in range(8):
 beat=.27+w*.012; total=int(32*beat*12000);notes=[0,7,10,3,5,12,7,2];base=98*2**(w/12)
 def score(i):
  t=i/12000;s=int(t/beat);u=t%beat;a=2*math.pi*base*2**((notes[(s*(2*(w%2)+1)+w)%8]+[0,-2,3,-5][s//8%4])/12)
  return .19*math.sin(a*t)*math.exp(-u*10)*min(1,u*120)+.06*math.sin(a*t*2)*math.exp(-u*14)+.09*math.sin(2*math.pi*base*.5*t)*math.sin(math.pi*(t/(beat*32)))**2
 write('theme'+str(w),(score(i) for i in range(total)))
for j,name in enumerate(['cast','hit','loot','level','dash','rage','win','lose','click']):
 write(name,(.25*math.sin(6.283*(180+j*47+i*.012*(j%3-1))*i/12000)*math.exp(-i/850) for i in range(4000)))

