import PdfLinks from './PdfLinks'
import {useEffect,useMemo,useRef,useState} from 'react'
import {campaignGroups} from '../lib/brand-campaigns.mjs'
import {ArrowLeft,ArrowUpRight,Check,ChevronLeft,ChevronRight,Copy,Download,Expand,LogOut,Play,RotateCcw,Search,X} from 'lucide-react'

const names={studio:'Guides & studies',logos:'Logos',social:'Social',youtube:'YouTube',motion:'Motion',templates:'Editable',production:'Print',embroidery:'Embroidery',signage:'Signage',fonts:'Fonts',web:'Web & icons'}
const collections={logos:'Logos & web',social:'Social & YouTube',motion:'Motion',print:'Print & embroidery',type:'Typography',screens:'Clinic screens'}
const marks={lockup:'Full signature',wordmark:'Wordmark',symbol:'Dotted U'}
const colors={bronze:['Bronze','#4a3f35'],light:['Chalk','#f5f2ec'],olive:['Olive','#47543e'],black:['Black','#000000'],white:['White','#ffffff']}
const palette=[['Bronze','#4A3F35','57 61 70 50'],['Clay','#975132','29 73 87 22'],['Chalk','#F5F2EC','2 3 6 0'],['Copper','#C29676','23 42 57 1'],['Olive','#47543E','66 48 75 39'],['Stone','#70655B','52 52 59 23']]
const chapters={logo:'Logo studio',media:'Social & film',type:'Type & color',shop:'Print & stitch',library:'Campaigns & assets'}
const byKey=(c,k)=>c.items.find(i=>i.key===k)
const groupOf=i=>i.key.split('/')[0]
const size=n=>n>=1e6?(n/1e6).toFixed(1)+' MB':Math.max(1,Math.round(n/1000))+' KB'
const call=(file,dl=false)=>'/api/owner/file/?file='+encodeURIComponent('brand/'+file)+(dl?'&download=1':'')
const logo=(m,c)=>call('logos/'+m+'-'+c+'.svg')
const keyed=(item)=>/-(?:white|light|reverse)$|^motion\/|watermark/.test(item.key)
const fileName=f=>f.path.split('/').pop()
const first=(item,ext)=>item.files.find(f=>f.ext===ext)
const prefer=it=>groupOf(it)==='logos'?first(it,'SVG'):first(it,'JPG')||first(it,'MP4')||first(it,'PDF')||first(it,'SVG')||it.files[0]
const typed=(t,list,val,set)=> <div className="bs-toggle" role="group" aria-label={t}>
  {Object.entries(list).map(([k,v])=><button type="button" key={k} aria-pressed={k===val} onClick={()=>set(k)}>{v}</button>)}
</div>
function Save({file,children,className='',...props}){
  return <a className={'bs-save '+className} download={fileName(file)} href={call(file.path,true)} {...props}>
    {children||file.ext}<Download size={16} aria-hidden="true"/>
  </a>
}
function Preview({item,big=false}){
  const group=groupOf(item), key=item.key,main=prefer(item),pic=(src,cls='')=><img className={cls} loading={big?'eager':'lazy'} src={src} alt={big?item.title:''}/>
  if(big&&main.ext==='MP4')return <video controls playsInline autoPlay muted poster={item.thumb} src={call(main.path)} aria-label={item.title}/>
  if(big&&['JPG','PNG','GIF','SVG'].includes(main.ext)&&group!=='web'&&group!=='production'&&!key.includes('/avatar'))return pic(call(main.path),group==='logos'||group==='embroidery'?'bs-fit':'')
  if(big&&group==='social'&&key.includes('/avatar'))return pic(call(main.path),'bs-circle')
  if(item.thumb)return pic(item.thumb,group==='social'&&key.includes('/avatar')?'bs-circle':'')
  if(group==='logos'||group==='embroidery')return pic(call(first(item,'SVG').path),'bs-fit')
  if(group==='fonts'){
    const family=key.includes('suzu-logo')?'SuzuLogo':key.includes('suzu-display')?'SuzuDisplay':key.includes('cormorant')?'CG':'DM'
    return <span aria-hidden="true" style={{fontFamily:family,fontStyle:key.includes('italic')?'italic':'normal',fontWeight:key.includes('bold')?700:400}} className="bs-spec">{family==='SuzuLogo'?'@':family==='SuzuDisplay'?'ABC':key.includes('ofl')?'OFL':key.includes('guide')?'@ # *':'Aa'}</span>
  }
  if(key==='web/palette')return <div className="bs-stripes">{palette.map(([name,col])=><span key={name} style={{background:col}}/>)}</div>
  if(key==='web/app-icons'||key==='web/favicon')return pic(call('web/favicon.svg'),'bs-icon')
  if(group==='motion')return pic(logo('lockup','light'),'bs-fit')
  const mark=key.includes('symbol')?'symbol':/stitch|wordmark|signature/.test(key)?'wordmark':'lockup'
  return pic(logo(mark,keyed(item)?'white':/black|stitch/.test(key)?'black':'bronze'),'bs-fit')
}
function Lightbox({item,close,items,set,format}){
  const ref=useRef(null)
  const idx=items.indexOf(item), group=groupOf(item)
  function move(i){set(items[(idx+i+items.length)%items.length])}
  useEffect(()=>{
    const panel=ref.current
    panel.showModal()
    return ()=>panel.close()
  },[])
  useEffect(()=>{ref.current.scrollTop=0},[item])
  const pdf=first(item,'PDF')
  return <dialog className="bs-dialog" ref={ref} aria-labelledby="bs-asset-title" onCancel={close}
    onClick={e=>{if(e.target===ref.current)close()}}
    onKeyDown={e=>{if(e.target.tagName!=='VIDEO'&&idx>=0&&items.length>1){if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1)}}}>
    <div>
      <div className="bs-tools">
        {idx>=0&&items.length>1&&<><button aria-label="Previous design" onClick={()=>move(-1)}><ChevronLeft/></button>
          <span>{idx+1} / {items.length}</span><button aria-label="Next design" onClick={()=>move(1)}><ChevronRight/></button></>}
        <button className="bs-close" aria-label="Close preview" onClick={close}><X/></button>
      </div>
      <div className="bs-inspect" key={item.key}>
        <div className={'bs-view '+(keyed(item)?'bs-dark':'')}><Preview item={item} big/></div>
        <div className="bs-notes">
          <div className="bs-kicker">{names[group]}</div>
          <h3 id="bs-asset-title">{item.title}</h3><p>{item.note}</p>
          {pdf&&<PdfLinks key={pdf.path} src={call(pdf.path)} save={call(pdf.path,true)} name={fileName(pdf)}/>}
          {group==='embroidery'&&!pdf&&<a className="bs-inline" href={call('embroidery/sew-out-proof.pdf')} target="_blank" rel="noreferrer">Read shop instructions <ArrowUpRight size={15}/></a>}
          <div className="bs-dlrows">{item.files.filter(f=>f!==pdf).map(f=><Save key={f.path} file={f} className={format===f.ext?'bs-chosen':''} aria-label={'Download '+fileName(f)}>
            <b>{f.ext}</b><span>{f.size} · {size(f.bytes)}</span>
          </Save>)}</div>
        </div>
      </div>
    </div>
  </dialog>
}
function LogoStudio({catalog,show}){
  const [mark,choose]=useState('lockup'),[tone,tint]=useState('bronze'),[surface,paint]=useState('auto')
  const item=byKey(catalog,'logos/'+mark+'-'+tone)
  const ground=surface==='auto'?(keyed(item)?'dark':'light'):surface
  return <section className="bs-section" id="bs-logo">
    <div className="bs-title"><div><div className="bs-kicker">01   /   Identity</div><h2>Logo <i>studio.</i></h2></div>
      <Save file={catalog.kits.logos} className="bs-inline">Logos & web · ZIP</Save></div>
    <div className="bs-lab">
      <div className={'bs-stage ground-'+ground}>
        <button aria-label={'Enlarge '+item.title} onClick={()=>show(item)}><img className={'bs-mark-'+mark} src={logo(mark,tone)} alt={item.title}/><Expand size={19}/></button>
        <div className="bs-surface"><span>Background</span>
          {typed('Preview background',{auto:'Auto',light:'Ivory',dark:'Bronze',grid:'Grid'},surface,paint)}
        </div>
      </div>
      <div className="bs-direct">
        <span className="bs-kicker">Mark</span>
        {typed('Logo design',marks,mark,choose)}
        <span className="bs-kicker">Color</span>
        <div className="bs-tones" role="group" aria-label="Logo color">{Object.entries(colors).map(([k,[name,bg]])=>
          <button key={k} aria-pressed={k===tone} onClick={()=>tint(k)}><span style={{background:bg}}/>{name}</button>)}</div>
        <div aria-live="polite"><p>{item.note.split(' Transparent')[0]}</p>
          {((ground==='dark')!==keyed(item))&&ground!=='grid'&&<small>Low contrast here. Try the Auto background.</small>}</div>
        <div className="bs-filebar">{item.files.map(f=><Save file={f} key={f.path} aria-label={'Download '+fileName(f)}>
          {f.ext==='PNG'?f.ext+' '+f.size.split(' ')[0]:f.ext}</Save>)}</div>
        <small>The preview background stays out of your download.</small>
      </div>
    </div>
  </section>
}
function MediaStudio({catalog,show}){
  const [banner,set]=useState('garden'),[crop,cropTo]=useState('tv')
  const selected=byKey(catalog,'youtube/banner-'+banner)
  const short=byKey(catalog,'motion/tulsa-opening-short')
  return <section className="bs-section" id="bs-media">
    <div className="bs-title"><div><div className="bs-kicker">02   /   Social & film</div><h2>Made for <i>the screen.</i></h2></div>
      <Save className="bs-inline" file={catalog.kits.social}>Social & YouTube · ZIP</Save></div>
    <div className="bs-media">
      <div>
        <div className="bs-banner">
          <div className={'bs-crop bs-'+crop}><img src={call(selected.files[0].path)} alt={selected.title+' · '+crop+' crop'}/>{crop==='tv'&&<span/>}</div>
        </div>
        <div className="bs-split">
          {typed('Banner artwork',{garden:'Garden',olive:'Olive'},banner,set)}
          {typed('YouTube preview',{tv:'TV',desktop:'Desktop',mobile:'Phone'},crop,cropTo)}
        </div>
        <h3>YouTube channel art</h3>
        <p>The outline shows the shared center. Check the approximate device crops here, then confirm them in YouTube Studio. The full file is 2560 × 1440.</p>
        <Save file={selected.files[0]} className="bs-inline">Download {banner} banner</Save>
      </div>
      <div className="bs-reel">
        <button onClick={()=>show(short)} aria-label="Play the opening Short">
          <img src={short.thumb} alt="Tulsa opening Short"/><span><Play size={21} fill="currentColor"/></span>
        </button>
        <div><h3>Opening Short</h3><p>15 seconds · vertical · silent</p>
          <Save className="bs-inline" file={short.files[0]}>Download MP4</Save></div>
      </div>
    </div>
  </section>
}
function Typography({catalog,show}){
  const [sample,tryText]=useState('Garden suite 04'),[tone,copy]=useState(''),[key,change]=useState('@')
  const [mode,setMode]=useState('HEX')
  const timer=useRef()
  useEffect(()=>()=>clearTimeout(timer.current),[])
  async function select(name,value){
    try{await navigator.clipboard.writeText(value);copy(name)}
    catch{copy('Select the value to copy it manually.')}
    clearTimeout(timer.current);timer.current=setTimeout(()=>copy(''),2200)
  }
  return <section className="bs-section" id="bs-type">
    <div className="bs-title"><div><div className="bs-kicker">03   /   Typography & color</div><h2>In SUZU’s <i>hand.</i></h2></div>
      <Save file={catalog.kits.type} className="bs-inline">All fonts & licenses · ZIP</Save></div>
    <div className="bs-fonts">
      <div>
        <div className="bs-letters"><span role="img" aria-label={key==='#'?'Full SUZU logo':key==='@'?'SUZU wordmark':'Dotted U'} className={key==='*'?'bs-glyph':''}>{key}</span></div>
        <h3>SUZU Logo</h3>
        {typed('Logo font shortcuts',{'@':'@ Name','#':'# Full logo','*':'* Symbol'},key,change)}
        <p>Type one shortcut in the logo font. For a clay or copper dot, use the original two-color artwork.</p>
        <Save className="bs-inline" file={first(byKey(catalog,'fonts/suzu-logo'),'TTF')}>Logo font · TTF</Save>
      </div>
      <div>
        <div className="bs-letters bs-display"><span style={{fontSize:Math.min(13,108/Math.max(1,sample.length))+'cqw'}}>{sample||'SUITE 04'}</span></div>
        <h3>SUZU Display</h3>
        <input maxLength={26} aria-label="Try SUZU Display" value={sample} onChange={e=>tryText(e.target.value.replace(/[^a-zA-Z0-9 .,!?'&/+-]/g,''))} placeholder="Type a short heading" autoComplete="off" spellCheck={false}/>
        <p>Try a room name or a short heading in these custom capitals. Install the TTF in Font Book on your Mac.</p>
        <Save className="bs-inline" file={first(byKey(catalog,'fonts/suzu-display'),'TTF')}>Display font · TTF</Save>
      </div>
    </div>
    <div className="bs-split"><h3>Color palette</h3>{typed('Color format',{HEX:'HEX',RGB:'RGB',CMYK:'CMYK'},mode,setMode)}</div>
    <div className="bs-palette">{palette.map(([name,col,cmyk])=>{
      const value=mode==='HEX'?col:mode==='CMYK'?cmyk:col.slice(1).match(/../g).map(p=>parseInt(p,16)).join(' ')
      return <button key={name} onClick={()=>select(name,value)} aria-label={'Copy '+name+' '+mode+' '+value}><span style={{background:col}}/><b>{name}{tone===name?<Check size={15}/>:<Copy size={14}/>}</b><small>{value}</small></button>
    })}</div>
    <div className="bs-split">
      <p role="status">{tone?(palette.some(c=>c[0]===tone)?tone+' copied.':tone):'Select a swatch to copy its value. Confirm process colors on your print stock.'}</p>
      <button className="bs-inline" onClick={()=>show(byKey(catalog,'web/palette'))}>Swatches & CSS <ArrowUpRight size={15}/></button>
    </div>
  </section>
}
function Production({catalog,show}){
  return <section className="bs-section" id="bs-shop">
    <div className="bs-title"><div><div className="bs-kicker">04   /   Print & stitch</div><h2>Paper <i>& thread.</i></h2></div>
      <Save className="bs-inline" file={catalog.kits.print}>Production kit · ZIP</Save></div>
    <div className="bs-production">{[
      ['scrub','Uniform embroidery','Use the 90 mm wordmark for a chest placement or the 25 mm symbol for a smaller detail. The one-color DST and PES files are for a shop test. Confirm trimming and approve a sample on the actual fabric before production.',[['Shop instructions','embroidery/sew-out-proof'],['90 mm wordmark','embroidery/test-wordmark-90mm'],['25 mm symbol','embroidery/test-symbol-25mm']]],
      ['stationery','Print & stationery','Send the CMYK master for process printing or the black master for a single ink. Check paper, trim and finish with your printer. The card and uniform photos are design mockups.',[['Print master','production/print-lockup-cmyk'],['Letterhead','production/clinic-letterhead'],['Appointment card','production/appointment-card']]]
    ].map(([pic,title,copy,links])=>{
      const it=byKey(catalog,'studio/'+pic+'-concept')
      return <div key={pic}>
        <button className="bs-study" onClick={()=>show(it)} aria-label={'View '+it.title}><img src={call(it.files[0].path)} loading="lazy" alt={it.title}/><span>Concept</span></button>
        <h3>{title}</h3><p>{copy}</p>
        <div className="bs-filebar">{links.map(([str,k])=><button key={k} onClick={()=>show(byKey(catalog,k))}>{str}<ArrowUpRight size={15}/></button>)}</div>
      </div>
    })}</div>
  </section>
}
function CampaignCollections({groups,selected,choose,clear}){
  return <div className="bs-collections">
    <div className="bs-campaign-heading">
      <div><div className="bs-kicker">Browse by campaign</div><h3>Creative <i>collections.</i></h3><p>Choose a collection to see its films, artwork and available downloads.</p></div>
      {selected&&<button type="button" className="bs-inline" onClick={clear}>View all assets <X size={15} aria-hidden="true"/></button>}
    </div>
    <div className="bs-campaign-grid" role="group" aria-label="Campaign collections">
      {groups.map(group=>{
        const cover=group.items.find(i=>i.thumb)||group.items[0]
        const files=group.items.reduce((n,i)=>n+i.files.length,0)
        return <button type="button" key={group.id} className="bs-campaign-card" aria-pressed={selected===group.id} aria-label={group.label+' · '+group.items.length+' designs'} onClick={()=>choose(group.id)}>
          <span className="bs-campaign-cover" aria-hidden="true"><Preview item={cover}/></span>
          <span className="bs-campaign-info"><b>{group.label}</b><span className="bs-campaign-desc">{group.description}</span><small>{group.items.length} {group.items.length===1?'design':'designs'} · {files} {files===1?'file':'files'}</small></span>
          {selected===group.id?<Check className="bs-campaign-arrow" size={16} aria-hidden="true"/>:<ChevronRight className="bs-campaign-arrow" size={16} aria-hidden="true"/>}
        </button>
      })}
    </div>
  </div>
}
function Studio({catalog,exit,logout,leaving}){
  const [filter,choose]=useState('all'),[query,search]=useState(''),[fmt,format]=useState(''),[selected,show]=useState(null)
  const [limit,more]=useState(12),[active,highlight]=useState('logo'),[campaign,setCampaign]=useState('')
  const all=catalog.items
  const groups=useMemo(()=>campaignGroups(all),[all])
  const currentCampaign=groups.find(g=>g.id===campaign)
  const scoped=currentCampaign?currentCampaign.items:all
  const queryParts=query.toLowerCase().trim().split(/\s+/)
  const matches=it=>it.files.some(f=>(!fmt||fmt===f.ext)&&queryParts.every(q=>[it.title,it.note,names[groupOf(it)],f.path,f.size].join(' ').toLowerCase().includes(q)))
  const results=scoped.filter(it=>matches(it)&&(filter==='all'||groupOf(it)===filter))
  const formats=[...new Set(scoped.flatMap(i=>i.files.map(f=>f.ext)))].sort()
  const kit=catalog.kits.complete
  const [fontError,setError]=useState(false)
  useEffect(()=>{
    let alive=true
    const local=['Logo','Display'].map(f=>new FontFace('Suzu'+f,'url("'+call('fonts/suzu-'+f.toLowerCase()+'.woff2')+'") format("woff2")'))
    local.forEach(face=>face.load().then(loaded=>{if(alive)document.fonts.add(loaded)}).catch(()=>{if(alive)setError(true)}))
    return ()=>{alive=false;local.forEach(face=>document.fonts.delete(face))}
  },[])
  useEffect(()=>{
    function update(){
      const chapter=Object.keys(chapters).filter(k=>document.getElementById('bs-'+k)?.getBoundingClientRect().top<=145).pop()
      highlight(chapter||'logo')
    }
    update();window.addEventListener('scroll',update,{passive:true})
    return ()=>window.removeEventListener('scroll',update)
  },[])
  function jump(to){document.getElementById('bs-'+to)?.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}
  function reset(){setCampaign('');search('');choose('all');format('');more(12)}
  function openCampaign(id){
    search('');choose('all');format('');more(12);setCampaign(id)
    // Bring the selected collection into view on mobile without changing the owner hash.
    requestAnimationFrame(()=>document.getElementById('bs-asset-results')?.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}))
  }
  const film=byKey(catalog,'motion/suzu-logo-reveal')
  return <>
    <div className="bs-wrap bs-head"><button onClick={exit}><ArrowLeft size={17}/> Owner library</button>
      <img alt="SUZU" src="/suzu/suzu-wordmark-bronze.svg"/><button onClick={logout} disabled={leaving}>Sign out <LogOut size={16}/></button>
    </div>
    <div className="bs-hero bs-wrap">
      <div className="bs-story">
        <div className="bs-kicker"><span/> Private collection</div>
        <h1>Brand <i>studio.</i></h1>
        <p>Choose a logo for a uniform, preview a channel banner or download the full SUZU collection.</p>
        <Save className="bs-primary" file={kit}>Download full kit</Save>
        <small>{kit.count} files · {size(kit.bytes)} · ZIP</small>
        <button className="bs-inline bs-browse-campaigns" onClick={()=>jump('library')}>Browse campaign collections <ChevronRight size={16} aria-hidden="true"/></button>
      </div>
      <button className="bs-cover" onClick={()=>show(film)} aria-label="Play SUZU logo reveal">
        <img src={call('studio/stationery-concept.jpg')} alt="SUZU stationery concept with a clay dot on textured paper" fetchPriority="high"/>
        <span><Play size={14} fill="currentColor"/> Play logo reveal</span>
      </button>
    </div>
    <div className="bs-rail" role="navigation" aria-label="Brand sections"><div className="bs-wrap">
      <select className="bs-jump" value="" aria-label="Jump to a brand section" onChange={e=>jump(e.target.value)}>
        <option disabled value="">{chapters[active]} · Jump to</option>
        {Object.entries(chapters).map(([id,text])=><option key={id} value={id}>{text}</option>)}
      </select>
      {Object.entries(chapters).map(([id,text])=><button key={id} aria-current={active===id?'location':undefined} onClick={()=>jump(id)}>{text}</button>)}
      <a href={call('studio/suzu-brand-guide.pdf')} target="_blank" rel="noreferrer">Brand guide <ArrowUpRight size={15}/></a>
    </div></div>
    <div className="bs-wrap">
      <LogoStudio {...{catalog,show}}/>
      <MediaStudio {...{catalog,show}}/>
      {fontError&&<p role="status">Font previews are unavailable. Open the type specimen from All assets to check the lettering.</p>}
      <Typography {...{catalog,show}}/>
      <Production {...{catalog,show}}/>
      <section className="bs-section" id="bs-library">
        <div className="bs-title"><div><div className="bs-kicker">05   /   The collection</div><h2>All <i>assets.</i></h2></div>
          <span>{all.length} designs · {kit.count} files</span></div>
        <CampaignCollections groups={groups} selected={campaign} choose={openCampaign} clear={reset}/>
        <div id="bs-asset-results" className="bs-collection-selection">
          <div><div className="bs-kicker">{currentCampaign?'Selected collection':'Browse the library'}</div><h3>{currentCampaign?currentCampaign.label:'All assets'}</h3></div>
          {currentCampaign&&<button type="button" className="bs-inline" onClick={reset}>Clear collection <X size={15} aria-hidden="true"/></button>}
        </div>
        <div className="bs-filters">
          <label><Search size={18}/><input type="search" value={query} aria-label="Search brand assets" placeholder={currentCampaign?'Search this collection…':'Search logos, films, campaigns…'} onChange={e=>{search(e.target.value);more(12)}}/></label>
          <select value={fmt} aria-label="File format" onChange={e=>{format(e.target.value);more(12)}}><option value="">All formats</option>{formats.map(f=><option key={f}>{f}</option>)}</select>
          <button className="bs-inline" onClick={reset}><RotateCcw size={15}/> Reset</button>
        </div>
        <div className="bs-categories" role="group" aria-label="Asset categories">{Object.entries({all:'All',...names}).filter(([k])=>k==='all'||scoped.some(i=>groupOf(i)===k)).map(([k,v])=>
          <button key={k} aria-pressed={filter===k} onClick={()=>{choose(k);more(12)}}>{v} <span>{scoped.filter(i=>(k==='all'||groupOf(i)===k)&&matches(i)).length}</span></button>)}</div>
        <p className="bs-results" role="status">{results.length?results.length+' matching '+(results.length===1?'design':'designs'):'No matches. Try a different format or reset your search.'}</p>
        <div className="bs-grid">
          {results.slice(0,limit).map(item=>{
            const f=first(item,fmt)||prefer(item)
            return <article key={item.key}>
              <button className="bs-pick" onClick={()=>show(item)} aria-label={'Preview '+item.title}>
                <div className={'bs-tile '+(keyed(item)?'bs-dark':'')}><Preview item={item}/>
                {f.ext==='MP4'?<Play size={18} fill="currentColor"/>:<Expand size={16}/>}</div>
                <b>{item.title}</b>
              </button>
              <div className="bs-split">
                <button className="bs-rowformats" aria-label={'Show formats for '+item.title} onClick={()=>show(item)}>{[...new Set(item.files.map(f=>f.ext))].join(' · ')}{item.files.length>1?'  ('+item.files.length+')':''}</button>
                <Save file={f} aria-label={'Download '+fileName(f)}>{f.ext}</Save>
              </div>
            </article>
          })}
        </div>
        {limit<results.length&&<button className="bs-more" onClick={()=>more(n=>n+12)}>Show {Math.min(results.length-limit,12)} more</button>}
        {!results.length&&<button className="bs-more" onClick={reset}>Show all designs</button>}
        <div className="bs-packages"><h3>Download by use</h3>
          <div>{Object.entries(collections).map(([k,v])=><Save key={k} file={catalog.kits[k]}><span>{v}<small>{catalog.kits[k].count} files · {size(catalog.kits[k].bytes)} · ZIP</small></span></Save>)}</div>
        </div>
      </section>
    </div>
    {selected&&<Lightbox item={selected} close={()=>show(null)} items={results} set={show} format={fmt}/>}
  </>
}
export default function BrandStudio({exit,logout,leaving,lock}){
  const [catalog,save]=useState(null),[failed,error]=useState(false),[count,attempt]=useState(0)
  useEffect(()=>{
    const task=new AbortController()
    fetch(call('catalog.json'),{cache:'no-store',signal:task.signal}).then(async r=>{
      if(r.status===401)return lock('Please sign in again.')
      if(!r.ok)throw Error()
      const data=await r.json()
      if(!task.signal.aborted)save(data)
    }).catch(()=>{if(!task.signal.aborted)error(true)})
    return ()=>task.abort()
  },[count])
  return <div className="bs">
    {catalog?<Studio {...{catalog,exit,logout,leaving}}/>:<div className="bs-wrap bs-head">
      <button onClick={exit}><ArrowLeft size={17}/> Owner library</button>
      <p role="status">{failed?'Couldn’t open the studio.':'Opening the brand studio…'}</p>
      {failed&&<button onClick={()=>{error(false);attempt(n=>n+1)}}>Try again</button>}
    </div>}
  </div>
}
