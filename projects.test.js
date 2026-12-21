import test from 'node:test'
import assert from 'node:assert/strict'
import {pack,unpack,placeCharts,pauses,chartInput} from './projects.js'
import {RATE,parseCSV} from './core.js'
import {makeCue} from './media.js'
import {numberWords,coordinatePhrases} from './coordinates.js'
import {readFileSync} from 'node:fs'

const raw='Hours\tTemperature\r\n0\t-4.125\r\n1\t15\r\n2\t8'
const chart=chartInput('Trial.csv',raw)
test('spreadsheet import, spoken coordinates and word bank bounds',()=>{
  assert.equal(chart.title,'Trial')
  assert.equal(chart.csv,'Hours,Temperature\n0,-4.125\n1,15\n2,8')
  assert.deepEqual(coordinatePhrases(parseCSV(chart.csv)),[
    ['Minimum Y','minus','four','point','one','two','five','at X','zero'],
    ['Maximum Y','fifteen','at X','one']
  ])
  assert.equal(numberWords(112.7971).join(' '),'one hundred twelve point seven nine seven one')
  assert.throws(()=>numberWords(.00000003),/scientific notation/)
  const words=JSON.parse(readFileSync('wordIndex.json'))
  const speech=readFileSync('public/words.wav')
  for(const [start,length] of Object.values(words)){
    assert.ok(start>=0&&length>2000&&44+2*(start+length)<=speech.length)
  }
})
test('editable backup retains float samples, voice and lesson metadata',async()=>{
  const source=new Float32Array(RATE*2).fill(.000001)
  source[123]=-.678
  const cue=makeCue({...chart,at:.3,numbers:true},new Float32Array(RATE).fill(-.456))
  const lesson={title:'Lab 1',instructions:'Pin two values.',transcript:'Teacher text',source,cues:[cue]}
  const copy=await unpack(pack(lesson))
  assert.equal(copy.instructions,lesson.instructions)
  assert.equal(copy.transcript,lesson.transcript)
  assert.equal(copy.cues[0].numbers,true)
  assert.deepEqual(copy.source,source)
  assert.deepEqual(copy.cues[0].voice,cue.voice)
  assert.deepEqual(copy.cues[0].audio,cue.audio)
})
test('reject malformed headers, truncated media, nonfinite PCM and duplicate source times',async()=>{
  const source=new Float32Array(RATE).fill(.01)
  const cue=makeCue({...chart,at:.2},null)
  const data={title:'A',source,cues:[cue]}
  const blob=pack(data)
  await assert.rejects(()=>unpack(blob.slice(0,-4)))
  await assert.rejects(()=>unpack(new Blob([new Uint8Array(16)])))
  await assert.rejects(()=>unpack(pack({...data,cues:[cue,cue]})))
  source[33]=Number.NaN
  await assert.rejects(()=>unpack(pack(data)))
})
test('batch alignment chooses long pauses in order, then labels estimates if needed',()=>{
  const source=new Float32Array(RATE*16).fill(.3)
  source.fill(0,RATE,2*RATE)
  source.fill(0,4*RATE,8*RATE)
  source.fill(0,10*RATE,15*RATE)
  assert.equal(pauses(source).length,3)
  const fitted=placeCharts(source,[chart,chart])
  assert.ok(fitted[0].span>3.5&&fitted[1].span>4)
  assert.ok(fitted[1].at>fitted[0].at)
  source.fill(.3)
  const estimated=placeCharts(source,[chart,chart,chart])
  assert.deepEqual(estimated.map(c=>c.at),[4,8,12])
  assert.ok(estimated.every(c=>c.span===0))
})
