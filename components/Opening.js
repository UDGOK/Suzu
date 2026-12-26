import {useEffect,useId,useRef,useState} from 'react'
import {useRouter} from 'next/router'
import Link from 'next/link'
import {ArrowRight,ArrowUpRight,Check,Share,X} from 'lucide-react'
import {motionPreference} from './MotionPreference'
import {invitation} from '../data/menu.mjs'
import {invitationNotice,invitationPurpose} from '../data/notice.mjs'
import {absolute} from '../data/search.mjs'

const joined='suzu:summer27:joined'
const seen='suzu:summer27:seen'
const dismissed='suzu:summer27:later'
const inviteURL=absolute('/waitlist/')
const requestOpening='suzu:invite'
function remember(key,value){
  try{localStorage.setItem(key,value)}catch{}
}

// Use a real link so the dedicated page also works in a new tab or before hydration.
export function JoinLink({className='',children='Join the waitlist'}){
  function open(e){
    if(e.button||e.altKey||e.shiftKey||e.ctrlKey||e.metaKey||!window.HTMLDialogElement)return
    const request=new Event(requestOpening,{cancelable:true})
    if(!window.dispatchEvent(request))e.preventDefault()
  }
  return <Link href="/waitlist/" onClick={open} aria-haspopup="dialog" className={className}>{children}</Link>
}

function ThankYou({close}){
  const [message,setMessage]=useState('')
  const title=useRef(null)
  const Heading=close?'h2':'h1'
  useEffect(()=>title.current?.focus({preventScroll:true}),[])
  async function share(){
    try{
      if(navigator.share)await navigator.share({title:'Suzu Health in Tulsa',text:'Opening summer 2027 in Tulsa. Join the waitlist.',url:inviteURL})
      else{await navigator.clipboard.writeText(inviteURL);setMessage('Waitlist link copied.')}
    }catch(e){if(e.name!=='AbortError')setMessage(inviteURL)}
  }
  return <div className="arrival-thanks">
    <span className="arrival-check"><Check aria-hidden="true"/></span>
    <Heading ref={title} tabIndex="-1">Request <i>received.</i></Heading>
    <p>Thanks for joining. If you previously stopped these emails, this request won’t restart them.</p>
    <button type="button" className="arrival-submit" onClick={share}>Share the waitlist <Share size={18}/></button>
    <small role="status">{message}</small>
    {close?<button type="button" className="arrival-line" onClick={close}>Keep exploring <ArrowRight size={17}/></button>:
      <Link href="/services/" className="arrival-line">Explore services <ArrowRight size={17}/></Link>}
  </div>
}

export function Invitation({close}){
  const id=useId()
  const [stop,mode]=useState(false)
  const [stopped,confirm]=useState(false)
  const intent=useRef(null)
  useEffect(()=>{
    if(close)return
    let frame
    function sync(event){
      const hash=window.location.hash
      if(hash!=='#stop'&&hash!=='#privacy'&&!(event&&!hash))return
      mode(hash==='#stop')
      confirm(false);setDone(false);setError('');form.current?.reset()
      cancelAnimationFrame(frame)
      frame=requestAnimationFrame(()=>{
        if(!intent.current)return
        intent.current.open=hash==='#privacy'
        const target=hash==='#privacy'?intent.current:intent.current.closest('.arrival-copy')
        target?.scrollIntoView({block:'start',behavior:'instant'})
        if(event&&hash==='#stop')form.current?.elements.email?.focus({preventScroll:true})
      })
    }
    sync()
    window.addEventListener('hashchange',sync)
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener('hashchange',sync)}
  },[close])
  const form=useRef(null)
  const working=useRef(false)
  const [busy,setBusy]=useState(false)
  const [done,setDone]=useState(false)
  const [error,setError]=useState('')
  const Title=close?'h2':'h1'
  async function submit(e){
    e.preventDefault()
    if(working.current)return
    const fields=new FormData(e.currentTarget)
    const email=String(fields.get('email')||'').trim()
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){
      setError('Check the email address and try again.');return
    }
    working.current=true;setError('');setBusy(true)
    const controller=new AbortController()
    const timer=setTimeout(()=>controller.abort(),18000)
    try{
      const res=await fetch('/api/waitlist/',{
        method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,
        referrerPolicy:'origin',credentials:'omit',cache:'no-store',
        body:JSON.stringify({email,website:fields.get('website')||'',
          ...(stop?{action:'stop'}:{consent:true,purpose:invitationPurpose})})
      })
      if(res.status===429){setError('Too many attempts. Please try again in ten minutes.');return}
      if(res.status===400){setError('Check the email address and try again.');return}
      if(!res.ok||!(await res.json()).ok)throw Error()
      if(stop){confirm(true);form.current?.reset();return}
      remember(joined,'yes')
      form.current?.reset()
      setDone(true)
    }catch{
      setError(stop?'We couldn’t update your preference. Please try again.':'We couldn’t confirm your signup. Please try again. You won’t be added twice.')
    }finally{
      clearTimeout(timer);setBusy(false);working.current=false
    }
  }
  return <div className="arrival-card">
    <div className="arrival-image">
      <img src={invitation.photo} alt="" fetchPriority={close?'auto':'high'}/>
      <img className="arrival-mark" src="/suzu/suzu-lockup-light.svg" alt="Suzu Longevity and Wellness"/>
      <span aria-hidden="true">Tulsa, Oklahoma</span>
    </div>
    <div className="arrival-copy" id={close?undefined:'stop'}>
      <div className="arrival-season"><span aria-hidden="true"/>Opening summer 2027</div>
      {done?<ThankYou close={close}/>:<>
        <Title>{stop?<>Stop <i>emails.</i></>:<>Join the <i>waitlist.</i></>}</Title>
        {stop?<p>Enter your email to stop SUZU opening updates. You don’t need an account.</p>:<p>Be among the first to hear when our Tulsa clinic opens for booking. We’ll send you the service menu and prices, too.</p>}
        {stopped?<p className="arrival-stopped" role="status">If that address was on the waitlist, its opening emails have been stopped.</p>:<form ref={form} onSubmit={submit} method="post" action="/api/waitlist/" aria-busy={busy}>
          <label htmlFor={id+'-email'}>Email address</label>
          <input name="email" id={id+'-email'} type="email" inputMode="email" autoComplete="email" maxLength={254}
            autoCapitalize="none" spellCheck="false" placeholder="you@example.com" required readOnly={busy}
            onChange={()=>error&&setError('')} aria-describedby={id+'-note '+id+'-error'}/>
          <input hidden name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true"/>
          <div id={id+'-error'} role="alert">{error}</div>
          <button type="submit" disabled={busy} className="arrival-submit">{stop?(busy?'Updating…':'Stop opening emails'):(busy?'Joining…':'Join the waitlist')}<ArrowRight aria-hidden="true" size={19}/></button>
          <small id={id+'-note'}>{stop?'This only changes opening emails.':invitationNotice} Please don’t enter health information.</small>
        </form>}
        <details className="arrival-privacy" ref={intent} id={close?undefined:'privacy'}>
          <summary>Waitlist privacy &amp; email choices</summary>
          <p>SUZU Health stores your email, signup time and email preference in private storage hosted by Vercel. We use these for Tulsa opening updates and to honor opt-outs. The owner can download a list for these updates. We don’t sell the list or create a patient account.</p>
          <p>We keep the signup while managing the opening list. If you opt out, we keep a record to prevent further mail. The site uses a temporary network-based abuse check and remembers your invitation choices in this browser.</p>
          {!stop&&<button disabled={busy} type="button" onClick={()=>{
            if(!close){window.location.hash='stop';return}
            mode(true);setError('');intent.current.open=false;requestAnimationFrame(()=>form.current?.elements.email.focus())
          }}>Stop opening emails</button>}
        </details>
        {stop&&<button className="arrival-line" type="button" disabled={busy} onClick={()=>{
          mode(false);confirm(false);setError('');form.current?.reset()
          if(!close)window.history.replaceState(window.history.state,'',window.location.pathname)
        }}>Back to waitlist</button>}
        {!close&&!stop&&<Link href="/services/" className="arrival-line">Browse all services <ArrowUpRight size={17}/></Link>}
      </>}
    </div>
  </div>
}

export default function Opening({path}){
  const dialog=useRef(null)
  const [active,setActive]=useState(false)
  const [suggest,setSuggest]=useState(false)
  const router=useRouter()
  useEffect(()=>{
    motionPreference()
    let timer
    function prompt(){
      if(document.hidden||window.scrollY>36||document.querySelector('dialog[open],#mast.open,.watch[aria-pressed=true]')||
        document.activeElement?.matches('input,textarea,select')||location.hash)return
      try{
        if(localStorage.getItem(joined)||sessionStorage.getItem(seen)||Number(localStorage.getItem(dismissed))>Date.now())return
        sessionStorage.setItem(seen,'yes')
      }catch{}
      setSuggest(true)
    }
    function hide(){setSuggest(false);clearTimeout(timer)}
    function open(e){
      const node=dialog.current
      if(!node?.showModal)return
      e.preventDefault();hide();setActive(true)
      node.showModal()
      try{sessionStorage.setItem(seen,'yes')}catch{}
    }
    function leave(){hide();dialog.current?.close()}
    function outside(e){
      if(!e.target.closest('.arrival-nudge')&&(e.type!=='keydown'||e.key==='Escape'))hide()
    }
    function scroll(){if(window.scrollY>36)hide()}
    if(path==='/'){
      timer=setTimeout(prompt,6000)
      window.addEventListener('scroll',scroll,{passive:true})
      document.addEventListener('pointerdown',outside)
      document.addEventListener('keydown',outside)
    }
    window.addEventListener(requestOpening,open)
    router.events.on('routeChangeStart',leave)
    return ()=>{
      clearTimeout(timer)
      window.removeEventListener(requestOpening,open)
      window.removeEventListener('scroll',scroll)
      document.removeEventListener('pointerdown',outside)
      document.removeEventListener('keydown',outside)
      router.events.off('routeChangeStart',leave)
    }
  },[path,router.events])
  function close(){dialog.current?.close()}
  return <>
    {suggest&&<aside className="arrival-nudge" aria-label="Opening invitation">
      <JoinLink><img src={invitation.photo} alt=""/><span><small>Summer 2027</small>Join the waitlist <ArrowUpRight size={17}/></span></JoinLink>
      <button type="button" aria-label="Dismiss invitation" onClick={()=>{remember(dismissed,String(Date.now()+7*86400000));setSuggest(false)}}><X size={18}/></button>
    </aside>}
    <dialog ref={dialog} aria-label="Suzu Health opening waitlist" className="arrival-pop"
      onClose={()=>setActive(false)} onClick={e=>{if(e.target===dialog.current)close()}}>
      <button type="button" className="arrival-close" aria-label="Close waitlist" onClick={close}><X size={21}/></button>
      {active&&<Invitation close={close}/>}
    </dialog>
  </>
}

export function InvitationStrip(){
  return <section className="arrival-strip" aria-label="Opening waitlist">
    <div><span>Tulsa, Oklahoma · Summer 2027</span><h2>An invitation <i>to Suzu.</i></h2>
      <p>Get the service menu, prices and an email when appointments open.</p></div>
    <JoinLink className="arrival-submit">Join the waitlist <ArrowRight size={19}/></JoinLink>
  </section>
}
