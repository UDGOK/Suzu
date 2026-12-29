import HealthYear from '../components/HealthYear'
import {useState} from 'react'
import Link from 'next/link'
import {ArrowRight,ArrowUpRight,CalendarDays,Check,FileText,Layers,MessageCircle,Monitor,RotateCcw,Smartphone} from 'lucide-react'
import {JoinLink} from '../components/Opening'
import {MotionToggle} from '../components/MotionPreference'

const tabs=[['Visit',CalendarDays],['Results',FileText],['Plan',Layers],['Messages',MessageCircle]]
const stages=[
  ['Before you arrive','Choose a time, see the price and fill out forms on your phone or in a browser. You can ask for a quieter welcome and decide separately about photography. Our team can help you check in.'],
  ['When results arrive','We plan to update your account in real time as each result is released. Lab processing takes time. An alert can tell you something is ready while the report itself stays inside your account.'],
  ['Your clinician’s take','AI can help draft an assessment from your notes and results. Your clinician will check the sources, edit the summary and decide on care with you. You can read the released report while you wait for that explanation.'],
  ['Between visits','Revisit aftercare, check receipts and send nonurgent questions to the team. If the lab corrects a result, we’ll flag the change and send the summary back for review. For an emergency, call 911.']
]

// This preview is deliberately local. No accounts, telemetry, clinical API or user-entered data.
function Demo(){
  const [wide,setWide]=useState(false)
  const [page,go]=useState(0)
  const [checked,check]=useState(false)
  const [revision,release]=useState(0)
  const [approved,approve]=useState(0)
  const [asked,ask]=useState(false)
  const corrected=revision===2
  const reviewed=revision>0&&approved===revision
  const amount=corrected?'92':'94'
  const time=corrected?'11:40 AM':'11:15 AM'
  const status=revision?(corrected?'Corrected':'Released')+' · '+time:'Awaiting release'
  function reset(){go(0);release(0);approve(0);check(false);ask(false)}
  const button=(label,action)=><button className="dc-next" onClick={action}>{label}<ArrowRight size={17}/></button>
  return <section className="dc-demo" aria-label="Interactive preview" id="preview">
    <div className="dc-switch" role="group" aria-label="Choose a screen">
      <button aria-pressed={!wide} onClick={()=>setWide(false)}><Smartphone/>App</button>
      <button aria-pressed={wide} onClick={()=>setWide(true)}><Monitor/>Web portal</button>
    </div>
    <div className={'dc-device '+(wide?'dc-wide':'dc-phone')}>
      <div className="dc-brand"><img alt="Suzu" src="/suzu/suzu-wordmark-bronze.svg"/><span>Sample visit</span></div>
      <nav aria-label="Sample patient account">{tabs.map(([label,Icon],i)=>
        <button key={label} aria-pressed={i===page} onClick={()=>go(i)}><Icon size={19} strokeWidth={1.55}/>{label}</button>
      )}</nav>
      <div className="dc-screen" aria-live="polite" aria-atomic="true">
        <div className="dc-pane" key={page+'-'+revision+'-'+approved+'-'+checked+'-'+asked}>
          {page===0&&<>
            <h2>Your visit</h2>
            <div className="dc-visit"><span>10 AM　·　Tulsa</span><b>Preventive care</b></div>
            <div className="dc-row"><Check/>Intake forms complete</div>
            <div className="dc-row"><Check/>Quiet welcome requested</div>
            {checked?<><p>Checked in. The team will meet you in the garden.</p>{button('Explore results',()=>go(1))}</>:button('Try check-in',()=>check(true))}
          </>}
          {page===1&&<>
            <h2>Lab results</h2>
            <div className="dc-card">
              <span>{status}</span>
              <b>Fasting glucose</b>
              {revision?<div className="dc-reading">{amount} <small>mg/dL</small></div>:<p>Your sample is with the lab.</p>}
              {corrected&&<p>Replaces the 11:15 AM report.</p>}
            </div>
            <p>{!revision?'Try a simulated lab update.':reviewed?'Your clinician’s note is ready.':'The report is available. Your clinician’s note will follow.'}</p>
            {!revision?button('Simulate result release',()=>release(1)):button(reviewed?'Read care plan':'See review status',()=>go(2))}
            {revision===1&&<button className="dc-sub" onClick={()=>release(2)}>Simulate a lab correction</button>}
          </>}
          {page===2&&<>
            <h2>Your plan</h2>
            {!revision?<><p>Once the lab releases a result, you’ll see it in Results first.</p>{button('Go to results',()=>go(1))}</>:<>
              <div className="dc-card"><span>{reviewed?'Clinician reviewed':'Review pending'}</span>
                <b>{reviewed?'Visit summary':corrected?'Updated report':'Report received'}</b>
                <p>{reviewed?'Your '+(corrected?'corrected ':'')+'glucose result is '+amount+' mg/dL. At follow-up we’ll compare it with your previous lab report.':corrected?'The lab corrected your result. The previous summary is set aside until the new report is reviewed.':'You can read the lab report now. Your clinician is reviewing the AI-assisted draft.'}</p>
              </div>
              {reviewed&&<p>AI-assisted · Based on the {time} report and visit notes.</p>}
              {reviewed?button('Ask a question',()=>go(3)):button('Simulate clinician review',()=>approve(revision))}
              <button className="dc-sub" onClick={()=>go(1)}>View source report</button>
            </>}
          </>}
          {page===3&&<>
            <h2>Care team</h2>
            <div className="dc-card"><span>Sample conversation</span><p>Where can I find the original report?</p></div>
            {asked?<><p><b>Team reply</b>Open Results and select the lab report. If it changes, you’ll see a correction there.</p>{button('View results',()=>go(1))}</>:<><p>Nonurgent messages only. No message will be sent in this demo.</p>{button('Show sample reply',()=>ask(true))}</>}
          </>}
        </div>
      </div>
    </div>
    <div className="dc-reset">Fictional data only <button onClick={reset}><RotateCcw size={14}/>Start over</button></div>
  </section>
}

export default function Digital(){
  return <div className="dc">
    <div className="dc-hero">
      <header>
        <Link href="/" aria-label="Suzu Health home"><img width="148" alt="Suzu Longevity and Wellness" src="/suzu/suzu-lockup-light.svg"/></Link>
        <nav aria-label="Main"><Link href="/services/">Services</Link><MotionToggle/><JoinLink className="dc-join">Join the waitlist <ArrowUpRight size={17}/></JoinLink></nav>
      </header>
      <div className="dc-stage">
        <div className="dc-copy">
          <span className="dc-label">Tulsa　/　Summer 2027</span>
          <h1>Your care,<br/><i>connected.</i></h1>
          <p>Check in before you arrive. See results as they’re released. Come back to your clinician’s plan whenever you need it.</p>
          <a href="#preview" className="dc-try">Try the interactive preview <ArrowRight size={19}/></a>
          <a href="#year" className="dc-try">Explore a year of care <ArrowRight size={19}/></a>
          <small>Our app and web portal are planned for opening. Patient accounts aren’t available yet.</small>
        </div>
        <Demo/>
      </div>
    </div>
    <HealthYear/>
    <section className="dc-guide" aria-labelledby="digital-title">
      <div><span className="dc-label">The digital visit</span>
        <h2 id="digital-title">From check-in<br/>to <i>follow-up.</i></h2>
        <Link className="dc-explore" href="/plan/">Build your visit <ArrowUpRight size={19}/></Link>
        <Link className="dc-explore" href="/services/">Explore our services <ArrowUpRight size={19}/></Link>
      </div>
      <div>{stages.map(([title,copy],i)=><article key={title}><span>0{i+1}</span><div><h3>{title}</h3><p>{copy}</p></div></article>)}</div>
    </section>
  </div>
}
