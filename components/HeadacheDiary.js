import {Printer} from 'lucide-react'

export function EmergencyNote({id}){
  return <aside id={id} className="rd-emergency" aria-label="When to get emergency care">
    <p><strong>Call 911 now</strong> for a sudden, severe headache, new weakness or trouble speaking, confusion, loss of consciousness, or a headache with fever and a stiff neck. Don’t wait for a clinic visit.</p>
  </aside>
}

const days=Array.from({length:14},(_,i)=>i+1)

function Sheet({offset}){
  return <div className="rd-sheet">
    <header>
      <img src="/suzu/suzu-lockup-bronze.svg" alt="Suzu Health"/>
      <span>Days {offset+1}–{offset+14} of 28</span>
    </header>
    <h3>Headache diary</h3>
    <p className="rd-sheet-instructions">Use one row a day. Rate pain from 0 (none) to 10 (worst). Note symptoms, activities you missed or cut short, and any medicine taken for an attack. Include the name, dose and whether it helped.</p>
    <table aria-label={'Blank headache diary for days '+(offset+1)+' to '+(offset+14)}>
      <thead><tr>
        <th scope="col">Date</th><th scope="col">Pain<br/>0–10</th><th scope="col">Start &amp;<br/>duration</th>
        <th scope="col">Symptoms &amp; activities</th><th scope="col">Medicine &amp; response</th>
      </tr></thead>
      <tbody>{days.map(day=><tr key={day}><td/><td/><td/><td/><td/></tr>)}</tbody>
    </table>
    <div className="rd-sheet-tally">
      <span>Days with headache</span>
      <span>Days using attack medicine</span>
      <span>Days missing activities</span>
    </div>
    <p className="rd-sheet-question">A question to bring to my next visit</p>
    <EmergencyNote/>
  </div>
}

export function HeadacheDiary(){
  return <section className="rd-diary" id="headache-diary" aria-labelledby="diary-title">
    <div className="rd-diary-intro">
      <span className="rd-caption">Four weeks &nbsp; / &nbsp; Two pages</span>
      <h2 id="diary-title">Headache <i>diary.</i></h2>
      <p>Take a minute each day, even on days you feel well. Note what you were able to do, what you missed and what helped.</p>
      <p>Print both sheets or save them as a PDF. Keep the diary with you and share it with your clinician if you choose. No health information is collected here.</p>
      <button type="button" className="rd-start" onClick={()=>window.print()}><Printer aria-hidden/>Print blank diary</button>
      <a className="rd-answer-link" rel="noreferrer" href="https://migrainetrust.org/live-with-migraine/self-management/keeping-a-migraine-diary/">Diary tips from The Migraine Trust</a>
    </div>
    <Sheet offset={0}/>
    <Sheet offset={14}/>
  </section>
}
