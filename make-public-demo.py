"""Optional offline rebuild of shipped WAV files. See README for the voice assets."""
from pathlib import Path
import json
import subprocess
import wave
import numpy as np
from piper_tts import PiperVoice

rate=22050
model=PiperVoice.load('qa-output/tts/voice.onnx')
lesson=json.loads(subprocess.check_output(['node','--input-type=module','-e',
  "import {clips,ending,keplerNarration} from './lesson.js';console.log(JSON.stringify({clips,ending,keplerNarration}))"]))
def say(text,n):
    data=np.concatenate([c.audio_int16_array for c in model.synthesize(text)])
    first,last=np.flatnonzero(abs(data)>100)[[0,-1]]
    data=data[max(0,first-700):last+700]
    # Match the authored edit points while preserving fundamental pitch.
    factor=len(data)/(n-600)
    print(text[:20],round(factor,2))
    result=subprocess.run(['ffmpeg','-loglevel','error','-f','s16le','-ar',str(rate),'-ac','1','-i','pipe:0','-af',f'atempo={factor}','-f','s16le','pipe:1'],input=data.tobytes(),capture_output=True,check=True)
    out=np.frombuffer(result.stdout,dtype=np.int16)
    if len(out)>n+2000: raise ValueError('Unexpected overrun')
    return np.pad(out[:n],(0,max(0,n-len(out))))
def write(name,pcm):
    with wave.open('public/'+name+'.wav','wb') as f:
        f.setparams((1,2,rate,0,'NONE','not compressed'))
        f.writeframes(pcm.tobytes())
source=np.zeros(873416,dtype=np.int16)
for c,n,(a,b) in zip(lesson['clips'],[118818,146716,139980],[(992,81783),(303275,436873),(481859,618766)]):
    write(c['file'],say(c['text'],n))
    source[a:b]=say(c['lecture'],b-a)
    source[b-1]=1
    source[a]=1
source[730119:]=say(lesson['ending'],len(source)-730119)
source[730119]=1
write('lecture',source)
write('kepler',say(lesson['keplerNarration'].replace('112.8','one hundred twelve point eight').replace('98.59','ninety eight point five nine'),223000))
