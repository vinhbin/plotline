import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
const run=promisify(execFile)

// Fixed command. The narration is plain text passed through the environment.
const command = `
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
$s=New-Object System.Speech.Synthesis.SpeechSynthesizer
$gender=[System.Speech.Synthesis.VoiceGender]::$($env:PLOT_VOICE)
$s.SelectVoiceByHints($gender)
$m=New-Object IO.MemoryStream
$fmt=New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(22050, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,[System.Speech.AudioFormat.AudioChannel]::Mono)
$s.SetOutputToAudioStream($m,$fmt)
$s.Speak($env:PLOT_TEXT)
$s.SetOutputToNull()
[Console]::OpenStandardOutput().Write($m.ToArray(),0,$m.Length)
$s.Dispose()
`
export async function voice(text,male=false) {
  if(process.platform!=='win32') throw Error('Local voice needs Windows.')
  const {stdout}=await run('powershell.exe',['-NoProfile','-NonInteractive','-Command',command],{
    encoding:'buffer',timeout:15000,maxBuffer:4e6,windowsHide:true,
    env:{...process.env,PLOT_VOICE:male?'Male':'Female',PLOT_TEXT:text}
  })
  const raw=new Int16Array(stdout.buffer,stdout.byteOffset,stdout.length/2)
  let length=raw.length
  while(length>0 && raw[length-1]===0) length--
  if (length<100) throw Error('Speech synthesis returned no sound.')
  return Float32Array.from(raw.subarray(0,length),v=>v/32768)
}
