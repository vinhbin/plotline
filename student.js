import template from './student.html?raw'
import keplerCSV from './research/Kepler.csv?raw'
import {RATE,wav} from './core'

export async function portable(lesson,rendered) {
  const audio=await new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result)
    reader.onerror=reject
    reader.readAsDataURL(new Blob([wav(rendered.pcm)],{type:'audio/wav'}))
  })
  const cues=rendered.plan.map(p=>({
    title:p.title,description:p.text,spoken:!!p.voice,numbers:!!p.numbers,start:p.start/RATE,
    tone:(p.end-p.tone.length)/RATE,end:p.end/RATE,
    x:p.chart.xLabel,y:p.chart.yLabel,lo:p.chart.lo,hi:p.chart.hi,
    points:p.chart.points.map(({x,y})=>[x,y]),
    source:p.csv.trim()===keplerCSV.trim()?'NASA Kepler mission / STScI MAST · TrES-2. Hours since first sample.':p.file?'Illustrative data.':''
  }))
  const payload=JSON.stringify({audio,cues,title:lesson.title,task:lesson.instructions||'',transcript:lesson.transcript||''})
    .replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026')
  return template.replace('__LESSON__',()=>payload)
}
