import {pack,unpack} from './projects'
import {RATE} from './core'

const currentKey='plotline.last.v2'
const unavailable='Local storage is unavailable. Download a project backup before leaving.'
const stale='A different tab changed or removed this project. Save a copy to keep both versions.'
let opening
function connect() {
  if(opening)return opening
  return opening=new Promise((resolve,reject)=>{
    const req=indexedDB.open('plotline-studio',1)
    req.onupgradeneeded=()=>{
      req.result.createObjectStore('index',{keyPath:'id'})
      req.result.createObjectStore('media')
    }
    req.onsuccess=()=>{req.result.onversionchange=()=>{req.result.close();opening=null};resolve(req.result)}
    req.onerror=req.onblocked=()=>reject(Error(unavailable))
  })
}

export const current=()=>{try{return localStorage.getItem(currentKey)}catch{return null}}
export function remember(id) {
  try{if(id)localStorage.setItem(currentKey,id);else localStorage.removeItem(currentKey)}catch{}
}
export async function listProjects(){
  const db=await connect()
  return new Promise((resolve,reject)=>{
    const query=db.transaction('index').objectStore('index').getAll()
    query.onsuccess=()=>resolve(query.result.sort((a,b)=>b.updated-a.updated))
    query.onerror=()=>reject(Error(unavailable))
  })
}
export async function readProject(id){
  const db=await connect()
  const [metadata,data]=await new Promise((resolve,reject)=>{
    const tx=db.transaction(['index','media'])
    const index=tx.objectStore('index').get(id)
    const blob=tx.objectStore('media').get(id)
    tx.oncomplete=()=>resolve([index.result,blob.result])
    tx.onabort=()=>reject(Error(unavailable))
  })
  if(!metadata||!data)throw Error('This lecture was removed from this browser.')
  return {...await unpack(data),id,version:metadata.version}
}

async function commit(id,version,data,entry){
  const db=await connect()
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(['index','media'],'readwrite')
    const index=tx.objectStore('index'), media=tx.objectStore('media')
    const found=index.get(id)
    let conflict=false
    found.onsuccess=()=>{
      if((found.result?.version??0)!==version){conflict=true;tx.abort();return}
      if(data){media.put(data,id);index.put(entry)}
      else {media.delete(id);index.delete(id)}
    }
    tx.oncomplete=()=>resolve()
    tx.onabort=()=>reject(Error(conflict?stale:tx.error?.name==='QuotaExceededError'
      ?'Browser storage is full. Back up this lecture, then clear space in Library.':unavailable))
  })
}
export async function saveProject(lesson) {
  const data=pack(lesson)
  const id=lesson.id||crypto.randomUUID(), version=lesson.version||0
  const entry={id,version:version+1,title:lesson.title,updated:Date.now(),size:data.size,
    duration:lesson.source.length/RATE,count:lesson.cues.length}
  await commit(id,version,data,entry)
  return {...lesson,id,version:version+1}
}
export function removeProject({id,version}){return commit(id,version)}
export function copyProject(lesson) {
  return {...lesson,id:undefined,version:0,title:(lesson.title.slice(0,88)+' (copy)')}
}
