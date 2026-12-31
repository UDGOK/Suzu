import {motionPreference} from './MotionPreference'
import Link from 'next/link'
import {stops} from '../data/visit'
import {carePositioning,insuranceFAQ} from '../data/insurance-faq.mjs'
import {useEffect, useRef, useState} from 'react'
import {Box, ChevronLeft, ChevronRight, Plus, ArrowUpRight} from 'lucide-react'

const pod=stops.find(room=>room.key==='scan')
const rooms = [
  ['Conservatory', 'The indoor garden', 'An olive tree beneath the round skylight, surrounded by curved lounge seating.'],
  ['Arrival', 'Reception', 'A limestone desk beneath the bronze Suzu wordmark.'],
  ['Corridor', 'The gallery', 'A softly lit gallery lined with fluted glass doors and a recessed bench.'],
  ['Treatment', 'A private suite', 'A reclining chair, task lamp and pale oak cabinetry in a private skin care suite.'],
  [pod.photo, 'The imaging pod', pod.alt]
]
const care = [
  ['Skin health', 'Tell your clinician what’s changed and what you’d like to address. If you choose to take photographs, you can look at them together at a later visit to see how your skin has changed.', 3, 'skin-health'],
  ['Preventive care', 'Talk through your health history and priorities. Your clinician may suggest checking vital signs, taking body measurements or ordering selected lab work, and explain what each could tell you.', 1, 'preventive-care'],
  ['Migraine care', 'In a quiet room with lighting you can adjust, talk with a clinician about your headaches. Our planned program includes a written plan for managing attacks and a follow-up to see how daily life has changed.', 0, 'migraine'],
  ['Follow-up', 'Compare your latest measurements or photos with earlier ones. Discuss what needs attention now and decide together when to check in again.', 2, 'follow-up']
]
const questions = [
  [insuranceFAQ.question, insuranceFAQ.answer, insuranceFAQ.url],
  ['Is Suzu open for appointments?', 'We plan to open in Tulsa in summer 2027. Join the email waitlist for the opening date, prices and booking news. Joining does not reserve an appointment.'],
  ['Will there be an app?', 'Yes. We’re planning a mobile app and web portal for booking, digital check-in, results and follow-up. The preview uses fictional data. Patient accounts will be separate from the email waitlist.'],
  ['Will I need a membership?', 'We plan to offer individual visits without a required membership. The final service menu will be available before booking opens.'],
  ['Will every visit include imaging or tests?', 'Your visit starts with a conversation. A clinician would discuss which options make sense for you and ask for your consent before taking measurements or photographs.'],
  ['What can I explore in the tour?', 'Walk through reception, the garden and the care suites with a guide or explore on your own. You can also rotate a cutaway of the clinic or browse the room images.']
]

function RoomPhoto({index}){
  const [file,, alt] = rooms[index]
  return <img loading="lazy" decoding="async" src={file.startsWith('/')?file:'/suzu/interiors/Suzu_'+file+'.webp'} alt={alt}/>
}

function Care(){
  const [active, setActive] = useState(0)
  const [image, setImage] = useState(care[0][2])
  return <section className="su-panel" id="care" aria-labelledby="care-title">
    <div data-entrance="">
      <p className="su-eyebrow">The care we’re planning</p>
      <h2 id="care-title">Your health.<br/><em>Your skin.</em></h2>
      <p className="su-positioning">{carePositioning} <span>One connected experience.</span></p>
      <Link className="su-read" href={insuranceFAQ.url}>Why SUZU if I have insurance? <ArrowUpRight/></Link>
      <div className="su-list">
        {care.map(([name, text, photo, slug], i) => <div className="su-option" key={name}>
          <h3><button aria-expanded={active===i} aria-controls={'care-detail-'+i}
            onClick={()=>{setActive(active===i ? -1 : i); setImage(photo)}}>
            {name}<Plus aria-hidden="true"/>
          </button></h3>
          <div className="su-detail" id={'care-detail-'+i} aria-hidden={active!==i}>
            <div><p>{text}</p><Link tabIndex={active===i?0:-1} className="su-read" href={'/care/'+slug+'/'}>Explore {name.toLowerCase()} <ArrowUpRight/></Link></div>
          </div>
        </div>)}
      </div>
      <div><Link href="/plan/" prefetch={false} className="su-read">Build my visit <ArrowUpRight/></Link></div>
      <Link href="/services/" className="su-read">See all services <ArrowUpRight/></Link>
      <div><Link href="/digital/#year" prefetch={false} className="su-read">Explore your body &amp; a year with SUZU <ArrowUpRight/></Link></div>
    </div>
    <div className="su-art" data-entrance=""><RoomPhoto key={image} index={image}/></div>
  </section>
}

function Gallery(){
  const [index, setIndex] = useState(2)
  const finger = useRef(null)
  const step = delta=>setIndex(i=>(i+delta+rooms.length)%rooms.length)
  function swipe(event){
    const start=finger.current
    finger.current=null
    if (!start || event.touches.length) return
    const end=event.changedTouches[0]
    const dx=end.clientX-start.clientX
    if(Math.abs(dx)>45 && Math.abs(dx)>1.5*Math.abs(end.clientY-start.clientY)) step(dx<0?1:-1)
  }
  function arrows(event){
    if(event.altKey || event.ctrlKey || event.metaKey) return
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault()
      event.stopPropagation()
      step(event.key==='ArrowLeft'?-1:1)
    }
  }
  return <figure className="su-gallery" aria-label="Interior previews" aria-roledescription="carousel" onKeyDown={arrows} data-entrance="">
    <div className="su-frame" onTouchStart={event=>{finger.current=event.touches.length===1?event.touches[0]:null}}
      onTouchCancel={()=>{finger.current=null}} onTouchEnd={swipe}>
      <RoomPhoto key={index} index={index}/>
    </div>
    <figcaption>
      <span aria-live="polite" aria-atomic="true">{rooms[index][1]}</span>
      <div>
        <button aria-label="Previous room image" onClick={()=>step(-1)}><ChevronLeft aria-hidden="true"/></button>
        <button aria-label="Next room image" onClick={()=>step(1)}><ChevronRight aria-hidden="true"/></button>
      </div>
    </figcaption>
  </figure>
}

export default function CareSections(){
  const container = useRef(null)
  useEffect(()=>{
    if(!window.IntersectionObserver || !Element.prototype.animate) return
    const reduce = motionPreference()
    const observer = new IntersectionObserver(entries=>{
      for(const {target, isIntersecting} of entries){
        if(!isIntersecting) continue
        observer.unobserve(target)
        if(!reduce.matches && !target.matches(':focus-within')){
          target.animate([{opacity:.4,transform:'translateY(22px)'},{opacity:1,transform:'translateY(0)'}],
            {duration:620,easing:'cubic-bezier(.22,.72,.26,1)'})
        }
      }
    }, {rootMargin:'0px 0px -4% 0px'})
    container.current.querySelectorAll('[data-entrance]').forEach(node=>observer.observe(node))
    return ()=>observer.disconnect()
  },[])
  return <div className="su-sections" ref={container}>
    <Care/>
    <section id="space" aria-labelledby="space-title">
      <div className="su-space-intro" data-entrance="">
        <div>
          <p className="su-eyebrow">The space</p>
          <h2 id="space-title">From the garden<br/>to <em>your suite.</em></h2>
        </div>
        <div>
          <p>Our 3,200-square-foot Tulsa clinic design centers on an indoor garden. A softly lit gallery leads to six private suites for consultation, assessment, imaging and treatment.</p>
          <Link className="su-explore" href="/tour/" prefetch={false}><Box size={20} aria-hidden="true"/>Walk through Suzu</Link>
          <Link className="su-read su-directory" href="/visit/">Browse the rooms <ArrowUpRight/></Link>
          <Link className="su-read su-directory" href="/visit/body-imaging/">Explore the imaging pod <ArrowUpRight/></Link>
        </div>
      </div>
      <Gallery/>
    </section>
    <section id="questions" className="su-panel" aria-labelledby="questions-title">
      <div data-entrance="">
        <p className="su-eyebrow">Before you visit</p>
        <h2 id="questions-title">Common <br/><em>questions.</em></h2>
      </div>
      <div className="su-list" data-entrance="">
        {questions.map(([question,answer,href],i)=><details key={question} open={i===0}>
          <summary>{question}<Plus aria-hidden="true"/></summary>
          <p>{answer}{href&&<> <Link href={href}>Read more.</Link></>}</p>
        </details>)}
        <Link className="su-read" href="/questions/">All questions <ArrowUpRight/></Link>
      </div>
    </section>
  </div>
}
