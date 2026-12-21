export const RATE = 22050
const samples = seconds => Math.round(seconds * RATE)
export const time = seconds => Math.round(seconds * 10) / 10

export function parseCSV(input) {
  const rows = input.trim().split(/\r?\n/).map(r => r.split(',').map(v => v.trim()))
  if (rows.length < 3 || rows.length > 2001 || rows.some(r => r.length !== 2)) {
    throw Error('Use two columns with a header and 2 to 2,000 data rows.')
  }
  const [xLabel,yLabel] = rows.shift()
  if (![xLabel,yLabel].every(s => s && s.length <= 36 && !s.includes('"'))) {
    throw Error('Use two short column names without quotes.')
  }
  const points = []
  for (const [a,b] of rows) {
    if (![a,b].every(v => /^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(v) && Math.abs(Number(v)) <= 1e9)) {
      throw Error('Every point needs two decimal numbers between −1 billion and 1 billion.')
    }
    if (points.length && Number(a) <= points.at(-1).x) throw Error('The first column must increase on every row.')
    points.push({x:Number(a), y:Number(b)})
  }
  const ys = points.map(p => p.y)
  const lo = Math.min(...ys), hi = Math.max(...ys)
  const x0 = points[0].x, dx = points.at(-1).x - x0
  points.forEach(p => {p.u = (p.x - x0)/dx; p.v = hi === lo ? 0.5 : (p.y-lo)/(hi-lo)})
  return {xLabel,yLabel,points,lo,hi}
}

export function describe({points,xLabel,yLabel,lo,hi}) {
  if (lo === hi) return yLabel + ' stays at ' + lo + '.'
  const point = n => n + ' at ' + xLabel + ' ' + points.find(p => p.y===n).x
  return yLabel + '. Low of ' + point(lo) + '. High of ' + point(hi) + '.'
}

export function trace(points,seconds=3.4) {
  const pcm = new Float32Array(samples(seconds))
  let phase = 0, j = 1
  for (let i=0; i<pcm.length; i++) {
    const u = i / (pcm.length-1)
    while (j < points.length-1 && points[j].u < u) j++
    const a = points[j-1], b = points[j]
    const v = a.v + (b.v - a.v) * (u - a.u)/(b.u - a.u)
    phase += 2*Math.PI * (220 * Math.pow(3, v)) / RATE
    const fade = Math.min(1, i/440, (pcm.length-1-i)/660)
    pcm[i] = fade * (0.19*Math.sin(phase) + 0.022*Math.sin(2*phase))
  }
  return pcm
}

export function joinAudio(...parts) {
  const result = new Float32Array(parts.reduce((n,p)=>n+p.length,0))
  let pos = 0
  for (const p of parts) {result.set(p,pos); pos += p.length}
  return result
}

// Only digital zero is free. Low-energy speech and room tone remain untouched.
export function findPause(source, from, until, needed) {
  let best = {offset:from, space:0, forced:true}
  const margin = samples(.14)
  for (let i=from; i<until;) {
    if (source[i] !== 0) {i++; continue}
    const start = i
    while (i<until && source[i]===0) i++
    if (start > from + samples(6)) break
    const space = i - start - 2*margin
    if (space > best.space) best = {offset:start + margin,space,forced:false}
    if (space >= needed) break
  }
  if (!best.forced) return best
  // Room tone is not expendable. Seek a quiet 280 ms window, then insert
  // without consuming a single sample. Units are fractions of full scale.
  const limit = Math.min(until,from+samples(6))
  const width = samples(.28)
  for (let a=from; a+width<=limit; a+=samples(.04)) {
    let power = 0, peak = 0
    for (let k=a;k<a+width;k++){
      power+=source[k]*source[k]
      peak=Math.max(peak,Math.abs(source[k]))
      if(peak>.03) break
    }
    if(peak<.03 && power/width<.006**2){
      let offset=a+margin
      for(let k=offset+1;k<a+margin+samples(.02);k++){
        if(Math.abs(source[k])<Math.abs(source[offset])) offset=k
      }
      return {offset,space:0,forced:false,quiet:true}
    }
  }
  return best
}

export function render(source, cues) {
  const plan = []
  let added = 0
  for (const [index,cue] of cues.entries()) {
    const from = samples(cue.at)
    const until = index+1 === cues.length ? source.length : samples(cues[index+1].at)
    if (!Number.isFinite(from) || from<0 || from>=until || until>source.length) {
      throw Error('Use distinct cue times inside the original recording.')
    }
    const {offset,space,forced,quiet=false} = findPause(source,from,until,cue.audio.length)
    const extra = Math.max(0,cue.audio.length-space)
    const start = offset + added
    plan.push({...cue,offset,extra,forced,quiet,start,end:start+cue.audio.length})
    added += extra
  }
  const pcm = new Float32Array(source.length+added)
  let cursor = 0, written = 0
  for (const p of plan) {
    pcm.set(source.subarray(cursor,p.offset),written)
    pcm.set(p.audio,p.start)
    cursor = p.offset + p.audio.length - p.extra
    written = p.end
  }
  pcm.set(source.subarray(cursor),written)
  return {pcm,plan,added}
}

// Map the A/B control across inserted time without skipping the lecture.
export function mapPosition(seconds,plan,toOriginal) {
  let pos = samples(seconds)
  if (toOriginal) {
    for (const p of plan.slice().reverse()) {
      if (pos >= p.start) pos = Math.max(p.start,pos-p.extra)
    }
  } else {
    for (const p of plan) if (pos > p.start) pos += p.extra
  }
  return pos/RATE
}

export function wav(pcm) {
  const ab = new ArrayBuffer(44+2*pcm.length), d = new DataView(ab)
  const string = (at,s) => [...s].forEach((c,i)=>d.setUint8(at+i,c.charCodeAt(0)))
  string(0,'RIFF'); d.setUint32(4,ab.byteLength-8,true); string(8,'WAVEfmt ')
  d.setUint32(16,16,true); d.setUint16(20,1,true); d.setUint16(22,1,true)
  d.setUint32(24,RATE,true); d.setUint32(28,RATE*2,true)
  d.setUint16(32,2,true); d.setUint16(34,16,true)
  string(36,'data'); d.setUint32(40,pcm.length*2,true)
  pcm.forEach((v,i)=>d.setInt16(44+i*2, Math.max(-32768,Math.min(32767,Math.round(v*32768))),true))
  return new Uint8Array(ab)
}
