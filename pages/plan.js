import Link from 'next/link'
import {useState} from 'react'
import VisitBuilder from '../components/VisitBuilder'
import Plans from '../components/Plans'
import s from '../components/Planner.module.css'

const team=[
 ['Clinician','Review your history','Compare your headache diary with the last visit. Talk about how often a headache interrupted your day and agree on next steps.'],
 ['Care coordinator','Prepare for your follow-up','Confirm the visit time, arrange a quieter welcome and make sure you know where to find your visit summary.'],
 ['Nutrition professional','Discuss your daily routine','If you choose nutrition support, bring questions about meal timing and what works on a busy day.']
]
const tasks=['Bring my four-week headache diary','List questions about my current plan','Confirm a follow-up time']
const devices=[
 ['Apple Health','Steps',[5200,6300,4100,7000,5500,6070,6650],'steps'],
 ['Oura','Sleep',[418,422,455,445,411,487,463],'min'],
 ['WHOOP','Resting heart rate',[65,64,68,66,65,63,64],'bpm'],
 ['Garmin','Walking time',[18,27,32,23,28,35,40],'min']
]
function Devices(){
 const [i,set]=useState(0),[day,select]=useState(6)
 const [name,title,values,unit]=devices[i]
 return <div className={s.device}>
  <div className={s.eyebrow}>My devices　 /　 Fictional week</div>
  <h2>Between <i>visits.</i></h2>
  <p>Explore a week of sample readings. These are possible integrations. No accounts are connected and no data is imported.</p>
  <div className={s.pills}>{devices.map(([label],n)=><button key={label} onClick={()=>set(n)} aria-pressed={i===n}>{label}</button>)}</div>
  <div className={s.chart}>
   <div aria-live="polite">{name} · {title} · {['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][day]}
    <strong>{values[day].toLocaleString('en-US')} {unit}</strong></div>
   <div className={s.bars}>{values.map((v,n)=><button key={n} onClick={()=>select(n)} aria-pressed={day===n} aria-label={['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][n]+' '+v+' '+unit}><span style={{height:v/Math.max(...values)*80+'%'}}/>{['M','T','W','T','F','S','S'][n]}</button>)}</div>
   <small>Choose a day to see its value.</small>
  </div>
 </div>
}
function Story(){
 const [who,choose]=useState(0),[done,set]=useState([])
 return <section className={s.story} id="team">
  <div className={s.eyebrow}>An example of follow-up　 /　 Fictional patient</div>
  <h2>After the <i>first visit.</i></h2>
  <p>Meet a proposed care team through a sample migraine follow-up. This example is separate from your choices above. Roles and availability may vary by plan.</p>
  <div className={s.split}>
   <div><div className={s.pills}>{team.map(([role],i)=><button key={role} onClick={()=>choose(i)} aria-pressed={i===who}>{role}</button>)}</div>
    <div aria-live="polite"><h3>{team[who][1]}</h3><p>{team[who][2]}</p></div>
    <h3>My action plan · {done.length}/3</h3>
    {tasks.map((task,i)=><label className={s.task} key={i}><input type="checkbox" checked={done.includes(i)} onChange={()=>set(done.includes(i)?done.filter(n=>n!==i):[...done,i])}/>{task}</label>)}
    <Link className={s.inline} href="/care/migraine/#headache-diary" target="_blank" rel="noopener">Open the headache diary ↗</Link>
   </div>
   <div className={s.film}><video aria-label="Illustrated example of a clinician’s review, silent with text" controls playsInline preload="none" poster="/suzu/visit/journal.webp" src="/suzu/clips/sample-review.mp4"/>
    <h3>Sample clinician review</h3><p>18 seconds · Silent illustration with on-screen text</p>
    <details><summary>Read the video transcript</summary><p>You wanted to understand how headaches were affecting your days. You logged five headache days in the first 30 days and three in the latest 30. At your next visit, tell us about missed plans, sleep and how those days felt.</p></details>
   </div>
  </div>
 </section>
}
export default function Plan(){
 return <>
  <div className={s.nav}><Link href="/"><img width="134" src="/suzu/suzu-lockup-light.svg" alt="SUZU Health home"/></Link><nav aria-label="Main"><Link href="/services/">Services</Link><Link href="/digital/">App &amp; portal</Link><Link href="/waitlist/">Waitlist ↗</Link></nav></div>
  <div className={s.page}>
   <VisitBuilder/>
   <nav aria-label="Explore the visit" className={s.links}><a href="#team">Care team ↓</a><a href="#devices">Wearables ↓</a><a href="#membership">Compare plans ↓</a><Link href="/digital/#year">Explore your body ↗</Link></nav>
   <Story/>
   <section id="devices" className={s.devices}><Devices/><img loading="lazy" alt="Tea in the garden lounge" src="/suzu/visit/tea.webp"/></section>
   <Plans/>
  </div>
 </>
}
