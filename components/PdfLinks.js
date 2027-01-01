import {useState,useEffect,useRef} from 'react'
import {Download,Share2,ArrowUpRight,Printer} from 'lucide-react'
import css from './PdfLinks.module.css'

// Keep direct server links usable without the Web Share API. Private downloads
// are requested only on a tap, never prefetched or placed in persistent storage.
export default function PdfLinks({src,save=src,name,print=false}){
 const [supported,setSupported]=useState(false)
 const [file,setFile]=useState(null)
 const [busy,setBusy]=useState(false)
 const [note,say]=useState('')
 const active=useRef(null)
 useEffect(()=>{
  try{
   const sample=new File(['%PDF-1.4'],'sample.pdf',{type:'application/pdf'})
   setSupported(!!navigator.share&&!!navigator.canShare?.({files:[sample]}))
  }catch{}
  return ()=>active.current?.abort()
 },[])
 async function share(){
  if(file){
   try{await navigator.share({files:[file]});say('')}
   catch(e){
    say(e.name==='AbortError'
     ? 'Sharing canceled. Tap Prepare to share to try again.'
     : 'Open the PDF and use the share button in the viewer.')
   }
   finally{setFile(null)}
   return
  }
  const controller=new AbortController()
  active.current=controller
  setBusy(true)
  say('Preparing your PDF…')
  try{
   const res=await fetch(src,{credentials:'same-origin',cache:'no-store',signal:controller.signal})
   if(res.status===401){say('Sign in to the owner library again to open this PDF.');return}
   if(!res.ok||!res.headers.get('content-type')?.includes('application/pdf'))throw Error()
   const data=await res.blob()
   if(!(await data.slice(0,1024).text()).includes('%PDF-'))throw Error()
   const pdf=new File([data],name,{type:'application/pdf'})
   if(!navigator.canShare({files:[pdf]}))throw Error()
   if(controller.signal.aborted)return
   setFile(pdf)
   say('Tap Share PDF, then choose Save to Files on iPhone.')
  }catch(e){if(e.name!=='AbortError')say('Use Open PDF and save from the PDF viewer.')}
  finally{if(!controller.signal.aborted)setBusy(false)}
 }
 return <div className={css.row}>
   <a href={save} download={name}><Download size={16}/>Save PDF</a>
   <a href={src} target="_blank" rel="noopener noreferrer">Open PDF <ArrowUpRight size={16}/></a>
   {supported&&<button type="button" disabled={busy} onClick={share}><Share2 size={16}/>{file?'Share PDF':busy?'Preparing…':'Prepare to share'}</button>}
   {print&&<button type="button" onClick={()=>{say('If printing is unavailable, open the PDF and use the viewer’s print command.');try{window.print()}catch{}}}><Printer size={16}/>Print blank diary</button>}
   <small role="status">{note||(print?'On iPhone, open the PDF and choose Share, then Save to Files.':'')}</small>
 </div>
}
