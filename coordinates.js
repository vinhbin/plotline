import {RATE,joinAudio} from './core.js'
import {load} from './media.js'
import index from './wordIndex.json' with {type:'json'}

const small='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const tens='zero ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
function integer(n){
  if(n<20)return [small[n]]
  if(n<100)return [tens[Math.floor(n/10)],...(n%10?integer(n%10):[])]
  for(const [scale,unit] of [[1e9,'billion'],[1e6,'million'],[1000,'thousand'],[100,'hundred']]){
    if(n>=scale)return [...integer(Math.floor(n/scale)),unit,...(n%scale?integer(n%scale):[])]
  }
}
export function numberWords(value){
  const n=Math.abs(value)
  if(!Number.isFinite(value)||n>1e9||String(n).includes('e'))throw Error('These coordinates need scientific notation. Record your own description or choose pitch only.')
  const decimal=String(n).split('.')[1]
  return [...(value<0?['minus']:[]),...integer(Math.floor(n)),...(decimal?['point',...[...decimal].map(v=>small[+v])]:[])]
}
export function coordinatePhrases({lo,hi,points}){
  if(lo===hi)return [['Constant Y',...numberWords(lo)]]
  return [lo,hi].map(y=>[y===lo?'Minimum Y':'Maximum Y',...numberWords(y),'at X',...numberWords(points.find(p=>p.y===y).x)])
}
let bank
export async function speakCoordinates(chart) {
  const phrases=coordinatePhrases(chart)
  let pcm
  try {pcm=await (bank??=load('words'))}
  catch{bank=null;throw Error('Cannot load local number clips. Choose pitch only or attach your recording.')}
  const pieces=[]
  for(const phrase of phrases){
    if(pieces.length)pieces.push(new Float32Array(Math.floor(.24*RATE)))
    for(const token of phrase){
      const [i,length]=index[token]
      pieces.push(pcm.subarray(i,i+length),new Float32Array(Math.floor(.032*RATE)))
    }
  }
  const result=joinAudio(...pieces)
  if(result.length>60*RATE)throw Error('The exact readings take over 60 seconds. Choose pitch only or record a shorter description.')
  return result
}
