import React,{useState,useMemo,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Plus,AudioLines,Download,Upload,Play,Pause,SkipBack,SkipForward,Pencil,Check,Clock3,HelpCircle,Trash2,FileAudio,X,BookOpen,ArrowRight,MonitorPlay,ChartNoAxesCombined,Table2,Volume2,FolderOpen,Eye,FilePenLine,HardDrive,LibraryBig,Headphones,Telescope as TelescopeIcon} from 'lucide-react'
import '@fontsource-variable/dm-sans'
import '@fontsource/ibm-plex-mono/500.css'
import {RATE,render,mapPosition,wav,time,parseCSV,describe,trace} from './core'
import keplerCSV from './research/Kepler.csv?raw'
const keplerTitle='Kepler · TrES-2'
import {keplerNarration,clips} from './lesson'
import {load as loadSpeech} from './media'
const hosted=import.meta.env.PROD
import {makeCue,decode,example,narrate,download,clock} from './media'
import Plot from './Plot'
import {NewLecture,Library,Preview,Details,Recorder,VoicePlayer,Telescope} from './Studio'
import Modal from './Modal'
import {backup,safeName,normalizeTable,checkRecordingBudget} from './projects'
import {current,remember,saveProject,readProject,copyProject} from './library'
import {portable} from './student'
import {speakCoordinates} from './coordinates'
import ChartCamera from './capture/ChartCamera.jsx'
import './style.css'
import './studio.css'

function Edit({cue,at,lesson,replace,close,draft}) {
  const [input,setInput]=useState({title:cue?.title??'',at:cue?.at??at,csv:cue?.csv??'',text:cue?.text??'',...draft})
  const [voice,setVoice]=useState(cue?!!cue.voice:!hosted)
  const [numbers,setNumbers]=useState(cue?!!cue.numbers:!draft)
  const relative=input.csv.trim().startsWith('Across image line (%),Relative image height (%)')
  const presetFile=input.text.trim()===keplerNarration?'kepler':clips.find(c=>c.text===input.text.trim())?.file
  const [recording,setRecording]=useState(cue?.recorded?cue.voice:null)
  const [capturing,setCapturing]=useState(false)
  const hasVoice=!!recording||!hosted||!!presetFile
  const spokenRequested=voice&&hasVoice
  const [error,setError]=useState(''),[busy,setBusy]=useState(false)
  const set=(name,value)=>{setInput(prev=>({...prev,[name]:value}));setError('')}
  const [confirm,setConfirm]=useState(false)
  function preset(){
    setNumbers(false);setVoice(true);setRecording(null)
    setInput(prev=>({...prev,csv:keplerCSV,title:keplerTitle,text:keplerNarration}))
    setError('')
  }
  function fromTable(raw){
    const csv=normalizeTable(raw)
    set('csv',csv)
    try{
      const graph=parseCSV(csv)
      set('title',input.title||graph.yLabel)
      set('text',describe(graph))
      setRecording(null)
      setNumbers(!csv.startsWith('Across image line (%),Relative image height (%)'));setVoice(!hosted)
    }catch(e){setError(e.message)}
  }
  function summarize() {
    try {set('text',describe(parseCSV(input.csv)))} catch(e){setError(e.message)}
  }
  async function save(e){
    e.preventDefault()
    setBusy(true)
    try{
      const fields={...input,at:Number(input.at),title:input.title.trim(),text:input.text.trim()}
      const others=lesson.cues.filter(c=>c!==cue)
      if(fields.csv.length>80000)throw Error('Use a shorter data table.')
      if(!fields.title||!fields.text) throw Error('Give the graph a title and a description.')
      if(others.some(c=>c.at===fields.at)) throw Error('There is already a cue at this time.')
      if(fields.at*RATE>=lesson.source.length) throw Error('Move the cue before the end of the lecture.')
      const chart=parseCSV(fields.csv)
      const spoken=numbers&&!relative?await speakCoordinates(chart):spokenRequested?(recording|| (!cue?.numbers&&cue?.voice&&cue.text===fields.text?cue.voice:hosted?await loadSpeech(presetFile):await narrate(fields.text))):null
      const updated=makeCue({...fields,numbers:numbers&&!relative,recorded:!numbers&&!!recording&&spokenRequested,file:cue?.csv===fields.csv?cue.file:undefined},spoken)
      checkRecordingBudget(lesson.source,[...others,updated])
      replace([...others,updated].sort((a,b)=>a.at-b.at),updated)
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }
  return <Modal name={cue?'Edit graph cue':'Add graph cue'} close={close} locked={busy} variant="editor">
    <form onSubmit={save}>
      <div className="pair">
        <label>Graph title<input value={input.title} onChange={e=>set('title',e.target.value)} required maxLength="40" placeholder="The transit dip"/></label>
        <label>Start (seconds)<input type="number" required min="0" step=".1" max={Math.ceil(lesson.source.length/RATE)} value={input.at} onChange={e=>set('at',e.target.value)}/></label>
      </div>
      <small>Use the original recording time, from 0 to {(lesson.source.length/RATE).toFixed(2)} seconds.</small>
      <aside className="preset"><button className="link" type="button" onClick={preset}><ChartNoAxesCombined/>Load Kepler · TrES-2</button><small>NASA Kepler / STScI MAST · Replace the title, data and description with 433 observed values.</small></aside>
      <label>Graph data (CSV or spreadsheet paste)<textarea className="csv" rows="5" value={input.csv} required maxLength="80000" placeholder={'Hours,Brightness (%)\n0,100\n1,98\n2,100'} onPaste={e=>{const t=e.clipboardData.getData('text');if(t.includes('\n')){e.preventDefault();if(t.length>80000)setError('Use a shorter table.');else fromTable(t)}}} onChange={e=>set('csv',e.target.value.replaceAll('\t',','))}/></label>
      <small>Two column names and 2–2,000 numeric pairs. Increase the first value on every row.</small>
      <input aria-label="Load CSV file" type="file" accept=".csv,text/csv" onChange={async e=>{const f=e.target.files[0]; if(!f)return;if(f.size>80000)return setError('Use a CSV file up to 80 KB.'); fromTable(await f.text())}}/>
      <ChartCamera onApply={({csv,title,text})=>{setInput(x=>({...x,csv,title,text}));setRecording(null);setNumbers(false);setVoice(!hosted);setError('')}}/>
      <label>Description<textarea rows="3" required maxLength="360" value={input.text} onChange={e=>set('text',e.target.value)}/></label>
      <button type="button" className="link" onClick={summarize}>Describe min and max from data</button>
      <Recorder busy={busy} onBusy={setCapturing} setAudio={audio=>{setNumbers(false);setRecording(audio);setVoice(true)}}/>
      {recording&&<div className="recorded"><VoicePlayer audio={recording}/><button type="button" aria-label="Remove recording" onClick={()=>setRecording(null)}><Trash2/></button></div>}
      <label>Audio<select value={numbers&&!relative?'numbers':spokenRequested?'both':'tone'} onChange={e=>{setNumbers(e.target.value==='numbers');setVoice(e.target.value==='both')}}><option disabled={relative} value="numbers">Read exact coordinates + pitch trace</option><option disabled={!hasVoice} value="both">{recording?'Your recording + pitch trace':hosted?'Included voice + pitch trace':'Local voice + pitch trace'}</option><option value="tone">Pitch only</option></select></label>
      <small>{relative?'Image positions are estimates. Include this limitation in any recording.':numbers?'Uses local speech clips to read minimum and maximum Y at their X positions. The written description stays in the lesson.':hosted?'Record or upload a 1–60 second clip for spoken audio. Pitch only keeps your text in the student player.':'Review descriptions after changing data. Voice uses Windows speech on this computer.'}</small>
      {error&&<p role="alert">{error}</p>}
      <footer>{cue&&<button type="button" className="danger" disabled={busy} onClick={()=>confirm?replace(lesson.cues.filter(c=>c!==cue)):setConfirm(true)}><Trash2/>{confirm?'Confirm removal':'Remove'}</button>}
      <button className="blue" disabled={busy||capturing}>{busy?'Rendering…':'Save cue'}</button></footer>
    </form>
  </Modal>
}

function Export({lesson,mix,close}){
  const [busy,setBusy]=useState(false)
  return <Modal name="Export lesson" close={close}>
    <p>Download one file for your class. Students open it in a browser without an account or internet connection.</p>
    <div className="delivery"><span><Check/>{clock(mix.pcm.length/RATE)} audio</span><span><Check/>{mix.plan.length} graphs</span><span><Check/>{mix.plan.reduce((n,p)=>n+p.chart.points.length,0)} readings</span></div>
    <button className="choice featured" disabled={busy} onClick={async()=>{setBusy(true);try{download(await portable(lesson,mix),'text/html',safeName(lesson.title)+'.html')}finally{setBusy(false)}}}><BookOpen/><span>{busy?'Building…':'Interactive study sheet'}<small>Offline HTML · Player, tasks, data tables and notes</small></span><Download/></button>
    <small>Share the HTML as a file. The lecture, graphs and any transcript are embedded. Review content before sharing.</small>
    <button className="choice" onClick={()=>download(wav(mix.pcm),'audio/wav','lecture.wav')}><FileAudio/><span>Described audio <small>WAV · {(mix.pcm.length*2/1e6).toFixed(1)} MB · Plays offline</small></span><Download/></button>
    <button className="choice" onClick={()=>download(JSON.stringify(mix.plan.map(p=>({title:p.title,sourceSeconds:p.at,renderedSeconds:p.start/RATE,addedSeconds:p.extra/RATE,forcedPause:p.forced,quietWindow:p.quiet,description:p.text,spoken:!!p.voice,numericVoice:!!p.numbers,data:p.csv})),null,2),'application/json','timing.json')}><Table2/><span>Timing report<small>JSON · Cue timings, data and narration text</small></span><Download/></button>
    <button className="choice" onClick={()=>backup(lesson)}><FolderOpen/><span>Editable project backup<small>For instructors · Open again through Library</small></span><Download/></button>
    {mix.plan.some(p=>!p.voice)&&<small>Pitch-only cues include written descriptions in the student player. Add voice clips to hear them on the WAV.</small>}
    {mix.plan.some(p=>p.forced)&&<p role="alert">Review forced pauses. A cue with no digital silence can interrupt a word.</p>}
  </Modal>
}

function Wave({pcm,plan,seconds,seek}) {
  const bars=useMemo(()=>{
    const n=385
    return Array.from({length:n},(_,i)=>{
      let peak=0
      const start=Math.floor(i*pcm.length/n),stop=Math.floor((i+1)*pcm.length/n)
      for(let k=start;k<stop;k++) peak=Math.max(peak,Math.abs(pcm[k]))
      const p=plan.find(p=>p.start<=start&&p.end>start)
      const h=Math.max(.04,Math.min(1,Math.sqrt(peak)*1.3))
      return <rect key={i} x={i*3} y={25-25*h} width="2" height={50*h} rx="1" fill={p?(start>=p.end-p.tone.length?'#c16316':'#205bd4'):'#718199'}/>
    })
  },[pcm,plan])
  const duration=pcm.length/RATE
  return <div className="wave">
    <svg aria-hidden="true" viewBox="0 0 1155 50" preserveAspectRatio="none">{bars}</svg>
    <div className="needle" style={{left:seconds/duration*100+'%'}}/>
    <input aria-label="Seek lecture" aria-valuetext={clock(seconds)+' of '+clock(duration)} className="invisible" min="0" max={duration} step=".1" type="range" value={seconds} onChange={e=>seek(+e.target.value)}/>
  </div>
}
const empty=[]
function Workspace({lesson,load,restore,status,issue,saving}) {
  const [draft,setDraft]=useState(null)
  const [index,setIndex]=useState(0),[modal,setModal]=useState(null)
  const [original,setOriginal]=useState(false),[seconds,setSeconds]=useState(0),[playing,setPlaying]=useState(false),[speed,setSpeed]=useState(1)
  const [comparison,setComparison]=useState(null),[result,setResult]=useState('')
  const [preview,setPreview]=useState(null),[error,setError]=useState('')
  const mix=useMemo(()=>render(lesson.source,lesson.cues),[lesson])
  const plan=original?empty:mix.plan, pcm=original?lesson.source:mix.pcm
  const duration=pcm.length/RATE, cue=lesson.cues[index]
  const audio=useRef(), context=useRef(), oneShot=useRef(), frame=useRef()
  function stopPreview(){
    if(oneShot.current){oneShot.current.onended=null;oneShot.current.stop();oneShot.current=null}
    cancelAnimationFrame(frame.current)
    setPreview(null);setComparison(null)
  }
  function stop(){stopPreview();audio.current?.pause()}
  function open(name){stop();setModal(name)}
  function close(){setModal(null);setDraft(null)}
  function seek(t) {
    stopPreview()
    const target=Math.max(0,Math.min(duration,t))
    audio.current.currentTime=target
    setSeconds(target)
    let i=mix.plan.findLastIndex(p=>(original?p.at:p.start/RATE)<=target+.001)
    setIndex(Math.max(0,i))
  }
  function play(){
    stopPreview()
    if(!audio.current.paused)audio.current.pause()
    else audio.current.play().catch(e=>{if(e.name!=='AbortError')setError('Playback failed. Reload the lesson and try again.')})
  }
  function jump(i){
    if(!cue)return
    seek(original?mix.plan[i].at:mix.plan[i].start/RATE)
    setIndex(i)
  }
  useEffect(()=>{
    const player=audio.current
    const url=URL.createObjectURL(new Blob([wav(pcm)],{type:'audio/wav'}))
    player.src=url
    player.playbackRate=speed
    player.currentTime=seconds
    return ()=>{player.pause();URL.revokeObjectURL(url)}
  },[pcm])
  useEffect(()=>()=>{stopPreview();context.current?.close()},[])
  useEffect(()=>{
    if(!playing)return
    let frame
    const step=()=>{
      const t=audio.current.currentTime
      setSeconds(t)
      const i=mix.plan.findLastIndex(p=>(original?p.at:p.start/RATE)<=t)
      if(i>=0)setIndex(i)
      frame=requestAnimationFrame(step)
    }
    step()
    return ()=>cancelAnimationFrame(frame)
  },[playing,mix,original])
  function compare(kind) {
    if(comparison===kind){stop();return}
    const from=Math.max(0,active.offset-Math.floor(4.5*RATE))
    const source=lesson.source.slice(from,active.offset)
    const clip=kind==='plain'?source:mix.pcm.slice(active.start-source.length,active.end)
    setResult('')
    hear(clip,false,kind)
  }
  function hear(buffer,full=false,kind=null) {
    stop()
    const c=context.current??=new AudioContext()
    c.resume()
    const data=c.createBuffer(1,buffer.length,RATE)
    data.copyToChannel(buffer,0)
    const node=oneShot.current=c.createBufferSource()
    node.buffer=data;node.connect(c.destination)
    const start=c.currentTime
    setComparison(kind)
    node.onended=()=>{
      oneShot.current=null;cancelAnimationFrame(frame.current);setPreview(null);setComparison(null)
      if(kind==='plain')setResult('The instructor points to a graph. When is the star dimmest?')
      if(kind==='described')setResult('At hour 6, brightness falls to 98% and then recovers.')
    }
    node.start()
    if(kind==='described'){
      const tone=cue.tone.length/RATE
      function update(){
        const left=data.duration-(c.currentTime-start)
        if(left<=tone)setPreview(Math.min(1,1-left/tone))
        frame.current=requestAnimationFrame(update)
      }
      update()
    }else if(full) {
      function update(){setPreview(Math.min(1,(c.currentTime-start)/data.duration));frame.current=requestAnimationFrame(update)}
      update()
    }
  }
  function replace(cues,selected) {
    stop()
    const next={...lesson,cues}
    const plan=render(next.source,cues).plan
    const i=Math.max(0,cues.indexOf(selected))
    setIndex(i);setOriginal(false);setSeconds((plan[i]?.start??0)/RATE)
    load(next)
    close()
  }
  function mode(value) {
    if(value===original)return
    stop()
    setSeconds(mapPosition(seconds,mix.plan,value))
    setOriginal(value)
  }
  const active=mix.plan[index]
  const t=seconds*RATE
  const progress=preview??(!original&&active&&t>=active.end-active.tone.length&&t<active.end?1-(active.end-t)/active.tone.length:null)
  const saved=mix.plan.reduce((n,p)=>n+p.audio.length-p.extra,0)/RATE
  const intro=lesson.sample&&!lesson.id
  const kickoff=lesson.sample&&index===0&&cue?.file==='transit'&&cue?.at===clips[0].at&&cue?.text===clips[0].text&&!cue?.recorded&&!cue?.numbers&&!!cue?.voice
  const cameraApply=({csv,title,text})=>{
    if(lesson.cues.length>=20){setError('This lecture already has 20 graphs. Remove one before adding a slide.');return}
    setDraft({csv,title,text});open('add')
  }
  const tools=(<nav><button className="bare" onClick={()=>open('help')} aria-label="How it works"><HelpCircle/><span>How it works</span></button>
        <button disabled={!cue} onClick={()=>open('preview')}><Headphones/>Student preview</button>
        <button className="blue" disabled={!cue} onClick={()=>open('export')}><Download/>Export</button></nav>)
  const sourceTime=original?seconds:mapPosition(seconds,mix.plan,true)
  return <>
    {kickoff&&<a className="skip" href="#compare">Skip to With Plotline</a>}
    {lesson.sample&&<a className="skip" href="#kepler-lab">Skip to NASA data</a>}
    <a className="skip" href="#slide-reader">Skip to slide reader</a>
    <audio ref={audio} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>{setPlaying(false);setSeconds(duration)}}/>
    <header className="top"><div>
      <div className="logo"><img alt="" src={import.meta.env.BASE_URL+'mark.svg'}/>Plotline</div>
      <div className="projectnav">
        <button className="bare" onClick={()=>open('library')} disabled={saving}><LibraryBig/>Library</button>
        <button className="start" onClick={()=>open('new')} disabled={saving}><Plus/>New lecture</button>
      </div>
      <div className="studio-tools-top">{tools}</div>
    </div></header>
    <main>
      <div className={intro?"title intro":"title"}>
        <div className="subject">
          <div className="metadata"><div className="eyebrow"><MonitorPlay/>{lesson.sample?'SAMPLE LECTURE':'LECTURE STUDIO'}</div>
          {intro?<a className="judge" href="./judge.html">Judge guide <span aria-hidden="true">→</span></a>:<span className="saving" role="status">{lesson.id&&!issue&&<HardDrive/>}{status}</span>}</div>
          <div className="rename"><h1>{intro?"Hear the missing graph":lesson.title}</h1><button disabled={saving} className="bare" aria-label="Edit lesson details" title="Rename, add an assignment or include a transcript" onClick={()=>open('details')}><Pencil/></button></div>
          {intro&&<p className="intro-line">A blind student hears “See that dip?” in a recording. {kickoff?'Choose Play with Plotline to hear the curve and its values.':'Plotline adds pitch and spoken values to the recording.'}</p>}
        </div>
        <div className="mode-tools">
          {lesson.sample&&<button className="lab-launch" id="kepler-lab" onClick={()=>open('lab')}><TelescopeIcon/>Try NASA data</button>}
          <div className="slide-import" id="slide-reader" tabIndex="-1" onClickCapture={stop}><ChartCamera label="Read a slide" onApply={cameraApply}/></div>
</div>
      </div>
      {issue&&<div role="alert" className="save-issue">{issue}
        <div className="tools"><button onClick={()=>backup(lesson)}>Download backup</button><button onClick={()=>load(copyProject(lesson),true)}>Retry as a copy</button></div>
      </div>}
      {error&&<p role="alert">{error}</p>}
      <div className={'desk '+(kickoff?'showcase':'')}>
        <Plot key={index+'-'+cue?.csv} sample={!!cue?.file||cue?.csv===keplerCSV} cue={cue} number={index} progress={progress} preview={preview!==null&&!comparison}
          opening={kickoff}
          compareControls={kickoff&&<div className="comparison" role="group" aria-labelledby="question">
            <p id="question">When does the star get dimmest?</p>
            <div className="comparison-buttons">
              <button id="compare" className="described" aria-pressed={comparison==='described'} onClick={()=>compare('described')}>
                {comparison==='described'?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}
                {comparison==='described'?'Stop':'Play with Plotline'} <span>10s</span></button>
              <button className="lecture-only" aria-pressed={comparison==='plain'} onClick={()=>compare('plain')}>
                {comparison==='plain'?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}
                {comparison==='plain'?'Stop':'Lecture only'} <span>4s</span></button>
            </div>
            <span className="sr-only" role="status">{result}</span>
          </div>}
          hear={()=>preview===null?hear(cue.tone,true):stopPreview()} table={()=>open('table')} pointTone={hear}/>
        <section className="panel cues">
          <header><h2>Graph cues <span className="count">{lesson.cues.length}</span></h2><button className="link" onClick={()=>open('add')} disabled={lesson.cues.length>=20||saving}><Plus/>Add cue</button></header>

          {!cue&&<div className="getting-started"><AudioLines/><h3>Add your first graph</h3><p>Seek to the right moment and read a slide, paste two columns from your spreadsheet or load a CSV.</p><button className="blue" onClick={()=>open('add')}><Plus/>Add first graph</button></div>}
          <div className="list">
            {mix.plan.map((p,i)=><div className={'row '+(i===index?'current':'')} key={i}>
              <button aria-current={i===index?'true':undefined} className="jump" onClick={()=>jump(i)}>
                <span className="mini"><svg viewBox="0 0 44 26" aria-hidden="true"><polyline fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" points={p.chart.points.map(pt=>[2+40*pt.u,23-20*pt.v].join(',')).join(' ')}/></svg></span>
                <span className="cue-info">{p.title}<small><span>{clock(original?p.at:p.start/RATE)}</span> · {p.forced?'Forced pause':p.extra?'Adds '+time(p.extra/RATE)+'s':'Fits in pause'}</small></span>
              </button>
              <button className="bare edit" disabled={saving} aria-label={'Edit '+p.title} onClick={()=>{jump(i);open('edit')}}><Pencil/></button>
            </div>)}
          </div>
          {cue&&<div className="summary">{kickoff?<><span><Headphones/>Listen for the dip</span><p>{result||'The instructor points to a graph. For a blind student following by ear, Plotline reads the low point and plays the curve as sound.'}</p></>:<><span><Volume2/>{cue.numbers?'Spoken coordinates':cue.voice?'Spoken description':'Written description'}</span><p>{cue.text}</p></>}{cue.csv===keplerCSV&&<small>NASA Kepler / STScI MAST · Hours since first observation</small>}
          {active.quiet&&<small>Quiet audio found. Check the pause for a split word.</small>}
          {active.forced&&<small role="alert">No silence found. Listen for a split word and adjust the start time.</small>}</div>}

        </section>
        <div className="studio-tools-mobile">{tools}</div>
        <section className="panel player" aria-label="Playback">
          <div className="transport">
        <div className="switcher" role="group" aria-label="Listening mode">
          <button aria-pressed={original} onClick={()=>mode(true)}>Original</button>
          <button aria-pressed={!original} onClick={()=>mode(false)}><AudioLines/>Described</button>
        </div>
            <div className="buttons">
              <button className="bare" onClick={()=>jump(index-1)} disabled={!index} aria-label="Previous graph"><SkipBack fill="currentColor"/></button>
              <button className="play blue" onClick={play} aria-label={playing?'Pause lecture':'Play lecture'}>{playing?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}</button>
              <button className="bare" onClick={()=>jump(index+1)} disabled={index>=mix.plan.length-1} aria-label="Next graph"><SkipForward fill="currentColor"/></button>
            </div>
            <div className="stamp">{clock(seconds)} <span>/ {clock(duration)}</span></div>
            <label className="speed"><select aria-label="Playback speed" value={speed} onChange={e=>{setSpeed(+e.target.value);audio.current.playbackRate=+e.target.value}}>{[.75,1,1.25,1.5,2].map(n=><option key={n} value={n}>{n}×</option>)}</select></label>
            <div className="legend"><span>Lecture</span>{!original&&<><span>Description</span><span>Graph tone</span></>}</div>
          </div>
          <Wave pcm={pcm} plan={plan} seconds={seconds} seek={seek}/>
          <div className="timecodes">{Array.from({length:6},(_,i)=><span key={i}>{clock(i*duration/5)}</span>)}</div>
        </section>
      </div>
      {cue&&<div className="foot"><span><Clock3/> {time(saved)}s of silence reused · {time(mix.added/RATE)}s added</span>
        <button className="link" onClick={()=>open('report')}>View timing <ArrowRight/></button>
      </div>}
      <section className="handoff" aria-label="Prepare for class">
        <button disabled={saving} onClick={()=>open('details')}><FilePenLine/><span>Assignment & transcript<small>{lesson.instructions?'Edit your directions':'Add instructions for your class'}</small></span></button>

        <button onClick={()=>backup(lesson)}><Download/><span>Back up project<small>Keep an editable copy with audio</small></span></button>
      </section>
    </main>
    {modal==='library'&&<Library lesson={lesson} status={status} close={close} load={load} restore={restore} newLecture={()=>open('new')}/>}
    {modal==='details'&&<Details lesson={lesson} save={load} close={close}/>}
    {modal==='lab'&&<Telescope close={close}/>}
    {modal==='preview'&&<Preview lesson={lesson} mix={mix} close={close}/>}
    {modal==='new'&&<NewLecture close={close} load={item=>{load(item,true);close()}} restore={restore}/>}
    {(modal==='edit'||modal==='add')&&<Edit close={close} lesson={lesson} draft={draft} at={Math.floor(sourceTime*10)/10} cue={modal==='edit'?cue:null} replace={replace}/>}
    {modal==='export'&&<Export close={close} lesson={lesson} mix={mix}/>}
    {modal==='table'&&<Modal name={cue.title} close={close}><p>Higher notes represent higher values within this graph. Select a point to hear it.</p>
      <table><thead><tr><th>{cue.chart.xLabel}</th><th>{cue.chart.yLabel}</th><th>Audio</th></tr></thead><tbody>{cue.chart.points.map(p=><tr key={p.x}><td>{p.x}</td><td>{p.y}</td><td><button aria-label={'Hear point '+p.x+', '+p.y} onClick={()=>hearPoint(p,hear)}><Volume2/></button></td></tr>)}</tbody></table></Modal>}
    {modal==='report'&&<Modal name="Cue timing" close={close}>
      <p>Pausing for every graph would add {time(saved+mix.added/RATE)} seconds. Using digital silence first adds {time(mix.added/RATE)} seconds.</p>
      {mix.plan.map(p=><section key={p.at}><h3>{p.title}</h3><p>Requested at {p.at}s · Placed at {time(p.offset/RATE)}s in the original · Starts at {time(p.start/RATE)}s in the export</p><p>{time((p.audio.length-p.extra)/RATE)}s reused · {time(p.extra/RATE)}s added{p.forced?' · Forced pause, review for split words.':p.quiet?' · Inserted during low-level audio. Review the pause.':''}</p></section>)}
    </Modal>}
    {modal==='help'&&<Modal name="How Plotline works" close={close}>
      <p>Plotline puts graphs into lecture audio for blind and low-vision students. Try Play with Plotline and Lecture only in the sample, or choose Read a slide to explore a curve from a photo.</p>
      <h3>Explore a graph</h3><p>Select a cue and choose Hear graph. Pitch follows the line from left to right, with a separate scale for each graph. Tab to the graph and use the arrow keys for exact points. The list button opens its data table.</p>
      <h3>Make a lesson</h3><p>Open a recording, seek to the graph, and add a cue. Upload two columns of numeric data, review the description, and save. Add up to 20 graphs.</p>
      <p>Plotline looks for digital silence starting within six seconds of a cue. If none fits, it adds time. When no digital silence is available, it looks for a quiet moment or pauses at your exact cue. Review forced pauses for split words. Check the Student preview and export a self-contained HTML lesson or WAV. Saved changes persist in this browser profile. Library lets you back up or restore projects.</p>
      <small>The starter graphs are synthetic. The optional Kepler preset uses NASA observations from STScI MAST. All sample voices are synthetic. {hosted?'In the static editor, add spoken narration by recording or choosing an audio clip.':'Local narration sends only description text to the server on this computer.'}</small>
    </Modal>}
  </>
}
function hearPoint(p,hear){hear(trace([{u:0,v:p.v},{u:1,v:p.v}],.4))}

function App(){
  const [lesson,setLesson]=useState(null),[key,setKey]=useState(0),[failed,setFailed]=useState(false)
  const [issue,setIssue]=useState(''),[saving,setSaving]=useState(false)
  const savingRef=useRef(false)
  function show(item,reset=true) {
    if(reset)setKey(k=>k+1)
    setLesson(item)
    setIssue('')
    setFailed(false)
  }
  function leave(){
    return !issue||window.confirm('Your latest changes have not been saved. Leave without a backup?')
  }
  async function load(item,reset=false,write=true){
    if(savingRef.current)return
    if(reset&&item.source!==lesson?.source&&!leave())return
    show(item,reset)
    if(!write){remember(item.id);return}
    savingRef.current=true;setSaving(true)
    try{
      const saved=await saveProject(item)
      setLesson(saved);remember(saved.id)
    }catch(e){
      setIssue(e.message+' This version has not been saved.')
    }finally{savingRef.current=false;setSaving(false)}
  }
  async function restore(){
    if(!leave())return
    try{
      const fresh=await example()
      remember(null)
      show(fresh)
    }catch{setFailed(true)}
  }
  useEffect(()=>{
    const last=current()
    if(last)readProject(last).then(item=>show(item)).catch(restore)
    else restore()
  },[])
  useEffect(()=>{
    if(!issue&&!saving)return
    const guard=e=>{e.preventDefault();e.returnValue=''}
    window.addEventListener('beforeunload',guard)
    return ()=>window.removeEventListener('beforeunload',guard)
  },[issue,saving])
  const status=issue?'Backup needed':saving?'Saving…':lesson?.id?'Saved in this browser':'Edit to save a copy'
  if(failed)return <main><h1>Couldn’t load the sample lecture</h1><button onClick={restore}>Try again</button></main>
  return lesson?<Workspace key={key} lesson={lesson} load={load} restore={restore} saving={saving} issue={issue} status={status}/>:<main role="status">Loading lecture…</main>
}
createRoot(document.getElementById('root')).render(<App/>)
