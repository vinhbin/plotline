import React,{useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {Camera, Headphones, ImageUp, X, ArrowRight, Square, Volume2, ScanLine} from 'lucide-react'
import {readPixels,warning} from './trace.js'
import './camera.css'

function drawSample(canvas){
 canvas.width=900;canvas.height=480
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#f7f9fc';ctx.fillRect(0,0,900,480)
 ctx.strokeStyle='#d9deea';ctx.lineWidth=2
 for(let y=60;y<460;y+=60){ctx.beginPath();ctx.moveTo(30,y);ctx.lineTo(870,y);ctx.stroke()}
 ctx.beginPath();ctx.lineWidth=8;ctx.strokeStyle='#2158d5';ctx.lineJoin='round'
 for(let i=0;i<=840;i++){
   const v=i/840
   ctx.lineTo(30+i,85+300*Math.exp(-((v-.62)**2)/.009)+20*Math.sin(v*13))
 }
 ctx.stroke()
}
export function Reader({onApply,close}){
 const video=useRef(),canvas=useRef(),file=useRef(),stream=useRef(),audio=useRef(),sound=useRef(),timer=useRef(),op=useRef(0)
 const [mode,setMode]=useState('intro'),[err,setErr]=useState(''),[curve,setCurve]=useState(),[at,setAt]=useState(0),[playing,setPlaying]=useState(false),[sample,setSample]=useState(false)
 const point=curve?.samples[at]
 const [guide,setGuide]=useState('')
 useEffect(()=>{
   if(mode!=='camera'){setGuide('');return}
   const probe=document.createElement('canvas')
   const ctx=probe.getContext('2d',{willReadFrequently:true})
   let last='',runs=0,accepted=false
   function inspect(){
     const v=video.current
     if(!v?.videoWidth||!v.videoHeight)return
     const w=probe.width=480,h=probe.height=Math.round(480*v.videoHeight/v.videoWidth)
     ctx.drawImage(v,0,0,w,h)
     let note=''
     try{
       const c=readPixels(ctx.getImageData(0,0,w,h))
       const [x,y,right,bottom]=c.box
       if(x<2||right>w-3||y<2||bottom>h-3) note='Curve touches an edge. Move back slightly.'
       else if(right-x<w*.57) note='Move closer to the chart.'
       else note='A line is visible. Hold still and capture.'
     }catch{note='Find one colored line. Keep the slide level.'}
     runs=note===last?runs+1:1
     if(runs===2){
       setGuide(note)
       if(note.startsWith('A line')&&!accepted) navigator.vibrate?.([45,90,45])
       accepted=note.startsWith('A line')
     }
     last=note
   }
   const id=setInterval(inspect,450)
   return ()=>clearInterval(id)
 },[mode])
 function off(){
   stream.current?.getTracks().forEach(t=>t.stop())
   if(video.current)video.current.srcObject=null
   stream.current=null
 }
 function quiet(){
   clearInterval(timer.current)
   if(sound.current){sound.current.onended=null;try{sound.current.stop()}catch{}sound.current=null}
   window.speechSynthesis?.cancel()
   window.PlotAudio?.silence()
   setPlaying(false)
 }
 useEffect(()=>{
   function pause(){if(document.hidden){off();quiet();setMode(m=>m==='camera'?'intro':m)}}
   document.addEventListener('visibilitychange',pause)
   return ()=>{op.current++;document.removeEventListener('visibilitychange',pause);off();quiet();audio.current?.close()}
 },[])
 function reset(){quiet();off();setErr('');setMode('intro');setCurve(null);setSample(false);setAt(0);return ++op.current}
 async function camera(){
   const id=reset()
   try{
     const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1600}},audio:false})
     if(op.current!==id||document.hidden){media.getTracks().forEach(t=>t.stop());return}
     stream.current=media;video.current.srcObject=media;setMode('camera')
     await video.current.play()
   }catch{off();if(id===op.current)setErr('Camera unavailable. Allow camera access or choose an image file.')}
 }
 function analyze(source){
   const c=canvas.current
   try{
     if(source){
      const w=source.videoWidth||source.width,h=source.videoHeight||source.height,k=Math.min(1,1500/Math.max(w,h))
      if(!w||!h)throw Error('Wait for the camera preview.')
      c.width=Math.round(w*k);c.height=Math.round(h*k)
      c.getContext('2d').drawImage(source,0,0,c.width,c.height)
     }else{drawSample(c);setSample(true)}
     const result=readPixels(c.getContext('2d').getImageData(0,0,c.width,c.height))
     setAt(result.min);setCurve(result);setMode('done')
   }catch(e){setMode('intro');setErr(e.message||warning)}
   finally{off()}
 }
 async function image(event){
   const f=event.target.files?.[0];event.target.value=''
   if(!f)return
   const id=reset()
   if(!/^image\/(jpeg|png|webp)$/.test(f.type)||f.size>15000000)return setErr('Choose a JPEG, PNG or WebP image under 15 MB.')
   try{
     const img=await createImageBitmap(f,{imageOrientation:'from-image'})
     if(id===op.current)analyze(img)
     img.close()
   }catch{setErr('Could not open this photo. Please select another image.')}
 }
 function read(text){
   quiet()
   if(window.PlotAudio)return window.PlotAudio.say(text)
   if(window.speechSynthesis){
     const utter=new SpeechSynthesisUtterance(text)
     const voice=window.speechSynthesis.getVoices().find(v=>v.localService&&v.lang.startsWith('en'))
     if(voice){utter.voice=voice;window.speechSynthesis.speak(utter);return}
   }
   setErr('Local voice unavailable. Use the written description or your screen reader.')
 }
 function listen(index=null){
   quiet()
   try{
     const ctx=audio.current??=new AudioContext();ctx.resume()
     const s=sound.current=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+.03,d=index===null?5:.15
     s.connect(gain);gain.connect(ctx.destination)
     gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.12,t+.015);gain.gain.setValueAtTime(.12,t+d-.04);gain.gain.linearRampToValueAtTime(0,t+d)
     const hz=i=>200*Math.pow(3.8,curve.samples[i].v/100)
     s.frequency.setValueAtTime(hz(index??0),t)
     if(index===null){
       for(let i=1;i<=100;i++)s.frequency.exponentialRampToValueAtTime(hz(i),t+d*i/100)
       setPlaying(true);setAt(0)
       timer.current=setInterval(()=>setAt(Math.max(0,Math.min(100,Math.round(100*(ctx.currentTime-t)/d)))),45)
       s.onended=()=>{clearInterval(timer.current);setPlaying(false);setAt(100)}
     }
     s.start(t);s.stop(t+d)
   }catch{setErr('Could not play audio on this device.')}
 }
 function step(i){setAt(i);listen(i);if(i===curve.min||i===curve.max)navigator.vibrate?.(25)}
 function save(){
   if(onApply){onApply({title:sample?'Practice slide (relative estimate)':curve.title,text:curve.text,csv:curve.csv});return}
   if(window.PlotAudio)return window.PlotAudio.save(curve.csv)
   const url=URL.createObjectURL(new Blob([curve.csv],{type:'text/csv'}))
   const a=document.createElement('a');a.href=url;a.download='relative-curve.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),500)
 }
 return <div className="plreader">
   <div className="prtop"><span><ScanLine aria-hidden="true"/> Plotline · Slide reader</span>{close&&<button type="button" aria-label="Close slide reader" onClick={close}><X/></button>}</div>
   <h2 id="reader-title">{mode==='done'?'Hear the shape':mode==='camera'?'Frame one curve':'Read a slide'}</h2>
   <p>{mode==='done'?'Pitch rises with the line. These are approximate positions in the image. Check the original data for values.':warning+' Keep the phone level. The photo stays on this device.'}</p>
   <input hidden type="file" ref={file} accept="image/jpeg,image/png,image/webp" aria-label="Slide image" onChange={image}/>
   <video muted playsInline ref={video} hidden={mode!=='camera'} aria-label="Live camera preview"/>
   {mode==='camera'&&<p className="prguide" role="status">{guide}</p>}
   <div className="primage" hidden={!curve}>
    <canvas ref={canvas} role="img" aria-label={curve?.text||'Slide image'}/>
    {point&&<svg className="prmarker" aria-hidden="true" viewBox={'0 0 '+canvas.current.width+' '+canvas.current.height}>
      <path d={'M'+point.x+' 0V'+canvas.current.height} stroke="#10193e" strokeWidth="2"/>
      <circle cx={point.x} cy={point.y} r={canvas.current.width/70} fill="#ffb630" stroke="#111" strokeWidth="3"/>
    </svg>}
   </div>
   {err&&<p role="alert">{err}</p>}
   {mode==='intro'&&<>
     <div className="prrow"><button type="button" className="prprimary" onClick={camera}><Camera/> Use camera</button><button type="button" onClick={()=>file.current.click()}><ImageUp/> Open photo</button></div>
     <button className="prsample" type="button" onClick={()=>{reset();analyze()}}>
       <svg viewBox="0 0 350 88" aria-hidden="true"><path d="M0 18H350 M0 44H350 M0 70H350" stroke="#c2cfe4"/><path d="M0 15C110 24 141 8 162 14S192 79 217 79S243 15 271 13L350 16" stroke="#2059d4" strokeWidth="4" fill="none"/></svg>
       <span>Try a practice slide <ArrowRight/></span>
     </button>
     <p className="prsmall">No axis recognition. Avoid bars, multiple lines, text over the curve and tilted photos. The reader may follow the wrong feature.</p>
   </>}
   {mode==='camera'&&<div className="prrow"><button type="button" className="prprimary" onClick={()=>analyze(video.current)}>Capture curve</button><button type="button" onClick={reset}>Cancel</button></div>}
   {curve&&<>
    <div className="prreadout" role="status">{sample?'Practice image. ':''}{curve.text}</div>
    <div className="prrow"><button type="button" className="prprimary" onClick={()=>playing?quiet():listen()}>{playing?<><Square/> Stop</>:<><Headphones/> Play curve</>}</button>
      <button type="button" onClick={()=>read(curve.text)}><Volume2/> Read aloud</button></div>
    <label className="prrange">{at}% across · {point.v}% relative height
      <input type="range" aria-label="Scan relative curve" max="100" min="0" value={at} aria-valuetext={at+' percent across, '+point.v+' percent relative height'} onChange={e=>step(+e.target.value)}/>
    </label>
    <div className="prrow"><button type="button" onClick={()=>step(curve.min)}>Lowest</button><button type="button" onClick={()=>step(curve.max)}>Highest</button></div>
    <div className="prrow"><button type="button" onClick={reset}>Start over</button><button type="button" className="prprimary" onClick={save}>{onApply?'Use estimate':'Save CSV'} <ArrowRight/></button></div>
   </>}
 </div>
}

function ReaderModal({close,onApply}){
 const ref=useRef()
 useEffect(()=>{const dialog=ref.current;dialog.showModal();return()=>dialog.close()},[])
 return createPortal(<dialog ref={ref} className="plcamera" aria-labelledby="reader-title" onCancel={e=>{e.stopPropagation();close()}}><Reader close={close} onApply={result=>{close();onApply(result)}}/></dialog>,document.body)
}
export default function ChartCamera({label='Read a slide',onApply}){
 const [open,setOpen]=useState(false)
 return <><button type="button" className="link" onClick={()=>setOpen(true)}><Camera size={18}/> {label}</button>{open&&<ReaderModal close={()=>setOpen(false)} onApply={onApply}/>}</>
}
