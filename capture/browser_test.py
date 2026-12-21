"""Start npm run dev on 4312. No camera required. Renders slide pixels from the archived NASA table."""
from playwright.sync_api import sync_playwright
import csv,json,base64,sys
from pathlib import Path
base=Path(__file__).resolve().parents[1]
rows=[[float(v) for v in row] for row in list(csv.reader((base/'research/Kepler.csv').open()))[1:]]
x_min=min(rows,key=lambda p:p[1])[0]/rows[-1][0]*100
with sync_playwright() as pw:
 b=pw.chromium.launch()
 for width in [390,1280]:
  p=b.new_page(viewport={'width':width,'height':832})
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.set_default_timeout(8000)
  p.goto('http://127.0.0.1:4312/',wait_until='networkidle')
  def click(name): p.get_by_role('button',name=name,exact=True).first.click()
  click('Read a slide')
  r=p.locator('.plreader')
  result=[]
  for color in ['#1240ee','#ca3721','#108543']:
   for size in [640,1200]:
    pixels=p.evaluate("""([rows,w,col])=>{
      const c=document.createElement('canvas');c.width=w;c.height=w*2/3
      const g=c.getContext('2d');g.scale(w/1200,w/1200)
      g.fillStyle='#fff';g.fillRect(0,0,1200,800);g.fillStyle='#171717';g.font='bold 42px Arial';g.fillText('Starlight over time',60,80);g.font='24px Arial';g.fillText('NASA Kepler / TrES-2 | Relative brightness',60,120)
      g.lineWidth=3;g.strokeStyle='#aaa';for(let y=185;y<=680;y+=100){g.beginPath();g.moveTo(60,y);g.lineTo(1140,y);g.stroke()}
      g.strokeStyle=col;g.lineWidth=10;g.lineJoin='round';g.beginPath();for(let [x,y] of rows)g.lineTo(60+x*1080/232,182+(100.15-y)*310);g.stroke()
      return c.toDataURL('image/jpeg',.84).split(',')[1]
    }""",[rows,size,color])
    r.locator('input[type=file]').set_input_files({'name':'starlight.jpg','mimeType':'image/jpeg','buffer':base64.b64decode(pixels)})
    r.locator('.prreadout, [role=alert]').first.wait_for()
    assert not r.locator('[role=alert]').count(),r.inner_text()
    x=int(r.locator('input[type=range]').input_value())
    result.append(x)
    if color!='#108543' or size!=1200:click('Start over')
  print(width,'measured low at',x_min,'recovered low positions',result,flush=True)
  assert max(abs(x-x_min) for x in result)<3
  assert p.evaluate('document.documentElement.scrollWidth')==width
  click('Play curve')
  r.locator('button').filter(has_text='Stop').wait_for()
  r.locator('button').filter(has_text='Stop').click()
  click('Use estimate')
  p.locator('textarea.csv').first.wait_for()
  assert p.locator('textarea.csv').first.input_value().startswith('Across image line')
  assert not errors,errors
  p.close()
 b.close()
