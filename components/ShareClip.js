import {useEffect,useRef,useState} from 'react'
import {Download,Share,Link2,X} from 'lucide-react'

// Fetch on demand. The second tap stays inside a fresh user activation on iOS.
export default function ShareClip({record}){
  const dialog=useRef(null)
  const [open,setOpen]=useState(false)
  const [media,setMedia]=useState(null)
  const [notice,setNotice]=useState('')
  const {clip,share,url,preview}=record
  const name='SUZU-'+clip.split('/').at(-1)
  useEffect(()=>{
    if(!open)return
    const controller=new AbortController()
    const {signal}=controller
    async function prepare(){
      try{
        const response=await fetch(clip,{signal})
        if(!response.ok||!response.headers.get('content-type')?.includes('video/mp4'))throw Error()
        const blob=await response.blob()
        if(signal.aborted)return
        const file=new File([blob],name,{type:'video/mp4'})
        const native=!!(navigator.share&&navigator.canShare?.({files:[file]}))
        const src=URL.createObjectURL(blob)
        signal.addEventListener('abort',()=>URL.revokeObjectURL(src),{once:true})
        setMedia({src,file,native})
      }catch{
        if(!signal.aborted)setNotice('Preview unavailable. You can still open the clip or copy the link.')
      }
    }
    prepare()
    return ()=>controller.abort()
  },[open,clip,name])

  async function send(){
    try{
      // Several share targets reject mixed URL/file payloads. The film carries the domain.
      await navigator.share({files:[media.file]})
    }catch(e){
      if(e.name!=='AbortError')setNotice('Save the clip, then attach it in your messaging app.')
    }
  }
  async function copy(){
    try{await navigator.clipboard.writeText(url);setNotice('Link copied.')}
    catch{setNotice(url)}
  }
  function show(){
    setNotice('');setMedia(null);setOpen(true);dialog.current.showModal()
  }
  return <>
    <button className="clip-open" type="button" onClick={show} aria-haspopup="dialog"><Share size={16}/>Share clip</button>
    <dialog ref={dialog} className="clip-window" aria-labelledby="clip-title"
      onClose={()=>{setOpen(false);setMedia(null)}} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
      {open&&<div>
        <header><h2 id="clip-title">{preview}</h2><button type="button" aria-label="Close sharing" onClick={()=>dialog.current.close()}><X/></button></header>
        <video key={media?.src} width="960" height="504" src={media?.src} controls={!!media} poster={share} muted playsInline/>
        <p>{media?.native?'Send the four-second video in Messages or WhatsApp, or copy the page link.':'Save the four-second video to attach in a message, or copy the page link.'}</p>
        <div className="clip-actions">
          {media?.native&&<button type="button" onClick={send}><Share/>Send video</button>}
          <a href={media?.src||clip} download={name}><Download/>Save video</a>
          <button type="button" onClick={copy}><Link2/>Copy link</button>
        </div>
        <small role="status">{notice||(!media?'Preparing video…':'')}</small>
      </div>}
    </dialog>
  </>
}
