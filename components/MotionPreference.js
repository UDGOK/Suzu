import {useEffect,useState} from 'react'
import {CirclePause, CirclePlay} from 'lucide-react'

// Respect system accessibility settings. The additional site preference is
// shared by the room tour and the reading pages, including client transitions.
let preference
const key='suzu:still'
export function motionPreference(){
  if(preference)return preference
  const system=matchMedia('(prefers-reduced-motion: reduce)')
  const lowData=Boolean(navigator.connection?.saveData)
  const events=new EventTarget()
  let still=false
  try{still=localStorage.getItem(key)==='true'}catch{}
  function sync(){
    document.documentElement.dataset.motion=system.matches||still||lowData?'still':'full'
    events.dispatchEvent(new Event('change'))
  }
  system.addEventListener('change',sync)
  window.addEventListener('storage',e=>{
    if(e.key===key){still=e.newValue==='true';sync()}
  })
  preference={
    get matches(){return system.matches||still||lowData},
    get system(){return system.matches||lowData},
    addEventListener:(...a)=>events.addEventListener(...a),
    removeEventListener:(...a)=>events.removeEventListener(...a),
    toggle(){
      still=!still
      try{localStorage.setItem(key,String(still))}catch{}
      sync()
    }
  }
  sync()
  return preference
}

export function MotionToggle(){
  const [mode,setMode]=useState('full')
  useEffect(()=>{
    const pref=motionPreference()
    const sync=()=>setMode(pref.system?'system':pref.matches?'still':'full')
    sync()
    pref.addEventListener('change',sync)
    return ()=>pref.removeEventListener('change',sync)
  },[])
  const paused=mode!=='full'
  const label=mode==='system'?'Motion reduced by device settings':paused?'Restore motion':'Reduce motion'
  return <button type="button" className="su-motion" aria-label={label} title={label}
    disabled={mode==='system'} onClick={()=>motionPreference().toggle()}>
    {paused?<CirclePlay aria-hidden/>:<CirclePause aria-hidden/>}
    <span>{mode==='system'?'Motion reduced':label}</span>
  </button>
}
