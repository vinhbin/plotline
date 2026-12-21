import {RATE,parseCSV,joinAudio,trace,wav} from './core.js'
import {clips,title,ending} from './lesson.js'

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
  return {title,source:await load('lecture'),cues,sample:true,
    instructions:'Compare the lowest brightness with the starting value. How often does the dip repeat in the second graph?',
    transcript:[...clips.map(c=>c.lecture),ending].join('\n\n')}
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
