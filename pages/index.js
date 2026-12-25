import Head from 'next/head'
import Link from 'next/link'
import {useState} from 'react'
import {Box, ChevronLeft, ChevronRight, Plus} from 'lucide-react'
const render=id=>'/suzu/interiors/Suzu_'+id+'.jpg'
const rooms=[
 ['Conservatory','The indoor garden','Olive tree beneath a luminous circular ceiling, with curved lounge seating and a warm bronze glass wall.'],
 ['Arrival','Reception','Curved limestone reception counter beneath the bronze Suzu wordmark.'],
 ['Corridor','The gallery','Softly lit gallery with fluted glass doors and a recessed bench.'],
 ['Treatment','A private suite','A reclining chair and pale oak cabinetry in a quiet skin care suite.']
]
const care=[
 ['Skin health','A conversation about your skin','Start with what you notice and what you’d like to change. The proposed visit pairs a skin consultation with optional photography so you and your clinician can compare changes over time.','Treatment'],
 ['Preventive care','A personal starting point','Discuss your history and priorities with a clinician. The visit may include vital signs, body measurements or selected lab work, followed by a conversation about what the results mean for you.','Arrival'],
 ['Follow-up','A record of what changes','At a return visit, compare selected measurements or photos with earlier ones. Review what has changed, what still needs attention and when to check in again.','Corridor']
]
const questions=[
 ['Is Suzu open for appointments?','Suzu is in development in Tulsa, Oklahoma. We haven’t announced a street address or opening date, and appointments are not yet available.'],
 ['Will I need a membership?','We plan to offer individual visits without a required membership. The final service menu will be available before booking opens.'],
 ['Will every visit include imaging or tests?','The proposed visit starts with your goals. A clinician would discuss which options might be appropriate and ask for your consent before taking measurements or photographs.'],
 ['What can I explore in the tour?','Walk through the proposed reception area, indoor garden and care suites in 3D. You can also browse rendered views on a phone or computer.']
]
function RoomGallery(){
  const [index,set]=useState(0)
  const [id,title,alt]=rooms[index]
  const advance=n=>set(v=>(v+n+rooms.length)%rooms.length)
  return <figure className="gallery-frame" aria-label="Interior previews" onKeyDown={e=>{if(e.key==='ArrowLeft')advance(-1);if(e.key==='ArrowRight')advance(1)}}>
  <img key={id} className="room-photo" src={render(id)} alt={alt} fetchPriority="high"/>
  <figcaption><div aria-live="polite" aria-atomic="true"><span>{String(index+1).padStart(2,'0')} / 04</span>{title}</div>
   <div><button onClick={()=>advance(-1)} aria-label="Previous room image"><ChevronLeft/></button><button onClick={()=>advance(1)} aria-label="Next room image"><ChevronRight/></button></div></figcaption></figure>
}
function Care(){
 const [active,select]=useState(0),[,title,description,photo]=care[active]
 return <section id="care" className="care-section page-width">
 <div><div className="kicker">The care</div><h2>What brings <br/>you <em>in?</em></h2><div className="choices" aria-label="Your visit">{care.map(([n],i)=><button key={n} aria-pressed={active===i} onClick={()=>select(i)}>{n}</button>)}</div>
 <div className="care-copy" aria-live="polite"><h3>{title}</h3><p>{description}</p></div></div>
 <img key={photo} loading="lazy" src={render(photo)} alt={rooms.find(r=>r[0]===photo)[2]}/>
 </section>
}
export default function Home(){
 return <><Head><title>Suzu Health | Skin health and preventive care in Tulsa</title></Head>
 <section className="page-width intro">
  <div className="intro-text"><div className="kicker"><i/>Tulsa, Oklahoma</div>
   <h1>Skin health <br/><em>&amp; preventive</em><br/>care.</h1>
   <p>At Suzu Health, we’re planning a Tulsa clinic where you can talk with a clinician about your skin, your health and what you’d like to change.</p>
   <div className="intro-links"><Link href="/tour/" prefetch={false} className="cta"><Box size={19}/>Take the virtual tour</Link><a href="#care" className="plain">Explore care</a></div>
  </div>
  <RoomGallery/>
 </section>
 <Care/>
 <section id="space" className="space-section">
  <div className="page-width space-body">
   <img loading="lazy" src={render('Corridor')} alt={rooms[2][2]}/>
   <div><div className="kicker">The space</div><h2>From the garden<br/>to <em>your suite.</em></h2><p>The proposed 7,200-square-foot clinic opens onto a garden lounge. Follow the softly lit gallery to the consultation rooms and private skin care suites.</p><Link className="cta pale" href="/tour/" prefetch={false}><Box size={19}/>Walk through Suzu</Link></div>
  </div></section>
 <section className="questions page-width" id="questions"><div><div className="kicker">Before you visit</div><h2>Common <em>questions</em></h2></div>
  <div>{questions.map(([title,answer],i)=><details key={title} open={i===0}><summary>{title}<Plus size={20}/></summary><p>{answer}</p></details>)}</div>
 </section></>
}
