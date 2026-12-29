import {useEffect,useState} from 'react'
import {Download,Printer,RotateCcw,Share2} from 'lucide-react'
import {visitPdf} from './visitPdf.mjs'
import s from './Planner.module.css'

const filename='SUZU-Visit-Guide.pdf'
export default function GuideActions({track,items,edit,reset}){
 const [pdf,set]=useState(null)
 const [note,say]=useState('')
 useEffect(()=>{
  const blob=visitPdf(track,items)
  const url=URL.createObjectURL(blob)
  let file
  try{
   const candidate=new File([blob],filename,{type:blob.type})
   if(navigator.share && navigator.canShare?.({files:[candidate]})) file=candidate
  }catch{ /* The direct links also work without native file sharing. */ }
  set({file,url})
  return ()=>URL.revokeObjectURL(url)
 },[track,items])
 async function share(){
  try{await navigator.share({files:[pdf.file]});say('')}
  catch(error){if(error.name!=='AbortError')say('Sharing is unavailable here. Try Open PDF or Save PDF.')}
 }
 function print(){
  say('If the print dialog doesn’t appear, open the PDF and print from its viewer.')
  try{window.print()}catch{ /* Keep the links available in embedded browsers. */ }
 }
 return <>
  <div className={s.tools}>
   {pdf&&<>
    <a className={s.cta} download={filename} href={pdf.url}><Download/>Save PDF</a>
    <a href={pdf.url} target="_blank" rel="noopener noreferrer">Open PDF ↗</a>
    {pdf.file&&<button onClick={share}><Share2/>Share PDF</button>}
   </>}
   <button onClick={print}><Printer/>Print</button>
   <button onClick={edit}>Edit choices</button>
   <button onClick={reset}><RotateCcw/>Reset</button>
  </div>
  <small role="status">{note||(pdf?.file?'On iPhone, tap Share PDF and choose Save to Files.':'If the download doesn’t start, choose Open PDF and save from the viewer.')}</small>
 </>
}
