import {useState} from 'react'
import dynamic from 'next/dynamic'
import {ArrowLeft, ArrowUpRight, Download, RotateCcw, Box, Scan, Map} from 'lucide-react'
import StudyPlan from './StudyPlan'

const Model = dynamic(()=>import('./PrivateModel'),{ssr:false})
const views = [['Suite',Box],['Scanner',Scan],['Plan',Map]]

export default function OwnerAssets({data,choose,asset,Document}) {
  const [view,switchView] = useState(0)
  const [open,setOpen] = useState(true)
  const [section,cut] = useState(false)
  const [pose,reset] = useState(0)
  const [failed,fail] = useState(false)
  const info = data.assets
  const machine = data.machines.find(m=>m.id===info.machine)
  const doc = id=>data.docs.find(d=>d.id===id)
  const change=i=>{fail(false);switchView(i);cut(false);reset(0)}
  return <div className="oa">
    <div className="oa-line">
      <button className="ol-link" onClick={()=>choose(machine.id)}><ArrowLeft size={16}/> Equipment record</button>
      <a className="ol-link" href={asset(doc(info.brochure).file)+'#page=4'} target="_blank" rel="noreferrer">Brochure · p. 4 <ArrowUpRight size={16}/></a>
    </div>
    <div className="oa-head">
      <div><div className="ol-kicker">{machine.room} · Fit study</div>
        <h2>{machine.name}</h2>
      </div>
      <a className="cta" href={asset(doc(info.archive).file,true)}><Download size={18}/> Download originals <span>ZIP</span></a>
    </div>
    <div className="oa-layout">
      <div className="oa-viewer">
        <div className="oa-tabs">
          {views.map(([name,Icon],i)=><button key={name} aria-pressed={view===i} onClick={()=>change(i)}><Icon size={17}/>{name}</button>)}
        </div>
        {view===2?<StudyPlan plan={info.plan} open={open}/>:
          <Model key={view} url={asset(doc(view===1?info.scanner:info.suite).file)}
            cover={asset(info.cover)} room={view===0} open={open} cut={section}
            config={info.viewer} reset={pose} onFail={fail}/>}
        <div className="oa-controls">
          {view!==1 && !section && !failed && <button aria-pressed={!open} onClick={()=>setOpen(!open)}>{open?'Close doors':'Open doors'}</button>}
          {view===0 && !failed && <button aria-pressed={section} onClick={()=>cut(!section)}>{section?'Show enclosure':'Cutaway'}</button>}
          {view!==2 && !failed && <button aria-label="Reset view" title="Reset view" onClick={()=>reset(p=>p+1)}><RotateCcw size={16}/> Reset</button>}
          {failed && <button onClick={()=>change(2)}>Open the plan</button>}
        </div>
        {view!==2 && !failed && <p className="oa-tip">Drag to turn the model. Pinch or scroll to zoom.</p>}
      </div>
      <div className="oa-notes">
        <div className="ol-kicker">Design check</div>
        <h3>{info.title}</h3>
        <p>{info.summary}</p>
        <dl>{info.facts.map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
        <p>{info.caution}</p>
        <details><summary>What to confirm before ordering</summary>
          {info.checks.map(line=><p key={line}>{line}</p>)}
        </details>
      </div>
    </div>
    <div className="oa-files">
      {info.groups.map(group=><section key={group.name}>
        <h3>{group.name}</h3><p>{group.note}</p>
        {group.items.map(id=><Document key={id} doc={doc(id)}/>)}
      </section>)}
    </div>
  </div>
}
