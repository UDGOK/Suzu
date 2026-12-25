import {MotionToggle} from './MotionPreference'
import {useEffect, useRef, useState} from 'react'
import Head from 'next/head'
import Link from 'next/link'
import {ArrowDown, ArrowUpRight, Box, Menu, X} from 'lucide-react'
import {MusicToggle} from './Ambience'
import {bindReading} from './readingMotion'
import {RoomFilm} from './RoomFilm'

const nav=[['Your visit','/#visit'],['The rooms','/visit/'],['The care','/care/'],['Questions','/questions/']]
export const number=n=>String(n).padStart(2,'0')
export function Picture({subject,high=false}){
  return <img src={subject.photo} alt={subject.alt} fetchPriority={high?'high':'auto'}
    decoding="async" style={{objectPosition:subject.focal+'% 48%',transformOrigin:subject.focal+'% 48%'}}/>
}
// The two renderings share a fixed camera. Keep the jambs still while sliding
// the inner panels, then blend the change in light across the outer glass.
export function PodDoors(){
  return <svg className="pod-doors" viewBox="0 0 950 633.5" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <image id="pod-closed" href="/suzu/pod/closed.webp" width="950" height="633.5"/>
      <clipPath id="pod-opening"><path d="M285 96 Q475 65 665 96 V582 Q475 615 285 582Z"/></clipPath>
      <clipPath id="pod-sides"><rect width="285" height="634"/><rect x="665" width="285" height="634"/></clipPath>
      <clipPath id="pod-left"><rect width="475.2" height="634"/></clipPath>
      <clipPath id="pod-right"><rect x="474.8" width="476" height="634"/></clipPath>
    </defs>
    <g clipPath="url(#pod-opening)">
      <g transform="translate(-163 0)"><use href="#pod-closed" clipPath="url(#pod-left)"/></g>
      <g transform="translate(163 0)"><use href="#pod-closed" clipPath="url(#pod-right)"/></g>
    </g>
    <use href="#pod-closed" clipPath="url(#pod-sides)" opacity="0"/>
  </svg>
}
export function Display({text}){
  const last=text.lastIndexOf(' ')
  return last<1?text:<>{text.slice(0,last+1)}<i>{text.slice(last+1)}</i></>
}

function TopLine({area,quiet}){
  const [open,setOpen]=useState(false)
  const toggle=useRef(null)
  const bar=useRef(null)
  useEffect(()=>{
    if(!open)return
    function dismiss(e){
      if(e.key==='Escape'){setOpen(false);toggle.current?.focus()}
      if(!bar.current?.contains(e.target))setOpen(false)
    }
    document.addEventListener('pointerdown',dismiss)
    document.addEventListener('keydown',dismiss)
    document.addEventListener('focusin',dismiss)
    return ()=>{
      document.removeEventListener('pointerdown',dismiss)
      document.removeEventListener('keydown',dismiss)
      document.removeEventListener('focusin',dismiss)
    }
  },[open])
  return <header className="rd-top" ref={bar} data-open={open}>
    <div className="rd-bar">
      <Link href="/" className="rd-brand" aria-label="Suzu Health home">
        <img src="/suzu/suzu-lockup-light.svg" alt="Suzu Longevity and Wellness" width="152" height="70"/>
      </Link>
      <nav id="reading-menu" aria-label="Main">
        {nav.map(([name,to])=><Link href={to} key={to} aria-current={to==='/'+area+'/'?'location':undefined} onClick={()=>setOpen(false)}>{name}</Link>)}
      </nav>
      <div className="rd-tools">
        {!quiet&&<MotionToggle/>}<MusicToggle/>
        <button className="rd-menu" ref={toggle} aria-expanded={open} aria-label={open?'Close menu':'Open menu'} aria-controls="reading-menu" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
      </div>
    </div>
    <div className="rd-progress" aria-hidden="true"/>
  </header>
}
export function Cover({title,lead,label,cover,tour,action,actionHref='#begin',extraAction,children}){
  const room=['garden','scan','energy'].includes(cover.id)?cover.id:null
  const page=<div className="rd-cover">
    <div className="rd-view">
      <Picture subject={cover} high/>
      {room&&<RoomFilm room={room}/>}
    </div>
    <div className="rd-copy">
      <span className="rd-caption">{label}</span>
      <h1><Display text={title}/></h1>
      <p>{lead}</p>
      <div className="rd-cta">
        <a className="rd-start" href={actionHref}><ArrowDown/>{action}</a>
        {extraAction}
        {tour&&<Link prefetch={false} href={tour} className="rd-path"><Box/>See in 3D</Link>}
      </div>
    </div>
    {children}
  </div>
  return room?<div className="rd-screening" data-room={room}>{page}</div>:page
}
export function ReadingFrame({title,lead,url,area,cover,motion='doors',children}){
  const ref=useRef(null)
  useEffect(()=>bindReading(ref.current,motion),[motion,url])
  return <article ref={ref} className="reading" data-motion={motion}>
    <Head>
      <title>{title+' | Suzu Health · Tulsa'}</title>
      <meta key="description" name="description" content={lead}/>
      <meta key="theme" name="theme-color" content="#243025"/>
      <meta property="og:title" content={title+' | Suzu Health'}/>
      <meta property="og:description" content={lead}/>
      <meta property="og:image" content={'https://www.suzuhealth.com'+cover.photo}/>
      <link rel="canonical" href={'https://www.suzuhealth.com'+url}/>
      <link rel="preload" href="/title.ttf" as="font" type="font/ttf" crossOrigin="anonymous"/>
    </Head>
    <TopLine area={area} quiet={motion==='quiet'}/>
    {children}
  </article>
}
export function NextPage({entry,label}){
  return <Link className="rd-next" prefetch={false} href={entry.url}>
    <div className="rd-last-image"><Picture subject={entry.cover}/></div>
    <div className="rd-next-title"><span className="rd-caption">{label}</span>
      <span className="rd-name"><Display text={entry.name}/></span></div>
    <span className="rd-circle"><ArrowUpRight/></span>
  </Link>
}
