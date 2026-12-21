import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {clips} from './lesson.js'
import {RATE,render,parseCSV,trace,joinAudio,wav,mapPosition} from './core.js'

function demoFile(name) {
  const file = readFileSync(new URL('./public/'+name+'.wav',import.meta.url))
  assert.equal(file.readUInt32LE(24), RATE)
  return Float32Array.from(new Int16Array(file.buffer,file.byteOffset+44,(file.length-44)/2),x=>x/32768)
}

test('WAV render preserves recorded samples and complete cues after PCM conversion',()=>{
  const source=demoFile('lecture')
  const cues=clips.map(c=>({...c, audio:joinAudio(demoFile(c.file),new Float32Array(.2*RATE),trace(parseCSV(c.csv).points))}))
  const {pcm,plan,added}=render(source,cues)
  const bytes=wav(pcm)
  const baseline=cues.reduce((n,c)=>n+c.audio.length,0)
  let sourceCursor=0, outputCursor=0
  for (const p of plan) {
    const start=44+p.start*2, end=44+p.end*2
    assert.deepEqual(bytes.slice(start,end),wav(p.audio).slice(44))
    assert.deepEqual(bytes.slice(44+2*outputCursor,start),wav(source.slice(sourceCursor,p.offset)).slice(44))
    const consumed=p.audio.length-p.extra
    assert.ok(source.slice(p.offset,p.offset+consumed).every(x=>x===0))
    sourceCursor=p.offset+consumed
    outputCursor=p.end
  }
  assert.deepEqual(bytes.slice(44+outputCursor*2),wav(source.slice(sourceCursor)).slice(44))
  assert.ok(added<.75*baseline)
  console.log({fixture:'astronomy',source:source.length/RATE,baseline:baseline/RATE,added:added/RATE,output:pcm.length/RATE})
})

test('MAST table, minimum and observation gaps survive parsing',()=>{
  const {points,lo}=parseCSV(readFileSync(new URL('./research/Kepler.csv',import.meta.url),'utf8'))
  assert.equal(points.length,433)
  assert.equal(lo,98.59230)
  assert.equal(points.find(p=>p.y===lo).x,112.7971)
  assert.equal(points.at(-1).x,231.9696)
  assert.ok(points.some((p,i)=>i && p.x-points[i-1].x>.9))
})

test('deterministic fuzz check of 100 ordered cue schedules',()=>{
  let seed=41
  const random=()=>((seed=(1664525*seed+1013904223)>>>0)/2**32)
  for(let i=0;i<100;i++){
    const source=new Float32Array(3*RATE).fill(.2)
    for(let j=0;j<3;j++){
      const at=Math.floor(random()*source.length)
      source.fill(0,at,at+Math.floor(random()*RATE))
    }
    const cues=Array.from({length:5},(_,k)=>({
      at:k*.6+random()*.3,
      audio:new Float32Array(1+Math.floor(random()*RATE)).fill(-.1*(k+1))
    }))
    const {plan,pcm,added}=render(source,cues)
    assert.equal(pcm.length,source.length+added)
    for(const [j,p] of plan.entries()) {
      assert.ok(p.start >= (plan[j-1]?.end??0))
      assert.ok(p.offset>=Math.round(p.at*RATE))
      assert.deepEqual(pcm.slice(p.start,p.end),p.audio)
      assert.ok(source.slice(p.offset,p.offset+p.audio.length-p.extra).every(x=>x===0))
    }
    const point=Math.floor(random()*source.length)/RATE
    assert.equal(mapPosition(mapPosition(point,plan,false),plan,true),point)
  }
})
