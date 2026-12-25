import {useEffect,useSyncExternalStore} from 'react'
import {Pause,Play,Volume1,Volume2} from 'lucide-react'
import {garden} from './gardenPlayer'

const useMusic=()=>useSyncExternalStore(garden.subscribe,garden.snapshot,garden.serverSnapshot)
const active=s=>s==='playing'||s==='loading'

export function GardenAudio(){
  useEffect(garden.mount,[])
  return null
}

export function MusicToggle({className=''}){
  const {status}=useMusic()
  const label={loading:'Loading…',playing:'Music on',off:'Music off',error:'Retry music'}[status]
  return <button type="button" className={('su-music '+className).trim()}
    onClick={garden.toggle} aria-label="Spa music" title={label} aria-pressed={active(status)} data-sound={status}>
    <svg viewBox="0 0 22 22" width="22" height="22" aria-hidden="true">
      {status==='error'?<path d="M11 3v10m0 5v.1"/>:[6,12,18,12,6].map((height,i)=>
        <path key={i} d={'M'+(3+i*4)+' '+(11-height/2)+'v'+height}/>
      )}
    </svg>
    <span aria-live="polite">{label}</span>
  </button>
}

export function Listening(){
  const {status,volume}=useMusic()
  const on=active(status)
  return <section className="su-listen" id="still-garden" aria-labelledby="listen-title">
    <div>
      <span className="rd-caption">Optional music</span>
      <h2 id="listen-title">Still <i>Garden</i></h2>
      <p>Soft piano and strings. Start low, or choose silence if sound feels uncomfortable.</p>
    </div>
    <div className="su-sound-controls">
      <button type="button" onClick={garden.toggle} aria-pressed={on} aria-label="Play Still Garden">
        {on?<Pause/>:<Play/>}<span aria-live="polite">{{off:'Listen',loading:'Cancel',playing:'Pause',error:'Retry'}[status]}</span>
      </button>
      <label>{volume>55?<Volume2/>:<Volume1/>}
        <input type="range" aria-label="Music volume" aria-valuetext={volume+' percent'} value={volume}
          min="0" max="100" onChange={e=>garden.volume(e.target.valueAsNumber)}/>
        <span>{volume}%</span>
      </label>
    </div>
  </section>
}
