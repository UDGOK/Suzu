import {useEffect,useRef,useState} from 'react'
import {ArrowLeft,ArrowRight,Download,RefreshCw,Search,Trash2} from 'lucide-react'

const endpoint='/api/owner/waitlist/'
const json={'Content-Type':'application/json'}
const date=new Intl.DateTimeFormat('en-US',{
  timeZone:'America/Chicago',month:'short',day:'numeric',year:'numeric',
  hour:'numeric',minute:'2-digit',timeZoneName:'short'
})

// This component mounts only in an authenticated owner's Waitlist tab.
// Keep contacts and searches in memory, never in the URL or browser storage.
export default function OwnerWaitlist({lock}){
  const [list,setList]=useState(null)
  const [total,setTotal]=useState(null)
  const [term,setTerm]=useState('')
  const [search,setSearch]=useState('')
  const [busy,setBusy]=useState('Loading signups…')
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const [selected,select]=useState(null)
  const pending=useRef(null)
  const dialog=useRef(null)
  const heading=useRef(null)
  const download=useRef(null)

  async function request(action,operation){
    pending.current?.abort()
    const task=new AbortController()
    pending.current=task
    setBusy(action);setError('');setNotice('')
    try{
      await operation(task.signal)
    }catch(e){
      if(task.signal.aborted)return
      if(e.status===401)return lock('Please sign in again.')
      setError(e.status===400?'Check the email address and try again.':
        e.status===409?'This signup has changed. Refresh the list before removing it.':
        'We could not finish that action. Refresh the list and try again.')
    }finally{
      if(!task.signal.aborted)setBusy('')
    }
  }

  async function read(signal,page,email){
    const url=email?endpoint:endpoint+'?page='+page+'&limit=25'
    const options=email?{method:'POST',headers:json,body:JSON.stringify({email})}:{}
    const response=await fetch(url,{...options,signal,cache:'no-store'})
    if(!response.ok)throw response
    const data=await response.json()
    if(signal.aborted)return
    if(!email)setTotal(data.total)
    setList(data);setSearch(email)
  }
  function load(page=1,email='',move=false){
    request('Loading signups…',async signal=>{
      await read(signal,page,email)
      if(move&&!signal.aborted)heading.current?.focus()
    })
  }
  useEffect(()=>{
    load()
    return ()=>pending.current?.abort()
  },[])

  function exportList(){
    download.current.close()
    request('Preparing CSV…',async signal=>{
      const response=await fetch(endpoint,{signal,cache:'no-store',method:'POST',headers:json,body:JSON.stringify({action:'export',confirm:true})})
      if(!response.ok||!response.headers.get('content-type')?.includes('text/csv'))throw response
      const blob=await response.blob()
      if(signal.aborted)return
      const link=document.createElement('a')
      link.href=URL.createObjectURL(blob)
      link.download='SUZU-waitlist-'+new Date().toISOString().slice(0,10)+'.csv'
      document.body.appendChild(link)
      link.click();link.remove()
      setTimeout(()=>URL.revokeObjectURL(link.href),60000)
    })
  }
  function remove(){
    const {id,createdAt,pausedAt}=selected
    dialog.current.close()
    request('Removing signup…',async signal=>{
      const response=await fetch(endpoint,{
        signal,cache:'no-store',method:'DELETE',headers:json,body:JSON.stringify({id,createdAt,pausedAt})
      })
      if(response.status!==204)throw response
      if(signal.aborted)return
      setList(null);setTotal(null);setTerm('');setSearch('')
      setNotice('Email removed. Replace any saved exports before sending updates.')
      await read(signal,list.page,'')
    })
  }

  const pages=list?Math.ceil(list.total/list.limit):0
  const buttons=pages>1&&<div className="ol-wait-pages">
    <button type="button" disabled={!!busy||list.page===1} onClick={()=>load(list.page-1,'',true)}><ArrowLeft size={16}/>Previous</button>
    <span>Page {list.page} of {pages}</span>
    <button type="button" disabled={!!busy||list.page>=pages} onClick={()=>load(list.page+1,'',true)}>Next<ArrowRight size={16}/></button>
  </div>
  return <section className="ol-wait" aria-labelledby="ol-wait-title">
    <div className="ol-wait-head">
      <div><span className="ol-kicker">Tulsa · Summer 2027</span>
        <h2 id="ol-wait-title" ref={heading} tabIndex={-1}>Opening waitlist</h2>
        {total!==null&&<p><strong>{total.toLocaleString('en-US')} {total===1?'record':'records'}</strong> including opt-outs.</p>}
      </div>
      <div className="ol-wait-actions">
        <button type="button" className="ol-link" disabled={!!busy} onClick={()=>{setTerm('');load()}}><RefreshCw size={16}/>Refresh</button>
        <button type="button" className="cta" disabled={!!busy||!total} onClick={()=>download.current.showModal()}><Download size={17}/>Export active emails</button>
      </div>
    </div>
    <form className="ol-wait-lookup" role="search" aria-label="Find a signup" autoComplete="off" onSubmit={e=>{e.preventDefault();load(1,term.trim())}}>
      <div><Search size={17}/><input aria-label="Exact email address" type="email" autoComplete="off" spellCheck="false" autoCapitalize="none"
        placeholder="Exact email address" maxLength={254} value={term} onChange={e=>setTerm(e.target.value)} disabled={!!busy} required/></div>
      <button type="submit" className="cta outline" disabled={!!busy}>Find</button>
      {search&&<button type="button" className="ol-link" disabled={!!busy} onClick={()=>{setTerm('');load()}}>Show all</button>}
    </form>
    <p role="status">{busy||notice}</p>
    {error&&<p role="alert">{error}</p>}
    {list&&<>
      {list.entries.length?<>
        <div className="ol-wait-section">
          <span className="ol-kicker">{search?'Exact match':'Recently updated'}</span>
          {buttons}
        </div>
        <ul aria-label="Opening email signups">
          {list.entries.map(entry=><li key={entry.id}>
            <div><span>{entry.email}<small>{entry.pausedAt?'Stopped · '+date.format(new Date(entry.pausedAt)):entry.notice?'Opening, booking, services and prices':'Opening and booking only'}</small></span><time dateTime={entry.createdAt}>{date.format(new Date(entry.createdAt))}</time></div>
            <button type="button" className="ol-link" disabled={!!busy} aria-label={'Remove '+entry.email}
              onClick={()=>{select(entry);dialog.current.showModal()}}><Trash2 size={16}/>Remove</button>
          </li>)}
        </ul>
        {buttons}
      </>:<p className="ol-empty">{search?'No signup found for that email.':'New signups will appear here.'}</p>}
      <small>Keep the list private. Use a fresh export for each update so removed addresses stay off future mailings.</small>
    </>}
    <dialog ref={download} aria-labelledby="ol-wait-export">
      <h3 id="ol-wait-export">Download active emails?</h3>
      <p>This saves a private CSV to this device. It excludes opt-outs and includes each signup’s scope. Check any new stops before sending, honor the mailing provider’s suppression list and remove stale copies.</p>
      <div className="ol-wait-actions">
        <button type="button" className="cta outline" onClick={()=>download.current.close()}>Cancel</button>
        <button type="button" className="cta" onClick={exportList}>Download CSV</button>
      </div>
    </dialog>
    <dialog ref={dialog} aria-labelledby="ol-wait-confirm" aria-describedby="ol-wait-email" onClose={()=>select(null)}>
      <h3 id="ol-wait-confirm">Remove this signup?</h3>
      <p id="ol-wait-email">{selected?.email}</p>
      <p>The address and its preference will be deleted. If it was stopped, removing that record will allow a fresh signup. This cannot be undone.</p>
      <div className="ol-wait-actions">
        <button type="button" className="cta outline" onClick={()=>dialog.current.close()}>Cancel</button>
        <button type="button" className="cta" onClick={remove}>Remove signup</button>
      </div>
    </dialog>
  </section>
}
