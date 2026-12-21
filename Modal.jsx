import React,{useEffect,useRef} from 'react'
import {X} from 'lucide-react'
export default function Modal({name,children,close,variant='',locked=false}) {
  const ref=useRef()
  useEffect(()=>{const el=ref.current;el.showModal();return ()=>el.close()},[])
  return <dialog ref={ref} className={variant} aria-labelledby="modal-title" onCancel={e=>{e.preventDefault();if(!locked)close()}}>
    <header><h2 id="modal-title">{name}</h2><button autoFocus type="button" className="bare" aria-label="Close" onClick={close} disabled={locked}><X/></button></header>
    {children}
  </dialog>
}
