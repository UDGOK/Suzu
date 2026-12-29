import {useState,useRef,useEffect} from 'react'
import Link from 'next/link'
import {ArrowUpRight,Search,RotateCcw} from 'lucide-react'
import s from './HealthYear.module.css'

// Marker coordinates are relative to the front view. No patient images or inputs.
const areas=[
 ['Skin photography',48,22,'Skin mapping · photos','If you opt in, photographs give you and your clinician a starting point for comparing the same area at a later visit.','Shoulder photo','On file','Compared','Repeat view',''],
 ['Heart & circulation',55,28,'Blood pressure · cardiovascular health','A cuff reading records two pressures. Your clinician can put the numbers in context with your history and earlier readings.','Blood pressure','118/76','116/75','117/74','mmHg'],
 ['Body composition',46,42,'Body measurements · lean mass','A body composition assessment can estimate lean mass. The report would include the method used for each visit.','Estimated lean mass','46.2','46.5','46.9','kg'],
 ['Strength',72,54,'Grip · movement','A hand grip test records the force of a squeeze. Compare the same hand and testing method across visits.','Right hand grip','28','29','30','kg'],
 ['Lab work',32,39,'Blood tests · biomarkers · glucose','You and your clinician would decide whether a test is useful. Selected lab work would go through a qualified partner.','Fasting glucose','92','90','93','mg/dL'],
 ['Migraine care',44,6,'Headache · symptoms','A diary helps you describe how often headaches affect your day. Bring it to a follow-up to discuss what has changed.','Headache days','5','4','3','in 30 days'],
 ['Eye health',55,14,'Vision · history','A possible future addition. This example records an outside eye exam for discussion. On-site eye testing is unconfirmed.','Outside report','Received','Reviewed','Updated','']
]
const visits=[
 ['First visit','Set a starting point','Choose what you want to track. Discuss your goals, decide about photography and agree on a plan with your clinician.','consult'],
 ['Six months','Review together','Bring earlier records, compare any repeat measurements and ask what deserves a closer look.','journal'],
 ['One year','Look back, plan ahead','Review the year together. Choose what is worth repeating and when you would like to return.','assessment']
]
const options=[
 ['Single visit',null,'Choose one visit. Pay for the services you select without an annual commitment.'],
 ['Digital',99,'A personal record library and a timeline for tracking changes. Clinic visits would be separate.'],
 ['Essential',495,'Digital access, an annual health screening and optional skin mapping.'],
 ['Complete',995,'Essential plus expanded assessments, selected lab work and a follow-up review.'],
 ['Signature',1995,'Multiple visits, enhanced skin care and a dedicated contact to help coordinate your year.']
]
// Cross sections of a stylized figure. Project the surface points about the vertical axis.
const core=[[5,0,1,2],[8,0,9,10],[15,0,12,13],[26,0,11,12],[34,0,6,8],[39,0,7,8],[44,0,26,13],[50,0,30,15],[65,0,26,18],[84,0,20,14],[98,0,23,16],[111,0,27,17],[119,0,24,14],[127,0,5,6]]
const arm=[[45,25,3,5],[51,30,8,9],[67,34,7,8],[83,39,5,6],[92,42,6,6],[111,48,3,4],[119,50,4,3],[130,53,1,2]]
const leg=[[107,13,11,13],[116,14,13,15],[135,15,11,13],[161,16,7,8],[168,16,7,8],[181,17,8,9],[204,17,4,5],[213,17,4,5],[219,18,6,12],[221,18,4,9]]
function Body({index,select}){
 const ref=useRef(null)
 const [angle,turn]=useState(0)
 const a=angle*Math.PI/180
 useEffect(()=>{
  const ctx=ref.current.getContext('2d')
  if(!ctx)return
  ctx.setTransform(4,0,0,4,0,0)
  ctx.clearRect(0,0,224,224)
  function mesh(profile,side){
   for(let j=1;j<profile.length;j++){
    const [y,x,w,d]=profile[j-1], [Y,X,W,D]=profile[j]
    for(let h=y;h<Y;h+=1.1){
     const t=(h-y)/(Y-y)
     for(let k=0;k<64;k++){
      const r=k*Math.PI/32, u=side*(x+t*(X-x))+Math.sin(r)*(w+t*(W-w))
      const z=Math.cos(r)*(d+t*(D-d))
      ctx.globalAlpha=.13+.6*Math.max(0,Math.cos(r+a-.6))
      ctx.fillStyle=Math.abs(h-areas[index][2]*2.24)<3?'#ffbd78':'#f4e7c6'
      ctx.fillRect(112+u*Math.cos(a)+z*Math.sin(a),h,.65,.68)
     }
    }
   }
  }
  mesh(core,1)
  for(const sign of [-1,1]){mesh(arm,sign);mesh(leg,sign)}
 },[a,index])
 return <div className={s.map}>
  <div className={s.figure}>
   <canvas ref={ref} width="896" height="896" aria-hidden="true"/>
   {areas.map(([name,x,y],i)=><button key={name} title={name} aria-label={'Explore '+name} aria-pressed={index===i} onClick={()=>select(i)}
    style={{left:(50+(x-50)*Math.cos(a)+4*Math.sin(a))+'%',top:y+'%'}} />)}
  </div>
  <div className={s.spin}><label htmlFor="rotate-suzu">Rotate</label><input id="rotate-suzu" type="range" min="-55" max="55" value={angle} onChange={e=>turn(+e.target.value)}/><button aria-label="Reset rotation" onClick={()=>turn(0)}><RotateCcw size={17}/></button></div>
 </div>
}
function Vault(){
 const [expiry,set]=useState('24 hours')
 const [shared,share]=useState(false)
 return <details className={s.detail}><summary>Health Vault · try sharing</summary>
 <p>In the proposed vault, you could keep outside records and share selected files with your doctor. This simulation uses a fictional visit summary. No link is created or sent.</p>
 <label>Access duration <select disabled={shared} value={expiry} onChange={e=>set(e.target.value)}><option>24 hours</option><option>7 days</option></select></label>
 <button className={s.action} onClick={()=>share(!shared)}>{shared?'Revoke sample access':'Preview sharing'}</button>
 <p role="status">{shared?'Sample summary · read only for '+expiry:'Private · no access granted'}</p></details>
}
export default function HealthYear(){
 const [index,choose]=useState(0),[query,search]=useState(''),[visit,go]=useState(1),[plan,pick]=useState(0)
 const area=areas[index],step=visits[visit],option=options[plan]
 const matches=areas.filter(row=>row.slice(0,5).join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 function select(i){choose(i);search('')}
 return <section id="year" className={s.wrap} aria-labelledby="year-title">
  <div className={s.inner}>
   <div className={s.label}>A year with SUZU　 /　 Interactive concept</div>
   <h2 id="year-title">Your health has a history.<br/><i>Your future deserves one.</i></h2>
   <p className={s.intro}>Explore a fictional year of care. Select an area to see what we might measure, then compare visits. Your clinician would help you choose what fits your needs.</p>
   <div className={s.explorer}>
    <Body index={index} select={select}/>
    <div className={s.library}>
     <div className={s.label}>Explore your body　 /　 What we measure</div>
     <label className={s.search}><Search size={18}/><input type="search" value={query} onChange={e=>search(e.target.value)} aria-label="Search assessments" placeholder="Search skin, blood pressure, labs…"/></label>
     <div className={s.list}>{matches.map(row=><button key={row[0]} aria-pressed={row===area} onClick={()=>select(areas.indexOf(row))}>{row[0]}</button>)}
      {!matches.length&&<button onClick={()=>search('')}>No matches · Clear search</button>}</div>
     <div aria-live="polite"><h3>{area[0]}</h3><p>{area[3]}</p><p>{area[4]}</p></div>
     <a className={s.action} href="#sample-report">See sample report <ArrowUpRight size={17}/></a>
    </div>
   </div>
   <div id="sample-report" className={s.report}>
    <div>
     <div className={s.label}>Your timeline　 /　 Fictional data</div>
     <h3>What changed?</h3>
     <div className={s.tabs}>{visits.map(([label],i)=><button key={label} aria-pressed={visit===i} onClick={()=>go(i)}>{label}</button>)}</div>
     <div aria-live="polite" className={s.reading}>
      <label>Sample report <select value={index} onChange={e=>select(+e.target.value)}>{areas.map(([label],i)=><option key={label} value={i}>{label}</option>)}</select></label>
      <h4>{area[5]}</h4>
      <div className={s.values}>{(visit?[0,visit]:[0]).map(i=><div key={i}>{visits[i][0]}<strong>{area[i+6]}</strong>{area[9]}</div>)}</div>
      <p>{visit?'Sample clinician note · Let’s review these entries together and decide what to track next.':'This first entry gives you a reference for future visits.'}</p>
     </div>
    </div>
    <div className={s.story} key={visit}>
     <img loading="lazy" alt="" src={'/suzu/visit/'+step[3]+'.webp'}/>
     <h3>{step[1]}</h3><p>{step[2]}</p>
     <small>Illustrative timing only. Visits and tests vary by person.</small>
    </div>
   </div>
   <Vault/>
   <details className={s.detail}><summary>Ask SUZU · sample questions</summary>
    <p>This is a scripted preview. Your clinician would interpret your results.</p>
    <details><summary>Where can I see my first reading?</summary><p>Choose First visit above. Select Six months or One year to see both entries together.</p></details>
    <details><summary>What could I ask at my next visit?</summary><p>“What could explain changes in my {area[5].toLowerCase()} record? Would it help to repeat anything, and when?”</p></details>
   </details>
   <div className={s.plans}>
    <div className={s.label}>Optional membership　 /　 Proposed annual pricing</div>
    <h3>One visit or a year of care?</h3>
    <p>We plan to offer individual visits without a membership. These options and prices are under review. No plans are for sale yet.</p>
    <div className={s.tabs}>{options.map(([name],i)=><button key={name} aria-pressed={plan===i} onClick={()=>pick(i)}>{name}</button>)}</div>
    <div className={s.choice} aria-live="polite"><strong>{option[1]?'$'+option[1].toLocaleString('en-US')+' / year':'Per visit'}</strong><p>{option[2]}</p></div>
    <Link className={s.action} href="/waitlist/">Join the opening waitlist <ArrowUpRight size={17}/></Link>
   </div>
  </div>
 </section>
}
