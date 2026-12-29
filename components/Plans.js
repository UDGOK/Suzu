import Link from 'next/link'
import {useState} from 'react'
import s from './Planner.module.css'

const plans=[
 ['Single visit','Per visit','Choose services individually. No annual commitment.','Select a service','As arranged','Separate'],
 ['Digital','$99','Organize past records and track changes between appointments.','Digital tools only','Separate','Separate'],
 ['Essential','$495','Start with an annual screening and optional skin photography.','Annual screening','Results review','Optional extra'],
 ['Complete','$995','Add expanded assessments and a nutrition consultation.','Expanded screening','Six-month follow-up','Selected labs'],
 ['Signature','$1,995','Coordinate multiple visits, nutrition support and a skin care allowance with a dedicated contact.','Multiple visits','Quarterly reviews','Selected labs']
]
const other=[
 ['Family memberships','A proposed household plan would simplify billing. Each adult would keep a separate record and control who can see it.'],
 ['Employer & executive programs','We’re exploring employer-sponsored visits and coordinated scheduling for small groups. Individual clinical results would stay private from the employer.'],
 ['Gift a visit','We’re considering gift credit that lets the recipient choose their own visit. No vouchers or payments are available today.']
]
export default function Plans(){
 const [i,set]=useState(0),p=plans[i]
 return <section id="membership" className={s.plans}>
  <div className={s.eyebrow}>Proposed pricing　 /　 Tulsa</div>
  <h2>One visit or <i>a year of care?</i></h2>
  <p>We plan to offer single visits without a membership. Annual prices and benefits are under review. Nothing is for sale yet.</p>
  <div className={s.pills} role="group" aria-label="Compare plans">{plans.map(([name],n)=><button key={name} aria-pressed={n===i} onClick={()=>set(n)}>{name}</button>)}</div>
  <div className={s.cost} aria-live="polite"><strong>{p[1]}{i>0&&<small> / year</small>}</strong><p>{p[2]}</p></div>
  <dl>{['Visits','Review','Lab work'].map((label,n)=><div key={label}><dt>{label}</dt><dd>{p[3+n]}</dd></div>)}</dl>
  <details><summary>Compare all options</summary><div role="region" aria-label="Plan comparison" tabIndex={0} className={s.table}>
  <table><thead><tr>{['Option','Price','Visits','Review','Lab work'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>
  {plans.map(([name,price,,visits,review,labs],n)=><tr key={name}><th scope="row">{name}</th><td>{price}{n>0?'/yr':''}</td><td>{visits}</td><td>{review}</td><td>{labs}</td></tr>)}
  </tbody></table></div></details>
  {other.map(([name,desc])=><details key={name}><summary>{name}</summary><p>{desc}</p></details>)}
  <Link className={s.cta} href="/waitlist/">Join the opening waitlist →</Link>
 </section>
}
