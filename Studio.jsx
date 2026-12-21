import React,{useEffect,useState,useRef} from 'react'
import {speakCoordinates} from './coordinates'
import Modal from './Modal'
import {Plus,Upload,Download,FileAudio,Files,FileUp,Trash2,Mic,Square,ShieldCheck,BookOpen,Check,ArrowRight,Table2,FolderOpen,RefreshCw,AudioLines} from 'lucide-react'
import keplerCSV from './research/Kepler.csv?raw'
import {RATE,wav,parseCSV} from './core'
import {decode,makeCue,clock,download,load as loadSound} from './media'
import {listProjects,readProject,removeProject,copyProject} from './library'
import {backup,unpack,placeCharts,chartInput,checkRecordingBudget,safeName} from './projects'
import {portable} from './student'
import {clips,ending} from './lesson'

const mb=bytes=>(bytes/1e6).toFixed(1)+' MB'
const filename=name=>name.replace(/\.[^.]+$/,'').trim().slice(0,96)||'Lecture'

export function Telescope({close}){
  const [lab]=useState(()=>{
    const cue=makeCue({at:0,title:'TrES-2 · Starlight',csv:keplerCSV,
      text:'Brightness as a percent of the median across 433 observations. Try a threshold of 99%. Below the threshold, each continuous run of readings contributes one lowest point. Missing samples can affect the interval.'},null)
    const lesson={title:'How long is a year on TrES-2?',
      instructions:'Hear a planet crossing its star. Choose Hear graph, then Next dip. Pin the reading and jump to the next dip. The difference in hours estimates one orbit. Compare several pairs.'}
    return {lesson,mix:{pcm:cue.tone,plan:[{...cue,start:0,end:cue.tone.length}]}}
  })
  return <Preview {...lab} close={close} name="NASA Kepler lab"/>
}

export function Preview({lesson,mix,close,name="Student preview"}) {
  const [file,setFile]=useState(''),[failed,setFailed]=useState(false)
  useEffect(()=>{
    let current=true,link
    portable(lesson,mix).then(html=>{
      if(current){link=URL.createObjectURL(new Blob([html],{type:'text/html'}));setFile(link)}
    }).catch(()=>setFailed(true))
    return ()=>{current=false;if(link)URL.revokeObjectURL(link)}
  },[lesson,mix])
  return <Modal name={name} close={close} variant="preview">
    {file?<><div className="preview-bar"><span>Offline lesson · {clock(mix.pcm.length/RATE)} · {mix.plan.length} graphs</span>
      <a className="blue" href={file} download={'plotline-'+safeName(lesson.title)+'.html'}><Download/>Download lesson</a></div>
      <iframe title="Student lesson" sandbox="allow-scripts allow-downloads" src={file}/>
    </>:failed?<p role="alert">Could not create this player. Try a shorter lecture or download the WAV.</p>:<p role="status">Building the offline lesson…</p>}
  </Modal>
}

export function Details({lesson,save,close}){
  const [fields,setFields]=useState({title:lesson.title,instructions:lesson.instructions||'',transcript:lesson.transcript||''})
  const [error,setError]=useState('')
  function bind(key){return {value:fields[key],onChange:e=>setFields({...fields,[key]:e.target.value})}}
  async function importTranscript(file){
    if(!file)return
    const text=file.size<=200000?await file.text():''
    if(!text.trim()||text.length>50000)return setError('Use a text transcript of up to 50,000 characters.')
    setFields(prev=>({...prev,transcript:text}))
    setError('')
  }
  return <Modal name="Lesson details" close={close}>
    <form onSubmit={e=>{
      e.preventDefault()
      if(!fields.title.trim())return setError('Choose a lecture name.')
      save({...lesson,...fields,title:fields.title.trim()})
      close()
    }}>
      <label>Lecture name<input {...bind('title')} required maxLength="96"/></label>
      <label>Assignment for students<textarea {...bind('instructions')} rows="3" maxLength="800" placeholder="What should students listen for or compare?"/></label>
      <small>Appears above the student player. Leave blank for self-study.</small>
      <label>Lecture transcript<textarea {...bind('transcript')} rows="5" maxLength="50000" placeholder="Paste the teacher’s spoken words, or load a text file."/></label>
      <input type="file" aria-label="Load transcript" accept=".txt,text/plain" onChange={e=>importTranscript(e.target.files[0])}/>
      <small>The student file includes this text in full. Remove private details first.</small>
      {error&&<p role="alert">{error}</p>}
      <footer><button className="blue"><Check/>Save details</button></footer>
    </form>
  </Modal>
}

export function Library({lesson,load,close,restore,newLecture,status}){
  const [entries,setEntries]=useState([]),[quota,setQuota]=useState(''),[deleting,setDeleting]=useState(null)
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[filter,setFilter]=useState('')
  const [verify,setVerify]=useState('')
  async function refresh(){
    try{
      setEntries(await listProjects())
      const estimate=await navigator.storage?.estimate()
      if(estimate?.quota)setQuota(' · about '+mb(estimate.quota-estimate.usage)+' available')
    }catch{setError('Cannot open browser storage. You can still download an editable backup.')}
  }
  useEffect(()=>{refresh()},[])
  async function run(fn){
    setBusy(true);setError('')
    try{await fn()}catch(e){setError(e.message)}finally{setBusy(false)}
  }
  const openProject=async entry=>{load(await readProject(entry.id),true,false);close()}
  const clear=async()=>{
    if(verify!==deleting.title)return
    await removeProject(deleting)
    if(deleting.id===lesson.id){await restore();close()}
    else{setDeleting(null);setVerify('');await refresh()}
  }
  const confirmDelete=entry=>{setDeleting(entry);setVerify('');setError('')}
  const visible=entries.filter(e=>e.title.toLowerCase().includes(filter.toLowerCase()))
  return <Modal name={deleting?'Delete lecture?':'Lecture library'} close={close} locked={busy} variant="library">
    {deleting?<div>
      <p>Deleting <strong>{deleting.title}</strong> removes its recording, captions and graphs from this browser. This cannot be undone.</p>
      <button onClick={()=>run(async()=>backup(await readProject(deleting.id)))} disabled={busy}><Download/>Download backup first</button>
      <label>Type the lecture name to delete<input value={verify} onChange={e=>setVerify(e.target.value)} autoComplete="off"/></label>
      <footer><button disabled={busy} onClick={()=>setDeleting(null)}>Cancel</button><button className="danger" disabled={busy||verify!==deleting.title} onClick={()=>run(clear)}>Delete permanently</button></footer>
    </div>:<>
      <div className="privacy"><ShieldCheck/><div><b>Stored in this browser</b>
        <small>{entries.length} saved · {mb(entries.reduce((n,e)=>n+e.size,0))}{quota}</small>
        <small>Visible to anyone using this browser profile. Clearing site data can erase projects. Keep a backup on your device.</small></div></div>
      <div className="tools">
        <button className="blue" onClick={newLecture} disabled={busy}><Plus/>New lecture</button>
        <label className="fileButton"><FileUp/>Import backup<input type="file" aria-label="Import backup" accept=".plotline" disabled={busy} onChange={e=>{
          const file=e.target.files[0];e.target.value=''
          if(file)run(async()=>{const imported=await unpack(file);load(imported,true);close()})
        }}/></label>
      </div>
      <div className="library-current"><b>{lesson.title}</b><small>Current lecture · {status}</small>
        <div className="tools"><button disabled={busy} onClick={()=>backup(lesson)}><Download/>Download backup</button>
        <button disabled={busy} onClick={()=>{load(copyProject(lesson),true);close()}}><Files/>Save a copy</button></div>
      </div>
      {entries.length>3&&<input type="search" placeholder="Find a lecture" aria-label="Find a lecture" value={filter} onChange={e=>setFilter(e.target.value)}/>}
      {visible.map(e=><div key={e.id} className="library-entry">
        <button className="library-open" onClick={()=>run(()=>openProject(e))} disabled={busy||e.id===lesson.id}>
          <FileAudio/><span>{e.title}<small>{clock(e.duration)} · {e.count} graphs · {new Date(e.updated).toLocaleDateString()} · {mb(e.size)}</small></span>
        </button>
        <button className="bare" disabled={busy} aria-label={'Backup '+e.title} onClick={()=>run(async()=>backup(await readProject(e.id)))}><Download/></button>
        <button className="bare" disabled={busy} aria-label={'Delete '+e.title} onClick={()=>confirmDelete(e)}><Trash2/></button>
      </div>)}
      {!entries.length&&<p>No saved projects yet. Import a recording or edit the sample to start your library.</p>}
      <footer><button disabled={busy} onClick={restore}><RefreshCw/>Open fresh sample</button></footer>
    </>}
    {error&&<p role="alert">{error}</p>}
  </Modal>
}

export function NewLecture({load,close,restore}) {
  const [numbers,setNumbers]=useState(true)
  const [file,setFile]=useState(),[files,setFiles]=useState([]),[title,setTitle]=useState('')
  const [error,setError]=useState(''),[busy,setBusy]=useState(false),[review,setReview]=useState(null)
  async function prepare(practice=false){
    if(!practice&&(!file||file.size>60e6))return setError('Choose an audio file up to 60 MB.')
    if(!practice&&files.length>20)return setError('Choose up to 20 graphs.')
    setBusy(true);setError('')
    try{
      const source=practice?await loadSound('lecture'):await decode(await file.arrayBuffer())
      if(!source.some(v=>v!==0))throw Error('This recording contains only silence.')
      const charts=practice?clips.map(c=>chartInput(c.title,c.csv)):await Promise.all(files.map(async f=>{
        try{if(f.size>80000)throw Error('Choose a CSV up to 80 KB.')
          return chartInput(f.name,await f.text())
        }catch(e){throw Error(f.name+' — '+e.message)}
      }))
      const data={source,title:practice?'Astronomy workshop':title.trim()||filename(file.name),sample:practice,
        transcript:practice?[...clips.map(c=>c.lecture),ending].join('\n\n'):'',cues:[]}
      if(charts.length)setReview({...data,cues:placeCharts(source,charts)})
      else load(data)
    }catch(e){setError(e.name==='EncodingError'?'Cannot read this recording. Try WAV or MP3.':e.message)}
    finally{setBusy(false)}
  }
  function update(i,value){setReview(prev=>({...prev,cues:prev.cues.map((c,j)=>j===i?{...c,at:value}:c)}))}
  async function finish(){
    setBusy(true);setError('')
    try{
    const cues=await Promise.all(review.cues.map(async c=>{
      const read=numbers&&!c.csv.startsWith('Across image line (%),Relative image height (%)')
      return makeCue({title:c.title,text:c.text,csv:c.csv,at:Number(c.at),numbers:read},read?await speakCoordinates(parseCSV(c.csv)):null)
    }))
    checkRecordingBudget(review.source,cues)
    if(review.cues.some(c=>c.at==='')||cues.some((c,i)=>!Number.isFinite(c.at)||c.at<0||c.at*RATE>=review.source.length||!Number.isInteger(c.at*10)||(i&&c.at<=cues[i-1].at)))return setError('Use increasing times inside this recording in steps of 0.1 second.')
    load({...review,cues})
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }
  return <Modal name={review?'Review graph timing':'New lecture'} close={close} locked={busy} variant="importer">
    {review?<><p><strong>{review.title}</strong> · {clock(review.source.length/RATE)}</p>
      <p>Plotline matches graphs to pauses in file order. Check that each timestamp matches the right topic.</p>
      {review.cues.map((c,i)=><div className="match" key={i}>
        <span><b>{c.title}</b><small>{c.span?c.span.toFixed(1)+'s quiet interval':'Estimated time · no matching pause'}</small><small>{c.text}</small></span>
        <label>Seconds<input type="number" aria-label={'Start '+c.title} min={0} step=".1" value={c.at} onChange={e=>update(i,e.target.value)}/></label>
      </div>)}
      <label>Graph audio<select value={numbers?'numbers':'tone'} onChange={e=>setNumbers(e.target.value==='numbers')}><option value="numbers">Read exact coordinates + pitch trace</option><option value="tone">Pitch only</option></select></label>
      <small>The local voice reads minimum and maximum Y at their X positions. Replace it with your recording in any cue.</small>
      <footer><button onClick={()=>{setReview(null);setError('')}}>Back</button><button className="blue" disabled={busy} onClick={finish}>{busy?'Building…':'Create lesson'}<ArrowRight/></button></footer>
    </>:<>
      <p>Start with your audio. Add graph files now to match them to pauses automatically, or add them later.</p>
      <label className="drop"><FileAudio/><b>{file?file.name:'Choose lecture audio'}</b><small>WAV or MP3 · 1 second to 10 minutes · 60 MB max</small>
        <input aria-label="Lecture audio" type="file" accept="audio/*" disabled={busy} onChange={e=>{const f=e.target.files[0];setFile(f);if(f)setTitle(filename(f.name))}}/></label>
      {file&&<label>Lecture name<input value={title} maxLength={96} onChange={e=>setTitle(e.target.value)}/></label>}
      <label className="drop"><Table2/><b>{files.length?files.map(f=>f.name).join(', '):'Choose graph files (optional)'}</b>
        <small>1–20 CSVs · two headers and ascending x values · 80 KB each</small>
        <input aria-label="Graph files" type="file" multiple accept=".csv,.tsv,text/csv" disabled={busy} onChange={e=>setFiles([...e.target.files])}/></label>
      <small>Projects autosave to this browser profile. Anyone using the same profile can open them. Only import material you may use.</small>
      <footer><button disabled={busy} onClick={()=>prepare(true)}>Try sample files</button>
        <button className="blue" disabled={!file||busy} onClick={()=>prepare()}>{busy?'Analyzing…':files.length?'Match pauses':'Open lecture'}</button></footer>
    </>}
    {error&&<p role="alert">{error}</p>}
  </Modal>
}

export function Recorder({setAudio,busy,onBusy}) {
  const [active,setActive]=useState(false),[processing,setProcessing]=useState(false),[error,setError]=useState('')
  const mic=useRef(),timer=useRef(),mounted=useRef(true)
  useEffect(()=>{onBusy(active||processing)},[active,processing])
  useEffect(()=>()=>{mounted.current=false;clearTimeout(timer.current);mic.current?.stream.getTracks().forEach(t=>t.stop())},[])
  async function decodeVoice(file){
    setProcessing(true);setError('')
    try {
      if(file.size>10e6)throw Error('Voice clips must be under 10 MB.')
      const data=await decode(await file.arrayBuffer())
      if(data.length>60*RATE||!data.some(x=>Math.abs(x)>.001))throw Error('Use a voice clip with sound and up to 60 seconds.')
      if(mounted.current)setAudio(data)
    }catch(e){setError('Choose a playable voice clip of 1–60 seconds, up to 10 MB.')}
    finally{setProcessing(false)}
  }
  async function record(){
    setError('');setProcessing(true)
    let stream
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true})
      if(!mounted.current){stream.getTracks().forEach(t=>t.stop());return}
      const recorder=mic.current=new MediaRecorder(stream)
      const chunks=[]
      recorder.ondataavailable=e=>chunks.push(e.data)
      recorder.onstop=()=>{
        stream.getTracks().forEach(t=>t.stop());clearTimeout(timer.current)
        if(mounted.current){setActive(false);decodeVoice(new Blob(chunks,{type:recorder.mimeType}))}
      }
      recorder.start();setActive(true)
      timer.current=setTimeout(()=>{if(recorder.state==='recording')recorder.stop()},59000)
    }catch{
      stream?.getTracks().forEach(t=>t.stop())
      setError('Microphone unavailable. Allow microphone access or upload a recording.')
    }finally{setProcessing(false)}
  }
  return <><div className="tools">
    <button type="button" className={active?'danger':''} disabled={busy||processing} onClick={()=>active?mic.current.stop():record()}>
      {active?<><Square/>Stop recording</>:<><Mic/>Record voice</>}</button>
    <label className="fileButton"><Upload/>Upload clip<input aria-label="Upload voice clip" type="file" disabled={busy||active||processing} accept="audio/*" onChange={e=>{if(e.target.files[0])decodeVoice(e.target.files[0]);e.target.value=''}}/></label>
  </div>
  {active&&<p role="status">Recording now · stops after 59 seconds</p>}
  {error&&<p role="alert">{error}</p>}</>
}

export function VoicePlayer({audio}){
  const ref=useRef()
  useEffect(()=>{
    const url=URL.createObjectURL(new Blob([wav(audio)],{type:'audio/wav'}))
    ref.current.src=url
    return ()=>URL.revokeObjectURL(url)
  },[audio])
  return <audio aria-label="Review voice clip" ref={ref} controls/>
}
