import test from 'node:test'
import assert from 'node:assert/strict'
import {RATE,render,parseCSV,describe,wav,trace,mapPosition} from './core.js'

test('preregistered duration and preservation check',()=>{
  let baseline=0, added=0
  for (const seconds of [5,1,0]) {
    const source=new Float32Array(10*RATE).fill(0.3)
    source.fill(0,2*RATE,(2+seconds)*RATE)
    const audio=new Float32Array(3*RATE).fill(-0.7)
    const result=render(source,[{at:2,audio}])
    const [p]=result.plan
    assert.deepEqual(result.pcm.slice(p.start,p.end),audio)
    assert.deepEqual(result.pcm.filter(v=>v>0),source.filter(v=>v>0))
    assert.equal(p.forced,seconds===0)
    added+=result.added; baseline+=audio.length
  }
  console.log({baseline:baseline/RATE, added:added/RATE, reduction:1-added/baseline})
  assert.ok(added<=0.75*baseline)
})

test('silent gap bound, multiple time shifts, A/B round trip',()=>{
  const source=new Float32Array(10*RATE)
  source.fill(0.000001,RATE*2,RATE*6)
  const audio=new Float32Array(3*RATE).fill(.25)
  const {plan,pcm}=render(source,[{at:1,audio},{at:2,audio},{at:7,audio}])
  assert.ok(plan[1].end<=plan[2].start)
  assert.equal(pcm.filter(v=>v>0 && v<.01).length,4*RATE)
  assert.equal(mapPosition(mapPosition(8,plan,false),plan,true),8)
  assert.throws(()=>render(source,[{at:2,audio},{at:2,audio}]))
  assert.throws(()=>render(source,[{at:10,audio}]))
})

test('low-level room tone is retained and not mistaken for free space',()=>{
  const source=new Float32Array(10*RATE).fill(.3)
  source.fill(.002,RATE*2,RATE*3)
  const audio=new Float32Array(2*RATE).fill(-.7)
  const {plan,pcm,added}=render(source,[{at:1,audio}])
  assert.equal(plan[0].quiet,true)
  assert.ok(plan[0].offset>2*RATE && plan[0].offset<3*RATE)
  assert.equal(added,audio.length)
  assert.deepEqual(pcm.filter(v=>v>0),source)
})

test('CSV parsing, constant data and input guards',()=>{
  for(const csv of ['a,b\n1,3','a,b\n1,3\n1,2','a,b\n1,\n2,3','a,b\n1,Infinity\n2,3']) assert.throws(()=>parseCSV(csv))
  const flat=parseCSV('Hour,Watts\n0,5\n1,5')
  assert.match(describe(flat),/stays at 5/)
  assert.equal(flat.points[0].v,.5)
})

test('reversed trends change pitch. WAV encodes correct length and rate',()=>{
  const freq=y=>trace(parseCSV(y).points,1).slice(0,RATE/2).reduce((n,v,i,a)=>n+(v>0&&a[i-1]<=0),0)
  assert.ok(freq('x,y\n0,0\n1,1')<freq('x,y\n0,1\n1,0'))
  const file=wav(new Float32Array(30))
  assert.equal(file.length,104)
  assert.equal(new DataView(file.buffer).getUint32(24,true),RATE)
})
