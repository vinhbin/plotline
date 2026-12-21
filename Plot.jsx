import React,{useState} from 'react'
import {AudioLines, Square, List, ChartSpline} from 'lucide-react'
import {RATE,trace} from './core'

function Sky({sample,number}) {
  return <svg className="sky" aria-hidden="true" viewBox="0 0 700 365" preserveAspectRatio="xMaxYMin slice">
    <defs>
      <radialGradient id="sky" cx=".83" cy=".09" r=".86"><stop stopColor="#2b4878"/><stop offset=".65" stopColor="#10274e"/><stop offset="1" stopColor="#091b36"/></radialGradient>
      <radialGradient id="corona"><stop stopColor="#ffa65a"/><stop offset=".45" stopColor="#ff8838" stopOpacity=".4"/><stop offset="1" stopColor="#de7239" stopOpacity="0"/></radialGradient>
      <radialGradient id="sun" cx=".41" cy=".42" r=".6"><stop stopColor="#fff1bc"/><stop offset=".64" stopColor="#ffbe63"/><stop offset=".96" stopColor="#ff833e"/><stop offset="1" stopColor="#ffe090"/></radialGradient>
      <radialGradient id="rock" cx=".1" cy=".2" r=".9"><stop stopColor="#64443c"/><stop offset=".34" stopColor="#221f2f"/><stop offset="1" stopColor="#081124"/></radialGradient>
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".36" numOctaves="4" seed="3"/><feColorMatrix type="saturate" values="0"/></filter>
      <clipPath id="disc"><circle cx="580" cy="48" r="41"/></clipPath>
    </defs>
    <rect width="700" height="365" fill="url(#sky)"/>
    {sample && <>
      {Array.from({length:190},(_,i)=><circle key={i} cx={(i*719.7*Math.sin(3*i)+140000)%700} cy={(i*93.61)%365} r={i%9===0?1:.6} opacity={.2+i%5*.12} fill="#f0f8ff"/>)}
      <g transform={'translate('+(10-number*4)+',5)'}>
        <circle cx="580" cy="48" r="108" fill="url(#corona)"/>
        <circle cx="580" cy="48" r="41" fill="url(#sun)"/>
        <g clipPath="url(#disc)" opacity=".75" style={{mixBlendMode:'overlay'}}><rect x="527" width="110" height="100" filter="url(#grain)"/></g>
        <path d="M360 126 Q503 58 723 28" fill="none" stroke="#ffeddb" opacity=".46" strokeDasharray="3 4"/>
        <circle cx={603+number*17} cy={53-number*3} r={16+number*3} stroke="#ffc689" strokeWidth=".7" fill="url(#rock)"/>
      </g>
    </>}
  </svg>
}

export default function Plot({cue,number,sample,progress,hear,preview,table,pointTone,opening,compareControls}) {
  const [idx,setIdx]=useState(null)
  if(!cue) return <div className="empty"><ChartSpline size={42}/><h2>Give a graph a voice</h2><p>Add a cue using two columns of data. Plotline will turn the shape into sound.</p></div>
  const {points,xLabel,yLabel,lo,hi}=cue.chart
  const focus=points[idx??points.findIndex(p=>p.y===lo)]
  const coord=points.map(p=>p.u*100+','+(100-100*p.v)).join(' ')
  function inspect(i){setIdx(i); pointTone(trace([{u:0,v:points[i].v},{u:1,v:points[i].v}],.19))}
  const tidy=n=>Number(n.toPrecision(4))
  const u=progress??focus.u
  const right=progress===null?null:Math.max(1,points.findIndex(p=>p.u>=u))
  const left=right?points[right-1]:null
  const cursorV=right?left.v+(points[right].v-left.v)*(u-left.u)/(points[right].u-left.u):focus.v
  return <section className="plot" aria-label="Graph explorer">
    <Sky sample={sample} number={number}/>
    <div className="plot-heading"><span className="eyebrow">{opening?'FROM THE LECTURE':'GRAPH '+String(number+1).padStart(2,'0')}</span><h2>{opening?'“See that dip?”':cue.title}</h2></div>
    {compareControls}
    <div className="axis"><span>{yLabel}</span><span>{xLabel} →</span></div>
    <div className="drawing">
      {[0,.5,1].map(v=><div key={v} style={{top:v*100+'%'}} className="rule"><span>{hi===lo?(v===.5?hi:''):tidy(hi-(hi-lo)*v)}</span></div>)}
      {[0,.25,.5,.75,1].map(v=><div key={v} style={{left:v*100+'%'}} className="tick"><span>{tidy(points[0].x+(points.at(-1).x-points[0].x)*v)}</span></div>)}
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="line">
        <defs><linearGradient id="fade" x2="0" y2="1"><stop stopColor="#ffb65f" stopOpacity=".27"/><stop offset="1" stopColor="#ffb65f" stopOpacity=".015"/></linearGradient></defs>
        <polygon points={'0,100 '+coord+' 100,100'} fill="url(#fade)"/>
        <polyline points={coord} fill="none" stroke="#ffc178" vectorEffect="non-scaling-stroke" strokeWidth="3" strokeLinejoin="round"/>
      </svg>
      {points.length<50&&points.map(p=><i key={p.x} className="point" style={{left:p.u*100+'%',top:(1-p.v)*100+'%'}}/>)}
      <div className="cursor" style={{left:u*100+'%'}}/>
      <i className="point selected" style={{left:u*100+'%',top:(1-cursorV)*100+'%'}}/>
      <input className="invisible" type="range" min="0" max={points.length-1} aria-label="Explore graph points" aria-valuetext={xLabel+' '+focus.x+', '+yLabel+' '+focus.y} value={points.indexOf(focus)} onChange={e=>inspect(+e.target.value)} onPointerDown={e=>{
        const r=e.currentTarget.getBoundingClientRect(), v=(e.clientX-r.left)/r.width
        e.preventDefault();e.currentTarget.focus()
        inspect(points.reduce((i,p,j)=>Math.abs(p.u-v)<Math.abs(points[i].u-v)?j:i,0))
      }}/>
    </div>
    <div className="plot-toolbar">
      <button className="listen" onClick={hear}>{preview?<Square fill="currentColor"/>:<AudioLines/>}{preview?'Stop trace':'Hear graph'}</button>
      <span className="readout">{xLabel} {focus.x} <b>·</b> {yLabel} {focus.y}</span>
      <button className="bare" aria-label="View data table" title="View data table" onClick={table}><List/></button>
    </div>
  </section>
}
