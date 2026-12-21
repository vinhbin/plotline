import {RATE,parseCSV,describe} from './core.js'
import {makeCue,download} from './media.js'

export const MAX_BACKUP=90_000_000
const magic=0x324e4c50 // PLN2
const invalid='This isn’t a valid Plotline backup. Select a complete .plotline file.'
const check=(ok,message=invalid)=>{if(!ok)throw Error(message)}
const string=(s,max)=>typeof s==='string'&&s.trim()&&s.length<=max
export const safeName=title=>title.replace(/[^a-zA-Z0-9_-]+/g,'-').slice(0,56)||'lesson'

// A small JSON header and original 32-bit PCM retain sub-quantization room tone.
// The input file, paths and browser identifiers are never included.
export function checkRecordingBudget(source,cues){
  const bytes=source.byteLength+cues.reduce((n,c)=>n+(c.voice?.byteLength||0),0)
  check(bytes<=MAX_BACKUP-6_000_000,'These voice clips leave too little room for an editable backup. Choose pitch only or use shorter clips.')
  check(!cues.some(c=>c.voice?.length>60*RATE),'Use voice clips under one minute. Shorten your description or choose pitch only.')
}
export function pack(lesson) {
  const {title,source,cues,instructions='',transcript='',sample=false}=lesson
  checkRecordingBudget(source,cues)
  const header=new TextEncoder().encode(JSON.stringify({
    title,instructions,transcript,sample,rate:RATE,frames:source.length,
    cues:cues.map(({at,title,text,csv,file,voice,recorded,numbers})=>
      ({at,title,text,csv,file,frames:voice?.length??0,recorded:!!recorded,numbers:!!numbers}))
  }))
  const prefix=new DataView(new ArrayBuffer(8))
  prefix.setUint32(0,magic,true)
  prefix.setUint32(4,header.length,true)
  const blob=new Blob([prefix,header,source,...cues.map(c=>c.voice).filter(Boolean)],{type:'application/octet-stream'})
  check(blob.size<=MAX_BACKUP,'The backup exceeds 90 MB. Shorten your recording or some voice notes.')
  return blob
}
export function backup(lesson) {
  download(pack(lesson),'application/octet-stream',safeName(lesson.title)+'.plotline')
}

export async function unpack(blob) {
  check(blob.size<=MAX_BACKUP && blob.size>=10)
  const prefix=new DataView(await blob.slice(0,8).arrayBuffer())
  const size=prefix.getUint32(4,true)
  check(prefix.getUint32(0,true)===magic && size<6_000_000 && size+8<blob.size)
  let head
  try{head=JSON.parse(await blob.slice(8,size+8).text())}catch{throw Error(invalid)}
  check(head&&head.rate===RATE&&string(head.title,96)&&Array.isArray(head.cues)&&head.cues.length<=20)
  check(Number.isInteger(head.frames)&&head.frames>=RATE&&head.frames<=RATE*600)
  check(typeof head.instructions==='string'&&head.instructions.length<=800)
  check(typeof head.transcript==='string'&&head.transcript.length<=50000)
  let frames=head.frames, last=-1
  for(const c of head.cues) {
    check(c&&string(c.title,40)&&string(c.text,360)&&string(c.csv,80000))
    check(Number.isFinite(c.at)&&c.at>=0&&Number.isInteger(c.at*10)&&c.at>last&&c.at*RATE<head.frames)
    check(Number.isInteger(c.frames)&&c.frames>=0&&c.frames<=RATE*60)
    parseCSV(c.csv)
    last=c.at
    frames+=c.frames
  }
  check(frames*4+8+size===blob.size && frames*4<=MAX_BACKUP-6_000_000)
  let pos=8+size
  async function read(count){
    const buffer=new Float32Array(await blob.slice(pos,pos+count*4).arrayBuffer())
    pos+=count*4
    let peak=0
    for(let j=0;j<buffer.length;j++){
      const value=Math.abs(buffer[j])
      check(value<32)
      peak=Math.max(value,peak)
    }
    check(peak>0)
    return buffer
  }
  const source=await read(head.frames), cues=[]
  for(const {frames,title,at,text,csv,file,recorded,numbers} of head.cues) {
    const artwork=['transit','repeat','size'].includes(file)?file:undefined
    cues.push(makeCue({title,at,text,csv,file:artwork,recorded:recorded===true,numbers:numbers===true},frames?await read(frames):null))
  }
  return {source,cues,title:head.title,instructions:head.instructions,transcript:head.transcript,sample:head.sample===true}
}

export function normalizeTable(raw) {
  return raw.trim().split(/\r?\n/).map(line=>line.trim().replaceAll('\t',',')).join('\n')
}
export function chartInput(name,raw) {
  const csv=normalizeTable(raw)
  check(csv.length<=80000,'Graph files must be no larger than 80 KB.')
  const chart=parseCSV(csv)
  return {title:(name.replace(/\.[^.]+$/,'').trim()||chart.yLabel).slice(0,40),csv,text:describe(chart)}
}

// Find consecutive quiet 50 ms frames. A quiet candidate is only a location
// suggestion. The sample-level renderer independently decides what it may reuse.
export function pauses(source){
  const step=Math.round(.05*RATE), slots=[]
  let start=-1
  for(let i=0;i<=source.length+step;i+=step){
    let peak=0,power=0
    for(let j=i;j<Math.min(source.length,i+step);j++){
      const s=Math.abs(source[j]);peak=Math.max(peak,s);power+=s*s
      if(peak>.03) break
    }
    if(i<source.length&&peak<.03&&power/step<.006**2){
      if(start<0)start=i
    }else if(start>=0){
      const span=(Math.min(source.length,i)-start)/RATE
      if(span>=.44)slots.push({at:Math.floor(start*10/RATE)/10,span})
      start=-1
    }
  }
  return slots
}

// Pick a strictly increasing subsequence of quiet windows in chart order.
// Prefer a real pause over an evenly spaced fallback, then minimize the
// uncovered sound duration and distance from each evenly spaced anchor.
export function placeCharts(source,charts) {
  if(!charts.length)return []
  const n=charts.length,d=source.length/RATE
  check(n<=20&&d*10>=n+1,'Use fewer charts or a longer lecture.')
  const candidates=new Map()
  const desired=charts.map((_,i)=>Math.floor((i+1)*d*10/(n+1))/10)
  desired.forEach(at=>candidates.set(at,{at,span:0}))
  for(const w of pauses(source))candidates.set(w.at,w)
  const slots=[...candidates.values()].sort((a,b)=>a.at-b.at)
  let prev=Array(slots.length+1).fill({cost:0,picks:[]})
  for(const [index,c] of charts.entries()){
    const duration=Math.max(3.4,Math.min(18,parseCSV(c.csv).points.length*.03))
    const next=[null]
    for(const [i,s] of slots.entries()){
      let best=next[i]
      if(prev[i]){
        const cost=prev[i].cost+(s.span?0:1000)+Math.max(0,duration+.28-s.span)+
          Math.abs(s.at-desired[index])/d*3
        if(!best||cost<best.cost)best={cost,picks:[...prev[i].picks,s]}
      }
      next.push(best)
    }
    prev=next
  }
  return prev.at(-1).picks.map((slot,i)=>({...charts[i],...slot}))
}
