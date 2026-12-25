import {useId, useState} from 'react'

const metres=value=>Number((value/1000).toFixed(3))+' m'

export default function StudyPlan({plan,open}){
  const [choice,choose]=useState(1)
  const uid=useId().replace(/[^a-zA-Z0-9]/g,'')
  if(!plan?.layouts?.length)return null
  const layout=plan.layouts[choice]||plan.layouts[0]
  const {width,depth,outline,inner,feet,gap}=plan
  const {panels,walls,fill,overlap,note,dimension}=layout
  const dx=layout.x-plan.layouts[0].x, dz=layout.z-plan.layouts[0].z
  const half=layout.width/2, end=layout.depth/2
  const state=open?'Doors open':'Doors closed'
  const description=layout.label+', '+dimension+'. '+state+'. '+note
  const hatch='osp-hatch-'+uid
  return <figure className="osp-plan">
    <div role="group" className="osp-switch" aria-label="Compare enclosure plans">
      {plan.layouts.map((option,index)=><button key={option.name} type="button"
        aria-pressed={option===layout} onClick={()=>choose(index)}>{option.name}</button>)}
    </div>
    <svg className="osp-drawing" role="img" aria-label={description} viewBox={plan.viewBox}>
      <defs>
        <pattern id={hatch} patternUnits="userSpaceOnUse" width="68" height="68" patternTransform="rotate(42)">
          <rect width="68" height="68" fill="#f5d3bb"/>
          <path d="M0 0V68" stroke="#a2472b" style={{strokeWidth:20}}/>
        </pattern>
      </defs>
      <g transform={'translate('+dx+' '+dz+')'}>
        <path className="osp-floor" d={fill}/>
        <g fillRule="evenodd">
          <path className="osp-shell" d={outline}/>
          <path className="osp-core" d={inner}/>
          <path className="osp-feet" d={feet}/>
          {overlap&&<path fill={'url(#'+hatch+')'} d={overlap}/>}
        </g>
        <path className="osp-walls" d={walls}/>
        <g key={layout.name}>
          {panels.map((panel,i)=><path key={i} className="osp-panel" d={panel.d}
            style={{transform:open?panel.motion:'none'}}/>)}
        </g>
        <g className="osp-dimension" transform={'translate(0 '+(-end-285)+')'}>
          <path d={'M'+(-half)+' -55v110m0 -55H-795M795 0H'+half+'m0 -55v110'}/>
          <text y="50">{dimension}</text>
        </g>
        <g className="osp-dimension">
          <path d={'M'+(-gap/2)+' -60v120m0 -60H-320M320 0H'+gap/2+'m0 -60v120'}/>
          <text y="50">{metres(gap)}</text>
        </g>
        {open&&<path className="osp-route"
          d={'M0 '+(end+145)+'V510m-90 95L0 510l90 95'}/>}
        <text y={end+372} className="osp-state">{state}</text>
      </g>
    </svg>
    <figcaption className="osp-caption">
      <span className="osp-key">Model footprint · {metres(width)} × {metres(depth)}</span>
      <p aria-live="polite" aria-atomic="true">{note}</p>
      <small>Concept only. The plan shows the supplied model’s outline. Verify installation and service clearances separately.</small>
    </figcaption>
  </figure>
}
