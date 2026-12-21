"""Prepare local numeral clips for teacher-authored graph audio. Same voice as the sample."""
from pathlib import Path
import json, wave
import numpy as np
from piper_tts import PiperVoice
voice=PiperVoice.load('qa-output/tts/voice.onnx')
words='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million billion minus point'.split()
words+=['Minimum Y','Maximum Y','at X','Constant Y']
index={}
pcm=[]
start=0
for text in words:
    clip=np.concatenate([c.audio_int16_array for c in voice.synthesize(text+'.')])
    front,back=np.flatnonzero(abs(clip)>120)[[0,-1]]
    clip=clip[max(0,front-330):back+400]
    fade=np.linspace(0,1,150)
    clip[:150]=(clip[:150]*fade).astype(np.int16)
    clip[-150:]=(clip[-150:]*fade[::-1]).astype(np.int16)
    pcm.append(clip)
    index[text]=[start,len(clip)]
    start+=len(clip)
with wave.open('public/words.wav','wb') as f:
    f.setparams((1,2,22050,0,'NONE','not compressed'))
    f.writeframes(np.concatenate(pcm).tobytes())
Path('wordIndex.json').write_text(json.dumps(index,indent=2))
print('Samples',start)
