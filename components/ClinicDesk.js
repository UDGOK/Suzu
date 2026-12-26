import {useEffect,useRef,useState,useMemo,createContext,useContext} from 'react'
import Head from 'next/head'
import {
  LayoutDashboard,CalendarDays,UsersRound,DoorOpen,ClipboardCheck,Wallet,Package,ArrowUpRight,
  Bell,Plus,Search,ChevronRight,ChevronLeft,ArrowRight,Check,Menu,X,RotateCcw,Library,
  LogOut,Clock3,MapPin,ChevronDown,CalendarPlus,Stethoscope,
  CheckCircle2,ArrowUp,ArrowDown,ScanLine,ReceiptText,MonitorSmartphone
} from 'lucide-react'
import {bookingRules} from '../data/clinic.mjs'

const pages=[
  ['Overview',LayoutDashboard],['Schedule',CalendarDays],['Patients',UsersRound],['Suites',DoorOpen],
  ['Results & AI',ClipboardCheck],['Billing',Wallet],['Inventory',Package],['Team',Stethoscope]
]
const photo=['','assessment','scan','skin','treatment','energy','consult']
const pad=n=>String(n).padStart(2,'0')
const time=t=>((Math.floor(t/60)+11)%12+1)+':'+pad(t%60)+(t<720?' AM':' PM')
const date=(day,opts={month:'short',day:'numeric'})=>new Date(day+'T12:00Z').toLocaleDateString('en-US',{...opts,timeZone:'UTC'})
const offset=(day,n)=>new Date(Date.parse(day+'T12:00Z')+86400000*n).toISOString().slice(0,10)
const money=n=>'$'+n.toLocaleString('en-US')
const index=list=>Object.fromEntries(list.map(v=>[v.id,v]))
const active=v=>v.status!=='Cancelled'
const sort=(a,b)=>a.day.localeCompare(b.day)||a.start-b.start
const occupied=v=>v.status==='In care'
const due=v=>v.status==='Complete'&&!v.paid
const listStatus=['Booked','Arrived','In care','Complete','Cancelled']
const resultSeed=[
  ['p01','Fasting glucose','94 mg/dL','92 mg/dL','10:52 AM','Compare with your prior report at the follow-up visit.'],
  ['p06','Body composition','72.5 kg','72.3 kg','10:38 AM','This is the recorded weight from your assessment. We can review the complete report together.'],
  ['p11','Resting pulse','68 bpm','67 bpm','11:12 AM','The measurement was recorded at today’s preventive visit. Bring any earlier readings to your next visit.'],
  ['p03','Headache diary','4 days','5 days','10:05 AM','We’ll review your diary together at the next check-in.']
].map(([patient,title,value,correction,stamp,summary],i)=>({patient,title,value,correction,stamp,summary,reviewed:i===3,corrected:false}))
const initialStock=[
  ['Facial gel','Treatment A',6,12,24],['Exam gloves','Supply room',18,8,20],
  ['Single-use headbands','Skin imaging',12,10,20],['Camera covers','Body imaging',5,8,30],
  ['Surface wipes','Supply room',16,8,24],['Paper rolls','Assessment',11,6,12]
].map(([name,room,quantity,min,batch])=>({name,room,quantity,min,batch,ordered:false}))
const Desk=createContext(null)
const useDesk=()=>useContext(Desk)

export default function ClinicDesk({exit,logout,leaving,lock}){
  const [data,set]=useState(null),[retry,again]=useState(0),[reset,reload]=useState(0)
  const close=useRef(lock)
  close.current=lock
  useEffect(()=>{
    const req=new AbortController()
    async function load(){
      const r=await fetch('/api/owner/file/?file=dashboard.json',{signal:req.signal,cache:'no-store'})
      if(r.status===401)return close.current('Please sign in again.')
      if(!r.ok)throw Error()
      const d=await r.json()
      if(!req.signal.aborted)set(d)
    }
    load().catch(()=>{if(!req.signal.aborted)set(false)})
    return ()=>req.abort()
  },[retry])
  if(!data)return <div role="status" className="cd-loading">
    {data===null?'Opening your dashboard…':<>Couldn’t open the dashboard. <button onClick={()=>{set(null);again(retry+1)}}>Try again</button></>}
    <button onClick={exit}>Owner library</button></div>
  return <Workspace key={reset} {...{data,exit,logout,leaving}} reset={()=>{reload(reset+1);window.scrollTo(0,0)}}/>
}

function Workspace({data,exit,logout,leaving,reset}){
  const {people,services,rooms,providers,baseDay,now,ownerName,seedVisits}=data
  const [visits,setVisits]=useState(()=>seedVisits.map(v=>({...v,consent:occupied(v)||v.status==='Complete'})))
  const [reports,report]=useState(resultSeed),[stock,supply]=useState(initialStock)
  const [page,change]=useState(0),[day,setDay]=useState(baseDay),[menu,toggle]=useState(false)
  const [modal,display]=useState(null),[goal,target]=useState(data.dailyGoal)
  const [filter,filterBy]=useState({}),[term,type]=useState(''),[epoch,refresh]=useState(0)
  const sequence=useRef(0)
  const dict=useMemo(()=>({patients:index(people),team:index(providers),items:index(services),
    check:bookingRules(people,services,{baseDay,now})}),[data])
  const today=visits.filter(v=>v.day===baseDay).sort(sort)
  const openToday=today.filter(active)
  const pending=reports.filter(r=>!r.reviewed)
  const low=stock.filter(s=>s.quantity<s.min&&!s.ordered)
  const balances=visits.filter(due)
  const total=list=>list.reduce((n,v)=>n+dict.items[v.service].price,0)
  const paid=total(today.filter(v=>v.paid)),value=total(openToday)
  const go=(to,options={})=>{
    toggle(false);display(null);filterBy(options);change(to);refresh(k=>k+1)
    setDay(options.day||baseDay);type(options.query||'')
    window.scrollTo({top:0,behavior:'instant'})
  }
  const edit=(v,changes)=>{
    setVisits(list=>list.map(row=>row.id===v.id?{...row,...changes}:row))
  }
  function book(v){
    const saved={...v,id:'demo-'+(++sequence.current),paid:false,status:'Booked',consent:false}
    setVisits(list=>[...list,saved])
    go(1,{day:v.day})
    display({kind:'visit',id:saved.id})
  }
  const open=(kind,id,opts={})=>{toggle(false);display({kind,id,...opts})}
  const close=()=>display(null)
  useEffect(()=>{
    function key(e){
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){
        e.preventDefault();open('find')
      }
      if(e.key==='Escape')toggle(false)
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[])
  const ctx={...data,...dict,visits,today,openToday,reports,report,stock,supply,pending,low,balances,paid,value,total,day,setDay,
    modal,open,close,go,edit,book,filter,term,type,goal,target,reset}
  const Area=[Overview,Schedule,Patients,Suites,Results,Billing,Stock,Team][page]
  const navigation=<>
    <div className="cd-brand"><img src="/suzu/suzu-lockup-bronze.svg" alt="Suzu Longevity and Wellness"/><button aria-label="Close menu" onClick={()=>toggle(false)}><X/></button></div>
    <div className="cd-location"><MapPin size={16}/>Tulsa, Oklahoma</div>
    <nav aria-label="Clinic">
      {pages.map(([label,Icon],i)=><div key={label}>
        {(i===0||i===4)&&<span className="cd-eyebrow">{i===0?'Clinic':'Operations'}</span>}
        <button aria-current={page===i?'page':undefined} onClick={()=>go(i)}><Icon/>{label}
          {i===4&&pending.length>0&&<span>{pending.length}</span>}
        </button>
      </div>)}
    </nav>
    <div className="cd-tail">
      <a href="/digital/" target="_blank" rel="noreferrer"><MonitorSmartphone/>Patient app <ArrowUpRight/></a>
      <button onClick={exit}><Library/>Owner library</button>
      <button onClick={()=>open('reset')}><RotateCcw/>Reset demo</button>
      <button onClick={logout} disabled={leaving}><LogOut/>Sign out</button>
    </div>
  </>
  return <Desk.Provider value={ctx}>
    <Head><title>Clinic dashboard · Suzu Health</title></Head>
    <div className="cd">
      <aside className="cd-sidebar">{navigation}</aside>
      {menu&&<Sheet title="Navigation" className="cd-mobile" dismiss={()=>toggle(false)}>{navigation}</Sheet>}
      <div className="cd-main">
        <header className="cd-toolbar">
          <button className="cd-menu" aria-label="Open clinic menu" onClick={()=>toggle(true)}><Menu/></button>
          <span className="cd-crumb">Clinic <ChevronRight size={14}/><b>{pages[page][0]}</b></span>
          <span className="cd-sample">Demo data</span>
          <button className="cd-search" onClick={()=>open('find')} aria-label="Search patients and services">
            <Search size={17}/><span>Find patient or service</span><kbd>⌘ K</kbd></button>
          <button className="cd-bell" aria-label="View notifications" onClick={()=>open('alerts')}><Bell size={20}/>{pending.length+low.length+balances.length>0&&<i/>}</button>
          <button className="cd-account" aria-label="Owner options" onClick={()=>open('account')}><span>{ownerName[0]}</span><ChevronDown size={14}/></button>
        </header>
        <div className="cd-content">
          <div className="cd-title">
            <div><span className="cd-eyebrow">{date(baseDay,{weekday:'long',month:'long',day:'numeric',year:'numeric'})}　·　{time(now)} CT</span>
              <h1>{page===0?<>Good morning, <em>{ownerName}.</em></>:pages[page][0]}</h1></div>
            <button className="cd-primary" onClick={()=>open('book',null,{day:page===1?day:baseDay})}><Plus size={18}/> New visit</button>
          </div>
          <Area key={epoch}/>
          <div className="cd-fine">Interactive preview · All records and prices are fictional. Changes reset when you leave the dashboard.</div>
        </div>
      </div>
      {modal&&<Sheet title={titles[modal.kind]} dismiss={close}>
        <DialogBody key={modal.kind+modal.id} exit={exit} logout={logout}/>
      </Sheet>}
    </div>
  </Desk.Provider>
}

function Avatar({person}){
  return <span className="cd-avatar" data-tone={person.name.charCodeAt(0)%5}>{person.initials}</span>
}
function Badge({label}){
  return <span className="cd-badge" data-status={label}>{label}</span>
}
function Block({title,action,onClick,children,className=''}){
  return <section className={'cd-block '+className}>
    <div className="cd-block-title"><h2>{title}</h2>{action&&<button className="cd-link" onClick={onClick}>{action} <ArrowUpRight size={15}/></button>}</div>
    {children}
  </section>
}
function Tabs({options,selected,set}){
  return <div className="cd-tabs">{options.map(([name,count],i)=><button key={name} aria-pressed={selected===i} onClick={()=>set(i)}>{name}{count!=null&&<span>{count}</span>}</button>)}</div>
}
function Metrics(){
  const {openToday,paid,value,rooms,go,balances}=useDesk()
  const used=openToday.filter(occupied).length
  const finished=openToday.filter(v=>v.status==='Complete').length
  const info=[
    ['Visit value',money(value),'Scheduled today',Wallet,5],
    ['Visits today',openToday.length,finished+' completed',CalendarDays,1],
    ['Collected',money(paid),balances.length+' awaiting payment',ReceiptText,5],
    ['Suites in use',<>{used}<small> / {rooms.length}</small></>,'',DoorOpen,3]
  ]
  return <div className="cd-metrics">{info.map(([title,n,hint,Icon,to],i)=>
    <button key={title} onClick={()=>go(to)}>
      <span><Icon size={18}/>{title}<ArrowUpRight size={15}/></span>
      <strong>{n}</strong>
      {i===3?<span className="cd-bars">{rooms.map(r=><i key={r.id} data-on={openToday.some(v=>v.room===r.id&&occupied(v))}/>)}</span>:<small>{hint}</small>}
    </button>)}</div>
}
function Overview(){
  const {openToday,go,open}=useDesk()
  const [mode,set]=useState(0)
  const groups=[openToday.filter(v=>v.status==='Arrived'||occupied(v)).sort((a,b)=>Number(occupied(a))-Number(occupied(b))||a.start-b.start),
    openToday.filter(v=>v.status==='Booked'),openToday.filter(v=>v.status==='Complete').reverse()]
  return <>
    <Metrics/>
    <div className="cd-layout">
      <Block title="Visit queue" action="Schedule" onClick={()=>go(1)} className="cd-queue">
        <Tabs options={['In clinic','Upcoming','Completed'].map((t,i)=>[t,groups[i].length])} selected={mode} set={set}/>
        <VisitList list={groups[mode].slice(0,5)}/>
        {groups[mode].length>5&&<button className="cd-link" onClick={()=>go(1,{status:mode===0?'In clinic':mode===1?'Booked':'Complete'})}>View all {groups[mode].length} visits <ArrowRight size={16}/></button>}
      </Block>
      <Revenue/>
      <Block title="Suite activity" action="All suites" onClick={()=>go(3)}>
        <div className="cd-rooms">{[1,2,3,6,4,5].map(id=><Suite key={id} id={id} compact/>)}</div>
      </Block>
      <Block title="Needs attention" action="View all" onClick={()=>open('alerts')}><Tasks/></Block>
    </div>
  </>
}

function Revenue(){
  const {baseDay,visits,total,go}=useDesk()
  const [range,set]=useState(7),[point,select]=useState(null)
  const dates=Array.from({length:range},(_,i)=>offset(baseDay,i+1-range))
  const series=dates.map(d=>total(visits.filter(v=>v.day===d&&active(v))))
  const k=point??range-1, top=Math.max(2000,Math.ceil(Math.max(...series)/2000)*2000)
  const points=series.map((val,i)=>[10+i*320/(range-1),135-val*126/top])
  const path=points.map(([x,y],i)=>i?'C '+(x-160/(range-1))+' '+points[i-1][1]+' '+(x-160/(range-1))+' '+y+' '+x+' '+y:'M '+x+' '+y).join(' ')
  const last=series.at(-1),prev=series.at(-2),delta=prev?Math.round((last-prev)/prev*1000)/10:null
  const D=delta<0?ArrowDown:ArrowUp
  return <section className="cd-block cd-chart">
    <div className="cd-block-title"><h2>Visit value</h2>
      <select aria-label="Chart range" value={range} onChange={e=>{set(+e.target.value);select(null)}}>
        <option value={7}>7 days</option><option value={14}>14 days</option>
      </select></div>
    <div className="cd-number"><strong>{money(series[k])}</strong>{k===range-1&&delta!=null&&<span data-down={delta<0}><D size={13}/>{Math.abs(delta)}%</span>}</div>
    <p>{date(dates[k])} · {k===range-1?'Compared with yesterday':'Scheduled visits'}</p>
    <div className="cd-graph">
      <div className="cd-axis">{[1,.75,.5,.25,0].map(v=><span key={v}>{v?'$'+(v*top/1000)+'k':'$0'}</span>)}</div>
      <div>
        <svg viewBox="0 0 340 145" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="cd-fill" x2="0" y2="1"><stop stopColor="#92aa7c" stopOpacity=".5"/><stop offset="1" stopColor="#bcc6a3" stopOpacity=".035"/></linearGradient></defs>
          {[9,40.5,72,103.5,135].map(y=><path key={y} d={'M 0 '+y+' H340'} stroke="#dddcd1" strokeDasharray="3 3"/>)}
          <path d={path+' L330 135 H10 Z'} fill="url(#cd-fill)"/>
          <path d={path} stroke="#526746" fill="none" strokeWidth="2.5" vectorEffect="non-scaling-stroke"/>
          <path d={'M '+points[k][0]+' '+points[k][1]+' V135'} strokeDasharray="3 4" stroke="#8c956f"/>
        </svg>
        {points.map(([x,y],i)=><button key={dates[i]} aria-pressed={i===k} aria-label={date(dates[i])+' '+money(series[i])} onPointerEnter={e=>{if(e.pointerType==='mouse')select(i)}} onFocus={()=>select(i)} onClick={()=>select(i)} style={{left:x/3.4+'%',width:Math.min(11,100/range)+'%'}}>
          <i style={{top:y/1.45+'%'}}/>{(range===7||i%2===1)&&<span>{dates[i].slice(-2)}</span>}
        </button>)}
      </div>
    </div>
    <button className="cd-chart-link" onClick={()=>go(1,{day:dates[k]})}>See {date(dates[k])} schedule <ArrowRight size={15}/></button>
  </section>
}

function VisitList({list,billing=false}){
  const {patients,items,open}=useDesk()
  if(!list.length)return <div className="cd-none">No visits in this view.</div>
  return <div className="cd-vlist">
    <div className="cd-visit cd-vlabels"><span>Time</span><span>Patient</span><span className={billing?'':'cd-narrow-hide'}>{billing?'Amount':'Suite'}</span><span className={billing?'cd-narrow-hide':''}>{billing?'Payment':'Status'}</span><i/></div>
    {list.map(v=><button className="cd-visit" key={v.id} onClick={()=>open('visit',v.id)}>
      <time>{time(v.start)}</time>
      <span className="cd-with"><Avatar person={patients[v.patient]}/><span><b>{patients[v.patient].name}</b><small>{items[v.service].name}{!billing&&<span className="cd-inline-room"> · Suite {pad(v.room)}</span>}</small></span></span>
      <span className="cd-vroom">{billing?money(items[v.service].price):pad(v.room)}</span>
      <Badge label={billing?v.paid?'Paid':'Due':v.status}/><ChevronRight size={16}/>
    </button>)}
  </div>
}
function Suite({id,compact}){
  const {today,rooms,patients,open}=useDesk()
  const list=today.filter(v=>v.room===id&&active(v))
  const here=list.find(occupied),next=list.find(v=>['Arrived','Booked'].includes(v.status))
  return <button className="cd-suite" onClick={()=>open('room',id)}>
    <div style={{backgroundImage:'url(/suzu/cinema/'+photo[id]+'.webp)'}}><span>{pad(id)}</span></div>
    <b>{rooms.find(r=>r.id===id).name}</b>
    <span className="cd-state" data-on={!!here}>{here?'In care':next?.status==='Arrived'?'Arrived':'Available'}</span>
    {!compact&&<small>{here?patients[here.patient].name:next?'Next at '+time(next.start):'No more visits'}</small>}
  </button>
}
function Tasks(){
  const {pending,low,balances,go}=useDesk()
  const items=[
    [ClipboardCheck,'Results to review',pending.length,4,{}],
    [Wallet,'Awaiting payment',balances.length,5,{due:true}],
    [Package,'Low stock',low.length,6,{}]
  ]
  return <div className="cd-tasks">{items.map(([Icon,label,n,to,opts])=><button key={label} onClick={()=>go(to,opts)}><Icon size={19}/>{label}<span>{n}</span><ChevronRight size={16}/></button>)}</div>
}

function Schedule(){
  const {baseDay,visits,day,setDay,rooms,providers,filter}=useDesk()
  const [status,select]=useState(filter.status||''),[room,suite]=useState(filter.room||''),[provider,staff]=useState(filter.provider||'')
  const shown=visits.filter(v=>v.day===day&&(!status||status===v.status||(status==='In clinic'&&(occupied(v)||v.status==='Arrived')))&&(!room||v.room===+room)&&(!provider||v.provider===provider)).sort(sort)
  return <Block title={date(day,{weekday:'short',month:'long',day:'numeric',year:'numeric'})}
    action={day!==baseDay?'Today':''} onClick={()=>setDay(baseDay)}>
    <div className="cd-dates">
      <button onClick={()=>setDay(offset(day,-1))} aria-label="Previous day" disabled={day<=offset(baseDay,-14)}><ChevronLeft/></button>
      {Array.from({length:7},(_,i)=>offset(day,i-3)).map(d=>
        <button key={d} disabled={d<offset(baseDay,-14)||d>offset(baseDay,30)} aria-pressed={d===day} onClick={()=>setDay(d)}>
          {date(d,{weekday:'short'})}<b>{d.slice(-2)}</b></button>)}
      <button onClick={()=>setDay(offset(day,1))} aria-label="Next day" disabled={day>=offset(baseDay,30)}><ChevronRight/></button>
    </div>
    <div className="cd-filters">
      <select aria-label="Status" value={status} onChange={e=>select(e.target.value)}><option value="">All statuses</option><option>In clinic</option>{listStatus.map(s=><option key={s}>{s}</option>)}</select>
      <select aria-label="Suite" value={room} onChange={e=>suite(e.target.value)}><option value="">All suites</option>{rooms.map(s=><option value={s.id} key={s.id}>{pad(s.id)} · {s.name}</option>)}</select>
      <select aria-label="Provider" value={provider} onChange={e=>staff(e.target.value)}><option value="">All providers</option>{providers.map(s=><option value={s.id} key={s.id}>{s.name}</option>)}</select>
      <span>{shown.filter(active).length} active{shown.some(v=>!active(v))?' · '+shown.filter(v=>!active(v)).length+' cancelled':''}</span>
    </div>
    <VisitList list={shown}/>
  </Block>
}
function Patients(){
  const {term,type,people,today,visits,open}=useDesk()
  const [scope,set]=useState(0),[count,more]=useState(12)
  const filtered=people.filter(p=>(!scope||today.some(v=>v.patient===p.id&&active(v)))&&p.name.toLowerCase().includes(term.toLowerCase().trim()))
  return <Block title="Patient directory">
    <div className="cd-filters">
      <label className="cd-find"><Search size={18}/><input type="search" value={term} placeholder="Search by name" aria-label="Search by name" onChange={e=>{type(e.target.value);more(12)}} autoComplete="off"/></label>
      <Tabs options={[[ 'All',people.length],['Today',new Set(today.filter(active).map(v=>v.patient)).size]]} selected={scope} set={i=>{set(i);more(12)}}/>
    </div>
    <div className="cd-list">
      {filtered.slice(0,count).map(p=>{
        const history=visits.filter(v=>v.patient===p.id&&active(v)).sort(sort)
        const next=history.find(v=>v.status!=='Complete')
        return <button key={p.id} onClick={()=>open('patient',p.id)}><Avatar person={p}/><span><b>{p.name}</b><small>{p.preference}</small></span>
          <span className="cd-extra">{history.filter(v=>v.status==='Complete').length} completed</span>
          <span className="cd-right">{next?'Next · '+date(next.day):'No upcoming visit'}</span><ChevronRight size={16}/></button>
      })}
    </div>
    {!filtered.length?<div className="cd-none">No matching patients.</div>:count<filtered.length&&<button className="cd-link" onClick={()=>more(count+12)}>Show more patients <ChevronDown size={16}/></button>}
  </Block>
}
function Suites(){
  return <Block title="Six private suites"><div className="cd-rooms cd-big">{[1,2,3,6,4,5].map(id=><Suite id={id} key={id}/>)}</div></Block>
}
function Results(){
  const {reports,pending,patients,open}=useDesk()
  const [mode,set]=useState(0)
  const rows=[pending,reports.filter(r=>r.reviewed),reports][mode]
  return <Block title="Clinical review">
    <p>Released reports are visible in the sample patient view. A clinician reviews each draft separately.</p>
    <Tabs options={[['Pending',pending.length],['Reviewed',reports.length-pending.length],['All',reports.length]]} selected={mode} set={set}/>
    <div className="cd-list">{rows.map(r=><button key={r.patient} onClick={()=>open('report',r.patient)}>
      <Avatar person={patients[r.patient]}/><span><b>{patients[r.patient].name}</b><small>{r.title} · {r.stamp}</small></span>
      <span className="cd-extra">{r.value}</span><Badge label={r.reviewed?'Reviewed':r.corrected?'Corrected':'Pending'}/><ChevronRight size={16}/>
    </button>)}</div>
    {!rows.length&&<div className="cd-none">No results in this view.</div>}
  </Block>
}
function Billing(){
  const {today,balances,goal,paid,value,total,open}=useDesk()
  const [mode,set]=useState(0),[clinics,network]=useState(1)
  const collected=today.filter(v=>v.paid),rows=mode?collected:balances
  const modeled=value*clinics
  return <div className="cd-layout">
    <Block title="Daily sales goal" action="Edit goal" onClick={()=>open('goal')}>
      <div className="cd-number"><strong>{money(paid)}</strong><span>Collected</span></div>
      <p>{(paid/goal*100).toFixed(1)}% of {money(goal)} · {money(Math.max(0,goal-paid))} remaining</p>
      <progress aria-label="Daily goal progress" max={goal} value={Math.min(goal,paid)}/>
      <div className="cd-bodyline"><span>Completed visits</span><b>{money(total(today.filter(v=>v.status==='Complete')))}</b></div>
      <div className="cd-bodyline"><span>Unpaid balance</span><b>{money(total(balances))}</b></div>
      <div className="cd-bodyline"><span>All scheduled visits</span><b>{money(value)}</b></div>
      <label className="cd-network">Compare clinics <b>{clinics} × {money(value)} = {money(modeled)}</b>
        <input type="range" min="1" max="25" value={clinics} onChange={e=>network(+e.target.value)}/></label>
      <small>Illustration assuming the same schedule at every clinic. Visit value excludes cancellations. Collections reflect simulated payments only.</small>
    </Block>
    <Revenue/>
    <Block className="cd-span" title="Checkout">
      <Tabs options={[['Awaiting payment',balances.length],['Paid',collected.length]]} selected={mode} set={set}/>
      <VisitList list={rows} billing/>
    </Block>
  </div>
}
function Stock(){
  const {stock,open}=useDesk()
  return <Block title="Supply levels">
    <p>Review replenishment needs and receive a sample shipment. No orders are sent.</p>
    <div className="cd-list">{stock.map((s,i)=><button key={s.name} onClick={()=>open('stock',i)}>
      <Package/><span><b>{s.name}</b><small>{s.room} · {s.quantity} on hand</small></span><span className="cd-extra">Minimum {s.min}</span>
      <Badge label={s.ordered?'Ordered':s.quantity<s.min?'Low':'In stock'}/><ChevronRight size={16}/>
    </button>)}</div>
  </Block>
}
function Team(){
  const {providers,openToday,go}=useDesk()
  return <Block title="Today’s providers"><div className="cd-list">{providers.map(p=>{
    const list=openToday.filter(v=>v.provider===p.id)
    return <button key={p.id} onClick={()=>go(1,{provider:p.id})}>
      <Avatar person={p}/><span><b>{p.name}</b><small>{p.role}</small></span><span className="cd-extra">{list.length} visits</span>
      <span className="cd-right">{list.filter(v=>v.status==='Complete').length} completed</span><ChevronRight size={16}/>
    </button>
  })}</div></Block>
}
const titles={find:'Search',visit:'Visit details',patient:'Patient profile',alerts:'Needs attention',account:'Owner options',
  book:'New visit',room:'Suite activity',goal:'Edit daily goal',reset:'Reset demo',report:'Result review',stock:'Supply details'}
function Sheet({title,children,dismiss,className=''}){
  const dialog=useRef()
  useEffect(()=>{
    const node=dialog.current
    node.showModal()
    return ()=>node.close()
  },[])
  useEffect(()=>{
    const node=dialog.current
    node.scrollTop=0
    if(className!=='cd-mobile') (node.querySelector('[data-first]')||node.querySelector('h2'))?.focus({preventScroll:true})
  },[title,className])
  return <dialog className={'cd-sheet '+className} ref={dialog} aria-label={title}
    onCancel={e=>{e.preventDefault();dismiss()}} onClick={e=>{if(e.target===dialog.current&&e.clientX<e.target.getBoundingClientRect().left)dismiss()}}>
    {!className&&<div className="cd-sheet-head"><h2 tabIndex={-1}>{title}</h2><button aria-label="Close" onClick={dismiss}><X/></button></div>}
    {children}
  </dialog>
}
function DialogBody({exit,logout}){
  const {modal:{kind,id},open,close,go,goal,target,ownerName,reset,stock,supply}=useDesk()
  if(kind==='find')return <Finder/>
  if(kind==='book')return <Booking/>
  if(kind==='patient')return <Patient id={id}/>
  if(kind==='room')return <Room id={id}/>
  if(kind==='visit')return <Visit id={id}/>
  if(kind==='report')return <Report id={id}/>
  if(kind==='alerts')return <Tasks/>
  if(kind==='stock'){
    const s=stock[id]
    return <><h3>{s.name}</h3><p>{s.room} · {s.quantity} in stock · Minimum {s.min}</p>
      <div className="cd-box"><p>{s.ordered?'Sample order placed. Receive it to update the count.':'This updates the demo only. No supplier will be contacted.'}</p></div>
      <button className="cd-primary" onClick={()=>{
        supply(stock.map((v,i)=>i===id?{...s,ordered:!s.ordered,quantity:s.quantity+(s.ordered?s.batch:0)}:v));close()
      }}>{s.ordered?'Receive':'Order'} {s.batch} units</button></>
  }
  if(kind==='account')return <><h3>{ownerName} · Owner</h3><p>Tulsa · Demo workspace</p>
    <div className="cd-list">
      <button onClick={exit}><Library/> Owner library</button>
      <button onClick={()=>open('reset')}><RotateCcw/>Reset demo</button>
      <button onClick={logout}><LogOut/>Sign out</button>
    </div></>
  if(kind==='reset')return <><p>Restore the sample day and clear all demo changes? This only affects the dashboard preview.</p>
    <div className="cd-pair"><button className="cd-alt" onClick={close}>Keep changes</button><button className="cd-primary" onClick={reset}>Reset demo</button></div></>
  if(kind==='goal')return <form onSubmit={e=>{e.preventDefault();target(+e.currentTarget.elements.amount.value);close()}}>
    <label>Daily goal in USD<input name="amount" defaultValue={goal} type="number" required min={1} max={100000000} data-first=""/></label>
    <button className="cd-primary" type="submit">Update goal</button></form>
}
function Finder(){
  const {people,services,open}=useDesk()
  const [q,type]=useState('')
  const match=o=>o.name.toLowerCase().includes(q.toLowerCase().trim())
  const list=people.filter(match).slice(0,6),choices=services.filter(match).slice(0,5)
  return <><label className="cd-find"><Search size={18}/><input data-first="" aria-label="Patient or service" placeholder="Patient or service" autoComplete="off" value={q} onChange={e=>type(e.target.value)}/></label>
    {list.length>0&&<><h3>Patients</h3><div className="cd-list">{list.map(p=><button key={p.id} onClick={()=>open('patient',p.id)}><Avatar person={p}/>{p.name}<ChevronRight size={15}/></button>)}</div></>}
    {choices.length>0&&<><h3>Book a service</h3><div className="cd-list">{choices.map(s=><button key={s.id} onClick={()=>open('book',null,{service:s.id})}><CalendarPlus size={18}/>{s.name}<Plus size={16}/></button>)}</div></>}
    {!choices.length&&!list.length&&<p>No matches. Try another name.</p>}
  </>
}

function Person({id}){
  const {patients,open,modal}=useDesk()
  const p=patients[id]
  const content=<><Avatar person={p}/><span><b>{p.name}</b><small>{p.preference}</small></span></>
  return modal.kind==='patient'?<div className="cd-person">{content}</div>:
    <button className="cd-person" onClick={()=>open('patient',id)}>{content}<ChevronRight size={18}/></button>
}
function Patient({id}){
  const {patients,visits,open,reports,items}=useDesk()
  const list=visits.filter(v=>v.patient===id).sort(sort)
  const result=reports.find(r=>r.patient===id)
  return <><Person id={id}/>
    <p>Patient since {date(patients[id].since)} · {list.filter(v=>v.status==='Complete').length} completed visits</p>
    <button className="cd-primary" onClick={()=>open('book',null,{patient:id})}><Plus/>Book a visit</button>
    {result&&<><h3>Results</h3><button className="cd-jump" onClick={()=>open('report',id)}>{result.title} · {result.reviewed?'Reviewed':'Review pending'}<ArrowUpRight/></button></>}
    <h3>Visit history</h3>
    <div className="cd-list">{list.map(v=><button key={v.id} onClick={()=>open('visit',v.id)}>
      <span><b>{items[v.service].name}</b><small>{date(v.day)} · {time(v.start)} · {v.paid?'Paid':due(v)?'Due':v.status}</small></span>
      <ChevronRight size={17}/></button>)}</div>
  </>
}
function Room({id}){
  const {today,open,rooms,patients,items}=useDesk()
  const list=today.filter(v=>active(v)&&v.room===id)
  return <>
    <img className="cd-room-photo" src={'/suzu/cinema/'+photo[id]+'.webp'} alt="Proposed suite"/>
    <h3>{pad(id)} · {rooms.find(r=>r.id===id).name}</h3>
    <button className="cd-primary" onClick={()=>open('book',null,{room:id})}><Plus/>Book this suite</button>
    <div className="cd-list">{list.map(v=><button key={v.id} onClick={()=>open('visit',v.id)}>
      <span><b>{time(v.start)} · {patients[v.patient].name}</b><small>{items[v.service].name}</small></span>
      <Badge label={v.status}/><ChevronRight size={16}/></button>)}</div>
  </>
}
function Visit({id}){
  const {visits,open,items,team,edit,rooms,baseDay,today}=useDesk()
  const v=visits.find(v=>v.id===id),s=items[v.service]
  const [cancel,confirm]=useState(false)
  const clash=today.some(t=>occupied(t)&&(t.provider===v.provider||t.room===v.room||t.patient===v.patient||
    s.equipment&&items[t.service].equipment===s.equipment))
  const current=v.day===baseDay
  const imaging=s.group==='Imaging'
  // Conservative rehearsal for the sample medical procedures. Production needs enforceable clinician permissions.
  const procedure=['texture','firming'].includes(s.id)
  const ready=v.consent&&(!imaging||v.photo)&&(!procedure||(v.assessed&&v.ordered&&v.staffed))
  return <>
    <Person id={v.patient}/>
    <div className="cd-box">
      <Badge label={v.status}/><h3>{s.name}</h3>
      <p><Clock3/>{date(v.day)} · {time(v.start)} – {time(v.start+s.minutes)}</p>
      <p><DoorOpen/>Suite {pad(v.room)} · {rooms.find(r=>r.id===v.room).name}</p>
      <p><Stethoscope/>{team[v.provider].name}</p>
      {s.equipment&&<p><ScanLine/>{s.equipment}</p>}
    </div>
    {active(v)&&<div className="cd-bodyline"><span>{v.paid?'Paid in demo':due(v)?'Balance due':'Visit price'}</span><b>{money(s.price)}</b></div>}
    {['Booked','Arrived'].includes(v.status)&&<>
      <p>Demo consent checks</p>
      <label className="cd-check"><input type="checkbox" checked={!!v.consent} onChange={e=>edit(v,{consent:e.target.checked})}/>Visit consent confirmed</label>
      <label className="cd-check"><input type="checkbox" checked={!!v.photo} onChange={e=>edit(v,{photo:e.target.checked})}/>Clinical photography {imaging?'authorized':'authorized (optional)'}</label>
      {procedure&&<fieldset className="cd-clinical">
        <legend>Medical procedure rehearsal</legend>
        <small>Simulated checks only. Live orders and sign-off require authorized clinical users.</small>
        <label className="cd-check"><input type="checkbox" checked={!!v.assessed} onChange={e=>edit(v,{assessed:e.target.checked})}/>History, exam and suitability documented</label>
        <label className="cd-check"><input type="checkbox" checked={!!v.ordered} onChange={e=>edit(v,{ordered:e.target.checked})}/>Patient-specific order verified</label>
        <label className="cd-check"><input type="checkbox" checked={!!v.staffed} onChange={e=>edit(v,{staffed:e.target.checked})}/>Credentials, training and supervision verified</label>
      </fieldset>}
      {current&&v.status==='Booked'&&<button className="cd-primary" onClick={()=>edit(v,{status:'Arrived'})}>Check in <ArrowRight/></button>}
      {current&&v.status==='Arrived'&&<>
        <button className="cd-primary" disabled={!ready||clash} onClick={()=>edit(v,{status:'In care'})}>Start visit <ArrowRight/></button>
        {clash&&<p role="status">A room, provider, patient or device is still in use.</p>}
        {imaging&&!v.photo&&<small>Photography requires separate consent. You can reschedule or cancel if declined.</small>}
      </>}
      {!current&&<small>Check-in is available on the visit date.</small>}
      <div className="cd-pair">
        <button className="cd-alt" onClick={()=>open('book',v.id)}>Reschedule</button>
        <button className="cd-link" onClick={()=>confirm(!cancel)}>{cancel?'Keep visit':'Cancel visit'}</button>
      </div>
      {cancel&&<button className="cd-alt" onClick={()=>edit(v,{status:'Cancelled'})}>Confirm cancellation</button>}
    </>}
    {occupied(v)&&<button className="cd-primary" onClick={()=>edit(v,{status:'Complete'})}>Complete visit <Check/></button>}
    {due(v)&&<><button className="cd-primary" onClick={()=>edit(v,{paid:true})}>Simulate payment · {money(s.price)}</button><small>No charge will be made.</small></>}
    {v.paid&&<p><CheckCircle2/>Payment recorded in this demo.</p>}
    {['Complete','Cancelled'].includes(v.status)&&<button className="cd-alt" onClick={()=>open('book',null,{patient:v.patient,service:v.service})}><CalendarPlus/>Book another visit</button>}
  </>
}

function Report({id}){
  const {reports,report}=useDesk()
  const r=reports.find(row=>row.patient===id)
  const update=changes=>report(rows=>rows.map(a=>a.patient===id?{...a,...changes}:a))
  const [preview,patient]=useState(false)
  const summary=r.title+' · '+r.value+'. '+r.summary
  return <>
    <Person id={id}/>
    <Tabs options={[['Clinician'],['Patient view']]} selected={+preview} set={i=>patient(!!i)}/>
    <div className="cd-box"><Badge label={r.corrected?'Corrected':'Released'}/><h3>{r.title}</h3>
      <div className="cd-value">{r.value}</div><small>{r.corrected?'Replaces the report issued at ':'Released at '}{r.stamp}</small></div>
    {(!preview||r.reviewed)?<>
      <h3>{r.reviewed?'Reviewed summary':'AI-assisted draft'}</h3>
      <p>{summary}</p>
      <small>{r.reviewed?'Approved in this simulation.':'Scripted example. Hidden from patient until reviewed.'}</small>
    </>:<p>Your clinician’s explanation will follow. The report is available now.</p>}
    {!preview&&!r.reviewed&&<button className="cd-primary" onClick={()=>update({reviewed:true})}><Check/>Simulate approval</button>}
    {!preview&&!r.corrected&&<button className="cd-alt" onClick={()=>update({value:r.correction,corrected:true,reviewed:false})}>Simulate corrected report</button>}
    {r.corrected&&!r.reviewed&&<small>The corrected report requires a new review.</small>}
  </>
}

function Booking(){
  const {modal,visits,check,people,providers,rooms,services,baseDay,now,items,book,open,edit}=useDesk()
  const prior=visits.find(v=>v.id===modal.id)
  const first=prior?.service||modal.service||services.find(s=>!modal.room||s.rooms.includes(modal.room)).id
  const [model,set]=useState(()=>({
    id:prior?.id,service:first,room:prior?.room||modal.room||items[first].rooms[0],
    provider:prior?.provider||items[first].providers[0],
    patient:prior?.patient||modal.patient||'',day:prior?.day||(modal.day>baseDay?modal.day:baseDay),
    start:prior?.start??Math.ceil(now/15)*15
  }))
  const update=patch=>set(v=>({...v,...patch}))
  const s=items[model.service]
  const issue=check(visits,model)
  const start=model.day===baseDay?Math.ceil(now/15)*15:480
  const free=[]
  if(model.day)for(let i=start;i+s.minutes<=1080;i+=15){
    if(!check(visits,{...model,patient:model.patient||people[0].id,start:i}))free.push(i)
  }
  const save=e=>{
    e.preventDefault()
    if(issue)return
    if(prior){
      edit(prior,{...model,consent:false,photo:false,assessed:false,ordered:false,staffed:false,status:'Booked'})
      open('visit',prior.id)
    }else book(model)
  }
  return <form onSubmit={save}>
    {prior&&<p>Reschedule the visit and reconfirm consent.</p>}
    <label>Patient<select aria-label="Patient" required value={model.patient} disabled={Boolean(prior)} onChange={e=>update({patient:e.target.value})}>
      <option value="">Choose a sample patient</option>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <label>Service<select aria-label="Service" value={model.service} disabled={Boolean(prior)} onChange={e=>{
      const choice=items[e.target.value]
      update({service:choice.id,room:choice.rooms.includes(model.room)?model.room:choice.rooms[0],provider:choice.providers[0]})
    }}>{services.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    <div className="cd-fields">
      <label>Provider<select aria-label="Provider" value={model.provider} onChange={e=>update({provider:e.target.value})}>{providers.filter(p=>s.providers.includes(p.id)).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label>Suite<select value={model.room} onChange={e=>update({room:+e.target.value})}>{rooms.filter(r=>s.rooms.includes(r.id)).map(r=><option key={r.id} value={r.id}>{pad(r.id)} · {r.name}</option>)}</select></label>
      <label>Date<input type="date" required min={baseDay} max={offset(baseDay,30)} value={model.day} onChange={e=>update({day:e.target.value})}/></label>
      <label>Start time<select aria-label="Start time" value={model.start} onChange={e=>update({start:+e.target.value})}>
        {Array.from({length:40},(_,i)=>480+i*15).map(t=><option key={t} value={t}>{time(t)}</option>)}</select></label>
    </div>
    {model.patient&&<><span className="cd-eyebrow">Suggested openings</span><div className="cd-pair">
      {free.length?free.slice(0,4).map(t=><button type="button" className="cd-alt" key={t} aria-pressed={t===model.start} onClick={()=>update({start:t})}>{time(t)}</button>):<small>Try a different day or suite.</small>}</div></>}
    <div className="cd-bodyline"><span>{s.minutes} minutes</span><b>{money(s.price)}</b></div>
    {model.patient&&issue&&<p className="cd-error" role="status">{issue}</p>}
    <button className="cd-primary" disabled={!!issue}>{prior?'Save new time':'Add to schedule'}<ArrowRight/></button>
  </form>
}
