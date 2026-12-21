import {RATE,parseCSV,joinAudio,trace,wav} from './core'
import {clips,title,ending} from './lesson'

export function clock(s) {
  const pad=n=>String(n).padStart(2,'0')
  return pad(Math.floor(s/60))+':'+pad(Math.floor(s%60))
}
export function makeCue(cue,voice) {
  const chart=parseCSV(cue.csv)
  // Keep sparse teaching curves concise and leave at least 30 ms per
  // evenly spaced observation up to 600 points.
  const tone=trace(chart.points,Math.min(18,Math.max(3.4,.03*chart.points.length)))
  const audio=voice ? joinAudio(voice,new Float32Array(RATE*.2),tone) : tone
  return {...cue,voice,chart,tone,audio}
}
export async function decode(buffer) {
  const context=new OfflineAudioContext(1,1,RATE)
  const input=await context.decodeAudioData(buffer)
  if (input.duration<1 || input.duration>600) throw Error('Select a recording between 1 second and 10 minutes.')
  const pcm=new Float32Array(input.length)
  for(let i=0;i<input.numberOfChannels;i++){
    const channel=input.getChannelData(i)
    for(let j=0;j<channel.length;j++) pcm[j]+=channel[j]/input.numberOfChannels
  }
  return pcm
}
export const load=async key=>decode(await (await fetch(import.meta.env.BASE_URL+key+'.wav')).arrayBuffer())
export async function example() {
  const cues=await Promise.all(clips.map(async c=>makeCue(c,await load(c.file))))
  return {title,source:await load('lecture'),cues,sample:true}
}
export async function narrate(text) {
  if (import.meta.env.PROD) throw Error('Choose pitch only for a custom graph.')
  const response=await fetch('/local-voice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text})})
  if (!response.ok) throw Error('Voice unavailable. Run npm start on Windows with English speech installed, or select pitch only.')
  return decode(await response.arrayBuffer())
}
export function download(data,type,name) {
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([data],{type}))
  link.download='plotline-'+name
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export async function portable(lesson,rendered) {
  const reader=new FileReader()
  const src=await new Promise((resolve,reject)=>{
    reader.onload=()=>resolve(reader.result)
    reader.onerror=reject
    reader.readAsDataURL(new Blob([wav(rendered.pcm)],{type:'audio/wav'}))
  })
  const sections=rendered.plan.map(p=>{
    const {xLabel,yLabel,points}=p.chart
    return '<section><h2>'+safe(p.title)+'</h2><button data-at="'+p.start/RATE+'">Play from '+clock(p.start/RATE)+'</button> <button data-at="'+(p.end-p.tone.length)/RATE+'">Hear graph</button><p>'+safe(p.text)+'</p><details><summary>Read all '+points.length+' values</summary><table><thead><tr><th scope="col">'+safe(xLabel)+'</th><th scope="col">'+safe(yLabel)+'</th></tr></thead><tbody>'+points.map(({x,y})=>'<tr><td>'+x+'</td><td>'+y+'</td></tr>').join('')+'</tbody></table></details></section>'
  }).join('')
  return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+safe(lesson.title)+'</title><style>body{font:1.2rem/1.5 system-ui;color:#142338;margin:auto;max-width:42rem;padding:1rem;overflow-wrap:anywhere}audio{width:100%;position:sticky;top:0}button,summary{font:inherit;padding:.5rem;cursor:pointer;margin:.25rem auto}section{border-top:1px solid #abc;margin-top:1rem}table{width:100%;text-align:left}td,th{padding:.4rem;border-bottom:1px solid #abc}button:focus-visible,summary:focus-visible{outline:3px solid blue}</style><main><h1>'+safe(lesson.title)+'</h1><p>Plotline study sheet. Time follows the horizontal axis. Higher tones mean higher values within each graph. Each graph has its own scale.</p><audio controls src="'+src+'"></audio>'+sections+(lesson.sample?'<h2>Sample lecture narration</h2>'+[...clips.map(c=>c.lecture),ending].map(s=>'<p>'+safe(s)+'</p>').join(''):'')+'</main><script>const player=document.querySelector("audio");for(const b of document.querySelectorAll("button"))b.onclick=()=>{player.currentTime=Number(b.dataset.at);player.play()}</script></html>'
}
