import {useEffect, useRef, useState} from 'react'
import {useRouter} from 'next/router'

// One media element stays mounted across client-side navigation. An initial
// visit or a full reload always starts quietly and never requests the track.
export function GardenAudio(){
  const ref=useRef(null)
  const {pathname,asPath}=useRouter()
  useEffect(()=>{
    const audio=ref.current
    audio.volume=.67
    return ()=>audio.pause()
  },[])
  useEffect(()=>{
    // The guided player handles its own visibility changes on the homepage,
    // where it pauses both motion and music together.
    if(pathname==='/')return
    const audio=ref.current
    const pause=()=>audio.pause()
    const visibility=()=>{if(document.hidden)pause()}
    if(pathname==='/tour'||pathname==='/404'||!document.querySelector('.su-music'))pause()
    document.addEventListener('visibilitychange',visibility)
    window.addEventListener('pagehide',pause)
    return ()=>{
      document.removeEventListener('visibilitychange',visibility)
      window.removeEventListener('pagehide',pause)
    }
  },[pathname,asPath])
  return <audio ref={ref} id="suzu-garden-music" className="garden-music"
    preload="none" playsInline loop src="/suzu/visit/garden.mp3"/>
}

export function MusicToggle({className=''}){
  const [playing,setPlaying]=useState(false)
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    const audio=document.getElementById('suzu-garden-music')
    const sync=()=>setPlaying(!audio.paused&&!audio.ended&&!audio.error)
    const events=['play','pause','ended','error']
    events.forEach(event=>audio.addEventListener(event,sync))
    sync()
    return ()=>events.forEach(event=>audio.removeEventListener(event,sync))
  },[])
  function toggle(){
    const audio=document.getElementById('suzu-garden-music')
    setFailed(false)
    if(!audio.paused&&!audio.error){audio.pause();return}
    if(audio.error)audio.load()
    audio.play().catch(error=>{
      if(error.name==='AbortError')return
      setPlaying(false)
      setFailed(true)
    })
  }
  return <button type="button" className={('su-music '+className).trim()}
    onClick={toggle} aria-label="Spa music" aria-pressed={playing}>
    <svg viewBox="0 0 22 22" width="22" height="22" aria-hidden="true">
      {[6,12,18,12,6].map((height,i)=>
        <path key={i} d={'M'+(3+i*4)+' '+(11-height/2)+'v'+height}/>
      )}
    </svg>
    <span aria-live="polite">{failed?'Retry music':playing?'Music on':'Music off'}</span>
  </button>
}
