import Opening,{InvitationStrip} from '../components/Opening'
import ShareClip from '../components/ShareClip'
import {currentPage} from '../data/search.mjs'
import SearchHead from '../components/SearchHead'
import Head from 'next/head'
import {useState} from 'react'
import {useRouter} from 'next/router'
import Link from 'next/link'
import {Box, Menu, X} from 'lucide-react'
import {GardenAudio} from '../components/Ambience'
import '../styles/site.css'
import '../styles/tour.css'
import '../styles/conservatory.css'
import '../styles/visit.css'
import '../styles/sections.css'
import '../styles/ambience.css'
import '../styles/chapters.css'
import '../styles/owner.css'
import '../styles/brand.css'
import '../styles/desk.css'
import '../styles/ownerAssets.css'
import '../styles/studyPlan.css'
import '../styles/films.css'
import '../styles/opening.css'
import '../styles/digital.css'

const links=[['Services','/services/'],['Waitlist','/waitlist/'],['The care','/care/'],['The space','/visit/'],['Questions','/questions/']]
function Header({tour}){
  const [open,setOpen]=useState(false)
  return <header className="site-head" onKeyDown={e=>{if(e.key==='Escape')setOpen(false)}}>
    <div className="page-width bar">
      <Link className="logo" href="/" aria-label="Suzu Health home" onClick={()=>setOpen(false)}><img src="/suzu/suzu-lockup-bronze.svg" alt="Suzu Longevity and Wellness"/></Link>
      <nav id="nav" aria-label="Main" data-open={open}>{links.map(([l,url])=><Link key={l} href={url} onClick={()=>setOpen(false)}>{l}</Link>)}</nav>
      <div className="head-controls">{tour?<Link className="cta outline" href="/">Back to Suzu</Link>:<Link className="cta" href="/tour/" prefetch={false}><Box size={18}/>Explore in 3D</Link>}
      <button className="menu-toggle" aria-label={open?'Close menu':'Open menu'} aria-expanded={open} aria-controls="nav" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button></div>
    </div></header>
}
export default function App({Component,pageProps}){
  const route=useRouter().pathname
  const record=currentPage(route,pageProps)
  return <><Head>
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"/>
    <meta key="theme" name="theme-color" content="#f9f6ef"/><link rel="icon" href="/suzu/suzu-icon.svg"/>
    <link rel="apple-touch-icon" sizes="180x180" href="/suzu/share/touch.png"/>
  </Head>
  <SearchHead route={route} content={pageProps}/>
  <a className="skip" href="#content">Skip to content</a>
  {route!=='/owner' && route!=='/404' && <GardenAudio/>}
  {(route==="/tour"||route==="/404") && <Header key={route} tour={route==="/tour"}/>}
  <main id="content"><Component {...pageProps}/></main>
  {record&&route!=='/waitlist'&&<>
    <Opening key={record.path} path={record.path}/>
    <InvitationStrip/>
  </>}
  <footer className="site-foot"><div className="page-width foot-inside">
   <Link href="/" aria-label="Home"><img src="/suzu/suzu-lockup-light.svg" alt="Suzu Longevity and Wellness"/></Link>
   <div><b>Suzu Health</b><p>Tulsa, Oklahoma · Opening summer 2027</p>{record&&<ShareClip key={record.url} record={record}/>}<a href="/owner/" className="owner-library" rel="nofollow">Owner library</a></div>
   {record&&<nav className="opening-footer" aria-label="Clinic"><Link href="/services/">Services</Link><Link href="/digital/">App &amp; portal</Link><a href="/waitlist/">Waitlist</a><a href="/waitlist/#stop">Stop emails</a><Link href="/questions/">Questions</Link><a href="/waitlist/#privacy">Waitlist privacy</a></nav>}
   <p>All images and 3D views illustrate the proposed clinic. Services and room layouts may change before opening.</p>
  </div></footer></>
}
