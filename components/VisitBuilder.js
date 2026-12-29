import Link from 'next/link'
import {useState,useRef} from 'react'
import GuideActions from './GuideActions'
import {Plus,Check,ArrowRight} from 'lucide-react'
import s from './Planner.module.css'

const goals=[
 ['Healthier skin','imaging','Skin consultation','Would photos help us compare the same area later?','List the skin products you use and one change you’ve noticed.','skin-health'],
 ['More energy','consult','Energy and daily life','Which parts of my routine and health history should we review first?','Write down when your energy changes during the day.'],
 ['Better sleep','tea','Sleep and recovery','What would be helpful to track about my sleep?','Note your usual bedtime, wake time and how you feel in the morning.'],
 ['Fewer migraines','recovery','Adult migraine visit','How can we measure the effect of headaches on my daily life?','Bring a headache diary and note any lighting or noise preferences.','migraine'],
 ['Hormonal changes','journal','Changes over time','What should we discuss here and what might need a specialist?','Make a short timeline of the changes you want to discuss.'],
 ['A stronger body','assessment','Strength and movement','How could we track progress toward a movement goal?','Choose a daily activity you’d like to make easier.'],
 ['Heart health','assessment','Heart health review','Which previous measurements would be useful to compare?','Bring any readings you already have and relevant family history.'],
 ['Healthy aging','welcome','Planning ahead','Which screenings have I already had and what should I ask my usual doctor?','Gather dates of past checkups and one long-term goal.'],
 ['Mental clarity','garden','Focus and memory','How can I describe changes in my concentration to my clinician?','Note a specific moment when focus affected your day.']
]
const paths=[
 ['Everyone','Start with your priorities. You can explore any topic without specifying your sex or life stage.',[]],
 ['SUZU Women','Explore changes across life stages. Choose a conversation to add to your visit.',[
 ['Skin & cycle','Do my skin changes follow a pattern, and what should I track?'],
 ['Reproductive health','What questions should I bring to a reproductive health specialist?'],
 ['Perimenopause','How can we review changes in my sleep, cycle and energy together?'],
 ['Menopause & aging','Who can help me review bone, heart and skin health after menopause?']]],
 ['SUZU Men','Bring a concern you might usually leave until the end of the visit.',[
 ['Skin & hair','Could we document changes in my hair or skin over time?'],
 ['Energy & hormones','How should we review my energy and hormonal concerns before deciding on tests?'],
 ['Heart & metabolism','What do my past readings and family history tell us to discuss?'],
 ['Strength & aging','Which measures could help us follow my strength as I age?']]]
]
const photo=k=>'/suzu/'+(['garden','recovery'].includes(k)?'cinema':'visit')+'/'+k+'.webp'
export default function VisitBuilder(){
 const [path,setPath]=useState(0),[topic,setTopic]=useState(null),[ids,set]=useState([])
 const [ready,show]=useState(false),[done,tick]=useState([])
 const panel=useRef(null)
 const options=paths[path][2],focus=options[topic]
 const items=ids.map(i=>({name:goals[i][2],question:goals[i][3],action:goals[i][4],checked:done.includes(i)}))
 if(focus)items.push({name:focus[0],question:focus[1]})
 const image=goals[ids.at(-1)]?.[1]||'garden'
 function move(next){
  show(next)
  requestAnimationFrame(()=>{panel.current?.focus({preventScroll:true});panel.current?.scrollIntoView({block:'start'})})
 }
 function reset(){set([]);tick([]);setPath(0);setTopic(null);move(false)}
 function toggle(i){set(ids.includes(i)?ids.filter(x=>x!==i):[...ids,i]);tick(done.filter(x=>x!==i))}
 return <section className={s.builder} id="priorities">
  <div className={s.photo} style={{backgroundImage:'url('+photo(image)+')'}}>
   <span>SUZU　 /　 Tulsa, Oklahoma</span>
   <h1>What matters<br/>to <i>you?</i></h1>
   <p>Start with the questions you want to ask. Leave with a list you can take to your next visit.</p>
  </div>
  <div ref={panel} tabIndex={-1} className={s.form}>
  {!ready?<><div className={s.eyebrow}>Plan a visit　 /　 Summer 2027</div>
   <h2>Choose your <i>priorities.</i></h2>
   <p>Pick up to three. Your choices stay on this page. No account or contact details needed.</p>
   <div className={s.goals} role="group" aria-label="Visit priorities">
   {goals.map(([name],i)=>{
    const active=ids.includes(i)
    return <button key={name} aria-pressed={active} disabled={!active&&ids.length===3} onClick={()=>toggle(i)}>{name}{active?<Check/>:<Plus/>}</button>
   })}</div>
   <small role="status">{ids.length} of 3 selected{ids.length===3?' · Deselect one to change it.':''}</small>
   <h3>Life stage &amp; health <small>Optional</small></h3>
   <div className={s.pills}>{paths.map(([name],i)=><button key={name} aria-pressed={path===i} onClick={()=>{setPath(i);setTopic(null)}}>{name}</button>)}</div>
   <p>{paths[path][1]}</p>
   {!!options.length&&<div className={s.goals}>{options.map(([name],i)=><button aria-pressed={topic===i} key={name} onClick={()=>setTopic(topic===i?null:i)}>{name}{topic===i?<Check/>:<Plus/>}</button>)}</div>}
   {focus&&<p>{focus[1]}</p>}
   <button disabled={!ids.length&&!focus} className={s.cta} onClick={()=>move(true)}>Build my visit <ArrowRight/></button>
   <small>For planning only. This does not book a visit, assess symptoms or recommend tests.</small>
  </>:<>
   <div className={s.eyebrow}>SUZU　 /　 {paths[path][0]}　 /　 Visit preview</div>
   <h2>My visit <i>guide.</i></h2>
   <p>These are conversation starters. A clinician would discuss what fits your needs and whether a referral makes sense.</p>
   {ids.map(i=>{
    const [, ,name,question,action,route='preventive-care']=goals[i]
    return <div className={s.question} key={name}><h3>{name}</h3><p>{question}</p>
    <label><input type="checkbox" checked={done.includes(i)} onChange={()=>tick(done.includes(i)?done.filter(n=>n!==i):[...done,i])}/>{action}</label>
    <Link href={'/care/'+route+'/'} target="_blank" rel="noopener">Visit guide ↗</Link></div>
   })}
   {focus&&<div className={s.question}><h3>{focus[0]}</h3><p>{focus[1]}</p></div>}
   <GuideActions track={paths[path][0]} items={items} edit={()=>move(false)} reset={reset}/>
   <small>Save before leaving this page. The waitlist is separate and won’t receive your selections.</small>
  </>}
  </div>
 </section>
}
