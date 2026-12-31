import {useRef, useEffect, useState} from 'react'
import Link from 'next/link'
import {ArrowDown, ArrowUpRight, Box, ChevronLeft, ChevronRight, Plus, X} from 'lucide-react'
import {interior, pictures, stops} from '../data/visit'
import {rooms} from '../data/rooms'
import {RoomFilm} from './RoomFilm'
import {JoinLink} from './Opening'
import {MotionToggle} from './MotionPreference'
import {mountVisit} from './visitMotion'

const homePhoto = src => src.replace(/^(\/suzu\/interiors\/Suzu_(?:Arrival|Conservatory|Corridor|Treatment))\.jpg$/, '$1.webp')
const Logo = () => <img width="162" height="76" alt="Suzu Longevity and Wellness" src="/suzu/suzu-lockup-light.svg"/>
const Wave = () => <span aria-hidden className="vu"><b/><b/><b/><b/><b/></span>
const Play = () => <svg aria-hidden viewBox="0 0 24 24"><path d="M6.5 4 20 12 6.5 20Z" fill="currentColor"/></svg>
const ordinal = x => String(x).padStart(2,'0')

function Mast(){
  const [open,menu]=useState(false)
  const head=useRef(null)
  useEffect(()=>{
    if(!open)return
    const close=e=>{if(!head.current?.contains(e.target)||e.key==='Escape')menu(false)}
    document.addEventListener('pointerdown',close)
    document.addEventListener('keydown',close)
    return ()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',close)}
  },[open])
  return <header id="mast" ref={head} className={open?'open':''}>
    <a className="brand" href="#top" aria-label="Suzu Health home" onClick={()=>menu(false)}><Logo/></a>
    <nav id="nav" aria-label="Main" onClick={()=>menu(false)}>
      <a href="#visit">Your visit</a><Link href="/services/">Services</Link><Link href="/digital/">App &amp; portal</Link><Link href="/visit/">The space</Link><Link href="/questions/">Questions</Link>
    </nav>
    <div className="actions">
      <MotionToggle/>
      <Link href="/tour/" className="topTour" prefetch={false}><Box/>Explore in 3D</Link>
      <button className="menu" aria-expanded={open} aria-controls="nav" aria-label={open?'Close menu':'Open menu'} onClick={()=>menu(!open)}><i/><i/></button>
    </div>
  </header>
}

function Opening(){
  const [picture,setPicture]=useState(0)
  const touch=useRef(null)
  const advance=delta=>setPicture(i=>(i+delta+pictures.length)%pictures.length)
  const [id,label,alt]=pictures[picture]
  function swipe(e){
    const origin=touch.current, end=e.changedTouches[0]
    touch.current=null
    if(!origin||e.touches.length)return
    const dx=end.clientX-origin.clientX
    if(Math.abs(dx)>45 && Math.abs(dx)>1.5*Math.abs(end.clientY-origin.clientY)) advance(dx<0?1:-1)
  }
  return <div id="hero" onTouchStart={e=>{touch.current=e.touches.length===1?e.touches[0]:null}} onTouchEnd={swipe}
    onKeyDown={e=>{if(!e.altKey && ['ArrowLeft','ArrowRight'].includes(e.key))advance(e.key==='ArrowLeft'?-1:1)}}>
    <div className="garden-scene" data-photo={id}>
      <img key={id} fetchPriority="high" src={id==='Conservatory'?'/suzu/motion/garden.webp':homePhoto(interior(id))} alt={alt}/>
      <RoomFilm room="garden"/>
    </div>
    <div className="garden-copy">
      <div className="garden-place"><span className="label">Tulsa, OK · Opening summer 2027</span></div>
      <h1>A quiet<br/><i>arrival.</i></h1>
      <p>At Suzu Health, you’ll find skin consultations, preventive visits and adult migraine care in one quiet place.</p>
      <div className="links">
        <JoinLink className="primary hero-join">Join the waitlist <ArrowUpRight/></JoinLink>
        <button className="watch"><Play/><span>Play with music</span></button>
        <button type="button" className="listen" aria-label="Music only" aria-pressed="false"><Wave/><span>Music only</span></button>
        <Link className="textlink" href="/services/">Our services</Link>
      </div>
    </div>
    <div className="scene-foot">
      <div className="scene-name"><span className="fig">{ordinal(picture+1)}</span><span className="meter"><i style={{transform:'translateX('+picture*100+'%)'}}/></span><span className="fig">04</span><span id="sceneCaption" aria-live="polite">{label}</span></div>
      <a className="enter-room" href="#visit"><ArrowDown/><span>Scroll to begin</span></a>
      <div className="duo">
        <button aria-label="Previous room image" onClick={()=>advance(-1)}><ChevronLeft/></button>
        <button aria-label="Next room image" onClick={()=>advance(1)}><ChevronRight/></button>
      </div>
    </div>
  </div>
}

function Details({step}){
  const page='/visit/'+rooms.find(room=>room.key===step.key).slug+'/'
  const dialog=useRef(null)
  const id='details-'+step.key
  return <>
    <Link href={page} prefetch={false} className="room-details">{step.key==='scan'?'Explore the pod':'Visit details'} <ArrowUpRight size={17}/></Link>
    <button className="brief-entry" aria-label={'Quick view of '+step.name} title="Quick view" aria-haspopup="dialog" aria-controls={id} onClick={()=>dialog.current.showModal()}><Plus/></button>
    <dialog ref={dialog} id={id} aria-labelledby={id+'-title'} className="room-dialog"
      onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
      <div>
        <button className="dismiss" aria-label="Close details" onClick={()=>dialog.current.close()}><X/></button>
        <span className="label">A sample visit</span>
        <h3 id={id+'-title'}>{step.name}</h3>
        {step.details.map(([title,text])=><section key={title}><h4>{title}</h4><p>{text}</p></section>)}
        <Link prefetch={false} className="room-details" href={page}>Visit details <ArrowUpRight/></Link>
        <Link prefetch={false} className="room-link" href={'/tour/?room='+step.key}><Box/>See this room in 3D <ArrowUpRight/></Link>
      </div>
    </dialog>
  </>
}

export default function Conservatory(){
  const root=useRef(null)
  useEffect(()=>mountVisit(root.current),[])
  return <div ref={root} className="conservatory">
    <Mast/>
    <section className="journey" aria-label="A sample visit to Suzu" style={{'--length':stops.length+.36}}>
      <div className="first-room" id="visit"/>
      <div className="stage">
        <Opening/>
        <div className="visit-images">
          {stops.map(s=><div key={s.key} className="still" data-room={s.key} style={{'--focal':s.focal+'%'}} hidden>
            <img decoding="async" fetchPriority="low" src={homePhoto(s.photo)} alt={s.alt}/>
            {s.key==='garden'&&<RoomFilm room="garden"/>}
            {s.key==='scan'&&<>
              <RoomFilm room="scan"/>
              <div className="door-title" aria-hidden="true">
                <span className="label">The imaging suite</span>
                <div>In <i>private.</i></div>
              </div>
            </>}
            {s.key==='energy'&&<div className="suite-arch"><RoomFilm room="energy"/></div>}
            {s.key==='skin'&&<div className="photo-light"/>}
            {s.key==='energy'&&<div className="cleansing"><img src="/suzu/visit/facial.webp" alt="A clinician gently cleansing a patient’s cheek."/></div>}
          </div>)}
          <div className="portals" aria-hidden hidden><div/><div/></div>
        </div>
        <div className="visit-caption">
          {stops.map((s,i)=><div className="chapter" data-stop={s.key} key={s.key} hidden>
            <div className="chapter-index"><span>{ordinal(i+1)} &nbsp;/&nbsp; {ordinal(stops.length)}</span><em/>{s.name}</div>
            <h2>{s.title+" "}<i>{s.accent}</i></h2>
            <p>{s.copy}</p>
            <div className="more-links"><Details step={s}/>{i===stops.length-1&&<a href="#care">Explore care <ArrowDown/></a>}</div>
          </div>)}
        </div>
        <div className="visit-controls">
          <div className="visit-head">
            <a href="#top" className="brand" aria-label="Back to Suzu home"><Logo/></a>
            <div className="visit-top-actions"><MotionToggle/><button className="sound-switch" aria-label="Spa music" aria-pressed="false"><Wave/><span>Music off</span></button>
              <a className="to-care" href="#care">Skip visit <ArrowDown/></a></div>
          </div>
          <div className="director">
            <div className="play-row"><button className="play-toggle"><Play/><span>Play visit</span></button><span className="running-time"/></div>
            <div className="route" role="group" aria-label="Go to a room">
              {stops.map(s=><button key={s.key} aria-label={'Go to '+s.name}><i/><span>{s.name}</span></button>)}
            </div>
            <div className="visit-arrows duo"><button aria-label="Previous stop"><ChevronLeft/></button><button aria-label="Next stop"><ChevronRight/></button></div>
          </div>
        </div>
      </div>
    </section>
    <button className="sound-switch sound-dock" aria-label="Turn off spa music" hidden><Wave/><span>Music on</span></button>
    <div className="sound-notice" role="status"/>
  </div>
}
