import PdfLinks from '../components/PdfLinks'
import Head from 'next/head'
import dynamic from 'next/dynamic'
import OwnerAssets from '../components/OwnerAssets'
import OwnerWaitlist from '../components/OwnerWaitlist'
import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {ArrowLeft, ArrowRight, ArrowUpRight, ChevronRight, Download, Eye, EyeOff, FileText, Image as Photo, LayoutGrid, List, LockKeyhole, LogOut, Play, Search, X, ZoomIn} from 'lucide-react'

const BrandStudio = dynamic(()=>import('../components/BrandStudio'),{ssr:false,loading:()=> <div className="ol-empty" role="status">Opening the brand studio…</div>})
const ClinicDesk = dynamic(()=>import('../components/ClinicDesk'),{ssr:false,loading:()=> <div className="ol-empty" role="status">Opening the clinic dashboard…</div>})
const asset = (file,download=false) => '/api/owner/file/?file='+encodeURIComponent(file)+(download?'&download=1':'')
const post = body => fetch('/api/owner/session/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'})
const uniq = items => [...new Set(items.filter(Boolean))].sort()
const norm = input => String(input).normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'')
const applies = ({photo,...item},q) => !q || norm(JSON.stringify([...Object.values(item),photo?.caption])).includes(norm(q))
const size = n => n>1e6 ? (n/1e6).toFixed(1)+' MB' : Math.ceil(n/1000)+' KB'
const home = <a href="/" aria-label="Suzu home"><img className="ol-logo" src="/suzu/suzu-lockup-bronze.svg" alt="Suzu"/></a>

function Gate({submit,busy,error}) {
  const [show,reveal]=useState(false)
  return <div className="ol-gate">
    <div className="ol-form">
      {home}
      <form onSubmit={submit}>
        <span className="ol-kicker"><LockKeyhole size={15}/> Private access</span>
        <h1>Owner library</h1>
        <p>Sign in to preview the clinic dashboard, manage the waitlist and browse brand assets, equipment studies and clinic plans.</p>
        <label htmlFor="pass">Password</label>
        <div className="ol-password"><input type={show?'text':'password'} name="pass" id="pass" autoComplete="current-password" required maxLength={128} disabled={busy}/>
          <button type="button" aria-label={show?'Hide password':'Show password'} onClick={()=>reveal(!show)}>{show?<EyeOff size={19}/>:<Eye size={19}/>}</button>
        </div>
        {error && <p role="alert">{error}</p>}
        <button className="cta" type="submit" disabled={busy}>{busy?'Opening…':'Sign in'} <ArrowRight size={18}/></button>
      </form>
      <a className="ol-link" href="/"><ArrowLeft size={16}/> Back to Suzu</a>
    </div>
    <div className="ol-still"><img src="/suzu/pod/closed.webp" alt="The curved privacy doors and halo light in the imaging suite"/></div>
  </div>
}

function External({links}) {
  const valid = (links||[]).filter((s,i,all)=>/^https:\/\//i.test(s.url||'') && all.findIndex(a=>a.url===s.url)===i)
  return valid.length ? <div className="ol-resources">{valid.map(s=><a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">
    <span>{s.name||new URL(s.url).hostname}<small>{new URL(s.url).hostname.replace(/^www\./,'')}{s.origin?' · '+s.origin:''}</small></span><ArrowUpRight size={18}/>
  </a>)}</div> : null
}

function Document({doc,links=[]}) {
  if(!doc) return null
  const view=['pdf','md'].includes(doc.ext)
  const file=doc.readingCopy||doc.file
  const read=page=>asset(file)+(page?'#page='+page:'')
  const pages=links.filter(l=>l.page)
  const open=pages.length===1?pages[0].page:null
  return <div className="ol-doc">
    <div className="ol-docline">
      <FileText size={21}/>
      <div><a className="ol-title" href={view?read(open):asset(doc.file,true)} target={view?'_blank':undefined} rel="noreferrer">
        {doc.name} {view && <ArrowUpRight size={15}/>}</a>
        <small>{doc.ext.toUpperCase()} · {size(doc.readingBytes||doc.bytes)}{doc.pages?' · '+doc.pages+' pages':''}{open?' · Opens on p. '+open:''}</small>
        {!links.length && <p>{doc.description}</p>}
      </div>
      {doc.ext!=='pdf'&&<a className="ol-download" aria-label={'Download '+doc.name} title="Download file" href={asset(doc.file,true)}><Download size={18}/></a>}
    </div>
    {doc.ext==='pdf'&&<PdfLinks key={file} src={asset(file)} save={asset(file,true)} name={'SUZU-'+file.split('/').pop()}/>}
    {doc.readingCopy&&<small>SUZU reading copy · <a className="ol-link" href={asset(doc.file,true)} download={'SUZU-'+doc.file.split('/').pop()}>Download original for printing at scale</a></small>}
    {pages.length>1 && <div className="ol-pages">{pages.map(l=><a key={l.page} href={read(l.page)} target="_blank" rel="noreferrer">
      <span>p. {l.page}</span>{l.label||'Read page'} <ArrowUpRight size={14}/></a>)}</div>}
  </div>
}

function LinkedFiles({data,links=[]}) {
  return [...new Set(links.map(l=>l.id))].map(id=><Document key={id} doc={data.docs.find(d=>d.id===id)} links={links.filter(l=>l.id===id)}/>)
}

function Related({item,data,choose}) {
  const linked=data.machines.filter(m=>item.related?.includes(m.id))
  return linked.length>0 && <div className="ol-related">{linked.map(m=><button key={m.id} onClick={()=>choose(m.id)}>{m.name} <ChevronRight size={14}/></button>)}</div>
}

function ResearchItem({item,data,choose}) {
  return <details className="ol-find">
    <summary><span>{item.name}<small>{item.event||item.kind||item.group}{item.status && ' · '+item.status}</small></span><ChevronRight size={20}/></summary>
    <p>{item.review||item.role||item.manufacturer}</p>
    <Related {...{item,data,choose}}/>
    <LinkedFiles data={data} links={item.docs || (item.event?[{id:'launch',page:item.page}]:[{id:'blueprint'}])}/>
    <External links={item.sources}/>
  </details>
}

function EquipmentMedia({machine:m}) {
  const photo=m.photo
  const [film,setFilm]=useState(!photo)
  const [failed,setFailed]=useState(false)
  const zoom=useRef(null)
  if(!photo && !m.media && !m.poster) return null
  const download=film?m.media||m.poster:photo.file
  return <figure className="ol-media">
    {photo && m.media && <div className="ol-switch" role="group" aria-label="Equipment media">
      <button aria-pressed={!film} onClick={()=>setFilm(false)}><Photo size={16}/> Product</button>
      <button aria-pressed={film} onClick={()=>setFilm(true)}><Play size={15}/> Animation</button>
    </div>}
    {film ? (m.media
      ? <video controls playsInline preload="none" poster={m.poster?asset(m.poster):undefined} src={asset(m.media)} aria-label={m.name+' illustration'}/>
      : <img src={asset(m.poster)} alt={m.name+' concept'}/>)
      : failed ? <p role="status">Image unavailable. <button className="ol-link" onClick={()=>setFailed(false)}>Retry</button></p>
      : <button className="ol-product" aria-label={'Enlarge '+m.name} onClick={()=>zoom.current.showModal()}>
        <img src={asset(photo.file)} alt={photo.caption} onError={()=>setFailed(true)}/>
        <ZoomIn size={21}/>
      </button>}
    <figcaption>
      <span>{film ? (m.media?'SUZU illustration · Not to scale':'Concept rendering') : photo.caption}
        {film && m.imageNote && <small>{m.imageNote}</small>}
        {!film && <a className="ol-link" href={photo.source} rel="noopener noreferrer" target="_blank">{photo.credit}<ArrowUpRight size={14}/></a>}
      </span>
      <a className="ol-download" href={asset(download,true)} aria-label={film?'Download illustration':'Download product image'}><Download size={18}/></a>
    </figcaption>
    {photo && <dialog ref={zoom} aria-label={m.name} className="ol-zoom" onClick={e=>{if(e.target===zoom.current)zoom.current.close()}}>
      <div><span>{m.name}</span><button aria-label="Close image" onClick={()=>zoom.current.close()}><X size={22}/></button></div>
      <img loading="lazy" src={asset(photo.file)} alt={photo.caption}/>
      <div><small>{photo.caption} · {photo.credit}</small><a className="ol-download" aria-label="Download image" href={asset(photo.file,true)}><Download size={18}/></a></div>
    </dialog>}
  </figure>
}

function PhotoGallery({items,open}) {
  return <div className="ol-photos">
    {items.map(m=><button key={m.id} onClick={()=>open(m.id)}>
      <span className="ol-print">
        {(m.photo||m.poster) && <img src={asset(m.photo?.thumb||m.poster)} loading="lazy" decoding="async" alt=""/>}
        {!m.photo && <span>Illustration</span>}
      </span>
      <small>{m.category}</small>
      <span className="ol-name">{m.name}<ArrowRight size={17}/></span>
    </button>)}
  </div>
}

function Study({machine:m,data,choose,viewAssets}) {
  const refs=[...(m.moreSources||[]),{name:'Primary reference',url:m.source},{name:'Safety and regulatory reference',url:m.safetySource}]
  const related=[...data.shows,...data.references].filter(x=>x.related?.includes(m.id))
  return <article className="ol-study">
    <div className="ol-kicker">{m.brand} · {m.category}</div>
    <h2>{m.name}</h2>
    <div className="ol-study-grid">
      <div>
        <div className="ol-meta"><b>{m.status}</b> {m.room}</div>
        <p>{m.review}</p>
        {m.id===data.assets?.machine ? <button className="ol-link ol-tour" onClick={viewAssets}>View 3D model and assets <ArrowRight size={16}/></button> : m.tour && <a className="ol-link ol-tour" href={'/tour/?room='+encodeURIComponent(m.tour)} target="_blank" rel="noreferrer">View this room in 3D <ArrowUpRight size={16}/></a>}
        <div className="ol-price">{m.price && <span><small>Planning cost</small>{m.price}</span>}{!!m.minutes && <span><small>Room time</small>{m.minutes} min</span>}</div>
      </div>
      <EquipmentMedia machine={m}/>
    </div>
    <h3>Uses under review</h3>
    <ul>{m.procedures.map((p,i)=><li key={i}>{p}</li>)}</ul>
    <h3>How it works</h3>
    {m.steps?.length?<ol className="ol-steps">{m.steps.map((s,i)=><li key={i}><span>{i+1}</span>{s}</li>)}</ol>:<p>{m.mechanism}</p>}
    <h3>Documents</h3>
    <LinkedFiles data={data} links={m.docs}/>
    <h3>Research links</h3>
    <External links={refs}/>
    {!!related.length && <><h3>Related research</h3>{related.map((item,i)=><ResearchItem key={i} {...{item,data,choose}}/>)}</>}
    <p className="ol-note">Planning estimates and archived research may change. Confirm the exact model, U.S. indications, current quote and room requirements before purchase.</p>
  </article>
}

const sections=['Equipment','Files','Research']
const topics=['Trade shows','References','Equipment groups','Source links']
function libraryTab(assets){
  switch(window.location.hash){
    case '#brand':return 6
    case '#dashboard':return 5
    case '#waitlist':return 4
    case '#assets':return assets?3:0
    case '#oklahoma':
    case '#digital':
    case '#migraine':return 1
    default:return 0
  }
}
const fileSearch=()=>({
  '#oklahoma':'oklahoma launch checklist','#digital':'digital care','#migraine':'migraine'
})[window.location.hash]||''
function Reader({data,logout,leaving,lock}) {
  const [tab,change]=useState(()=>libraryTab(data.assets))
  const [photos,setPhotos]=useState(()=>window.location.hash==='#photos')
  const returnTo=useRef(0)
  useEffect(()=>{
    const hash=()=>{
      setPhotos(window.location.hash==='#photos')
      change(libraryTab(data.assets))
      search(fileSearch());narrow('');byStatus('')
      show(false)
    }
    window.addEventListener('hashchange',hash)
    return ()=>window.removeEventListener('hashchange',hash)
  },[data.assets])
  const [topic,setTopic]=useState(0)
  const [q,search]=useState(fileSearch)
  const [filter,narrow]=useState('')
  const [selection,select]=useState({id:data.machines[0]?.id})
  const body=useRef(null)
  const [detail,show]=useState(false)
  const top=()=>window.scrollTo({top:0,behavior:'instant'})
  const reset=()=>{search('');narrow('');show(false)}
  const view=(t,gallery=false,scrollToTop=true)=>{
    show(false);setPhotos(gallery);change(t)
    if(scrollToTop)top()
    window.history.replaceState(window.history.state,'',window.location.pathname+window.location.search+(t===6?'#brand':t===5?'#dashboard':t===4?'#waitlist':t===3?'#assets':gallery?'#photos':''))
  }
  const move=t=>{reset();view(t)}
  const explore=id=>{
    returnTo.current=window.scrollY
    select({id,action:'open'});show(true)
  }
  const back=()=>{
    show(false)
    select({id:selection.id,action:'back'})
  }
  const choose=id=>{
    if(tab!==0 || !results.some(item=>item.id===id)){
      returnTo.current=null
      reset();byStatus('');view(0,false,false)
    }
    select({id,action:'linked'});show(true)
  }
  const list=[data.machines,data.docs,[data.shows,data.references,data.groups,data.sources][topic]][tab]||[]
  const field=tab<2?'category':['region','kind','group','origin'][topic]
  const filters=uniq(list.map(i=>i[field]))
  const filtered=list.filter(i=>(!filter||filter===i[field]) && applies(i,q))
  const m=filtered.find(i=>i.id===selection.id)||filtered[0]
  const grid=tab===0
  const [status,byStatus]=useState('')
  const results=grid?filtered.filter(i=>!status||i.status===status):filtered
  if(grid && norm(q)) {
    const match=i=>Number(norm(i.name).includes(norm(q)) || norm(i.brand).includes(norm(q)))
    results.sort((a,b)=>match(b)-match(a))
  }
  const current=grid && (results.includes(m)?m:results[0])
  const left=useRef()
  useLayoutEffect(()=>{if(left.current)left.current.scrollTop=0},[q,filter,status])
  // Measure the new layout before paint. Opening a record can replace the entire gallery.
  useLayoutEffect(()=>{
    if(!selection.action)return
    const scrollToY=top=>window.scrollTo({top,behavior:'instant'})
    const list=left.current
    const row=list?.querySelector('[aria-pressed=true]')
    if(selection.action==='back'){
      if(returnTo.current!==null)scrollToY(returnTo.current)
      else if(row)scrollToY(window.scrollY+row.getBoundingClientRect().top-22)
      return
    }
    const panel=body.current
    if(!panel)return
    const standalone=panel.querySelector('.ol-back').getClientRects().length>0
    const y=panel.getBoundingClientRect().top
    // Keep a visible desktop heading in place. For deeper reading, align it with the sticky list.
    if(standalone || selection.action==='linked' || y<0 || y>window.innerHeight*.55){
      scrollToY(window.scrollY+y-(standalone?0:22))
    }
    if(standalone)panel.querySelector('.ol-back').focus({preventScroll:true})
    // A related record can be outside the independently scrolling list.
    if(!standalone && row && selection.action==='linked'){
      const item=row.getBoundingClientRect(),bounds=list.getBoundingClientRect()
      if(item.top<bounds.top || item.bottom>bounds.bottom){
        list.scrollTop+=item.top-bounds.top-(bounds.height-item.height)/2
      }
    }
  },[selection])
  if(tab===6)return <BrandStudio exit={()=>move(0)} logout={logout} leaving={leaving} lock={lock}/>
  if(tab===5)return <ClinicDesk exit={()=>move(0)} logout={logout} leaving={leaving} lock={lock}/>
  return <div className={'ol-reader'+(grid && detail?' ol-detail':'')+(grid && detail && photos?' ol-from-photos':'')}>
    <header>{home}<button className="ol-desk-link" onClick={()=>move(5)}><LayoutGrid size={16}/> Dashboard</button><button onClick={logout} disabled={leaving}><LogOut size={16}/> {leaving?'Closing…':'Sign out'}</button></header>
    <div className="ol-top">
      <h1>Owner library</h1>
      <nav aria-label="Library">{[...sections,data.assets&&'3D assets','Waitlist',null,'Brand studio'].map((name,i)=>name&&<button key={i} aria-pressed={tab===i} onClick={()=>{byStatus('');move(i)}}>{name}</button>)}</nav>
    </div>
    {tab===4 ? <OwnerWaitlist lock={lock}/> : tab===3 ? <><button className="ol-brand-entry" onClick={()=>move(6)}>Looking for logos or social artwork? <strong>Open Brand studio</strong> <ArrowUpRight size={17}/></button><OwnerAssets data={data} choose={choose} asset={asset} Document={Document}/></> : <>
    {tab===2 && <div className="ol-topics">{topics.map((label,i)=><button key={label} aria-pressed={topic===i} onClick={()=>{reset();setTopic(i)}}>{label}</button>)}</div>}
    <div className="ol-tools">
      <div><Search size={18}/><input type="search" value={q} placeholder={grid?'Find a machine or procedure':tab===1?'Search project files':'Search '+topics[topic].toLowerCase()} aria-label="Search library" onChange={e=>{search(e.target.value);show(false)}}/>
      {q && <button onClick={()=>search('')} aria-label="Clear search"><X size={17}/></button>}</div>
      <select aria-label="Filter by category" value={filter} onChange={e=>{narrow(e.target.value);show(false)}}><option value="">All {tab!==2?'categories':['regions','types','groups','sources'][topic]}</option>{filters.map(f=><option key={f}>{f}</option>)}</select>
      {grid && <select aria-label="Filter by status" value={status} onChange={e=>{byStatus(e.target.value);show(false)}}><option value="">All statuses</option>{uniq(list.map(i=>i.status)).map(s=><option key={s}>{s}</option>)}</select>}
    </div>
    {grid && <div className="ol-browse">
      <div className="ol-kicker" role="status">{results.length} {results.length===1?'record':'records'}</div>
      <div className="ol-switch" role="group" aria-label="Browse equipment">
        <button aria-pressed={!photos} onClick={()=>view(0)}><List size={16}/> List</button>
        <button aria-pressed={photos} onClick={()=>view(0,true)}><LayoutGrid size={16}/> Photos</button>
      </div>
    </div>}
    {!results.length ? <div className="ol-empty">No matches. <button className="ol-link" onClick={()=>{reset();byStatus('')}}>Clear filters</button></div> :
    grid && photos && !detail ? <PhotoGallery items={results} open={explore}/> :
    grid ? <div className={photos?'ol-photo-detail':'ol-two'}>
      {!photos && <aside>
        <div className="ol-list" ref={left}>{results.map(i=><button key={i.id} aria-pressed={current===i} onClick={()=>explore(i.id)}>
          {i.photo && <img loading="lazy" decoding="async" src={asset(i.photo.thumb)} alt=""/>}
          <span>{i.name}<small>{i.category} · {i.status}</small></span><ChevronRight size={17}/></button>)}</div>
      </aside>}
      <div className="ol-body" ref={body}>
        <button className="ol-link ol-back" onClick={back}><ArrowLeft size={16}/> {photos?'Back to photos':'Equipment'}</button>
        <Study key={current.id} viewAssets={()=>move(3)} machine={current} data={data} choose={choose}/>
      </div>
    </div> : <div className="ol-catalog">
      <div className="ol-kicker" role="status">{results.length} {results.length===1?'result':'results'}</div>
      {tab===1?<>{uniq(results.map(d=>d.category)).map(c=><section key={c}><h2>{c}</h2>{results.filter(d=>d.category===c).map(d=><Document key={d.id} doc={d}/>)}</section>)}</>:
      topic===3?<External links={results}/>:results.map((item,i)=><ResearchItem key={topic+item.name+i} {...{item,data,choose}}/>)}
    </div>}
    </>}
  </div>
}

export default function Owner(){
  const [library,set]=useState(null)
  const [busy,setBusy]=useState(true)
  const [error,message]=useState('')
  const timer=useRef()
  const lock=(reason='')=>{clearTimeout(timer.current);set(null);message(reason);setBusy(false)}
  async function load(){
    const res=await fetch(asset('catalog.json'),{cache:'no-store'})
    if (res.status===401) return lock()
    if(!res.ok) throw Error()
    const duration=Number(res.headers.get('X-Session-Until'))-(Date.parse(res.headers.get('date'))||Date.now())
    const data=await res.json()
    clearTimeout(timer.current)
    timer.current=setTimeout(()=>lock('Please sign in again.'),Math.max(0,duration))
    set(data);setBusy(false)
  }
  useEffect(()=>{
    const fail=()=>lock('The library could not open. Please try again.')
    load().catch(fail)
    const back=e=>{if(e.persisted)window.location.reload()}
    const sync=e=>{if(e.key==='suzu-out')lock()}
    window.addEventListener('pageshow',back)
    window.addEventListener('storage',sync)
    return ()=>{clearTimeout(timer.current);window.removeEventListener('pageshow',back);window.removeEventListener('storage',sync)}
  },[])
  async function submit(e){
    e.preventDefault()
    const input=e.currentTarget.elements.pass
    const password=input.value
    setBusy(true);message('')
    try{
      const r=await post({password})
      if(!r.ok) return lock(r.status===429?'Too many attempts. Try again in ten minutes.':r.status===401?'Incorrect password. Please try again.':'Sign-in is unavailable. Please try again.')
      input.value=''
      await load()
    }catch{lock('Could not open the library. Check your connection and try again.')}
  }
  async function logout(){
    setBusy(true)
    try{
      const res=await post({action:'logout'})
      if(!res.ok)throw Error()
      lock()
      try{localStorage.setItem('suzu-out',String(Date.now()))}catch{}
      window.scrollTo({top:0,behavior:'instant'})
    }catch{lock('Sign-out could not be confirmed. Reconnect and sign out again.')}
  }
  return <div className="ol">
    <Head><title>Owner library · Suzu Health</title><meta name="robots" content="noindex,nofollow,noarchive"/><meta name="referrer" content="no-referrer"/></Head>
    {library?<Reader data={library} logout={logout} leaving={busy} lock={lock}/>:<Gate submit={submit} busy={busy} error={error}/>}
  </div>
}
