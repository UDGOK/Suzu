import {motionPreference} from './MotionPreference'
import {filmTrack} from './RoomFilm'

// All reading positions come from the layout, including when text is enlarged.
// A frame is requested only in response to scroll, focus, hover or a resize.
const limit=x=>Math.min(1,Math.max(0,x))
const smooth=x=>{const t=limit(x);return t*t*(3-2*t)}
const mask=(effect,p)=>{
  const x=100*(1-p)
  if(p>=1)return 'none'
  if(effect==='doors')return 'inset(0 '+x/2+'%)'
  if(effect==='lens')return 'circle('+p*82+'% at 51% 46%)'
  if(effect==='turn')return 'inset(0 0 0 '+x+'%)'
  if(effect==='rise')return 'inset('+x+'% 0 0)'
  return 'none'
}

export function movePod(svg,closed){
  const [left,right]=svg.children[1].children
  const offset=163*(1-closed)
  left.setAttribute('transform','translate('+(-offset)+' 0)')
  right.setAttribute('transform','translate('+offset+' 0)')
  const glass=svg.lastElementChild
  glass.setAttribute('clip-path',closed===1?'none':'url(#pod-sides)')
  glass.setAttribute('opacity',smooth(closed))
  svg.style.visibility=closed===0?'hidden':'visible'
}

export function bindReading(root,effect){
  // Quiet visits start silent even after a visitor played music elsewhere.
  if(effect==='quiet'){
    document.getElementById('suzu-garden-music')?.pause()
    return
  }
  const select=s=>root.querySelector(s)
  const all=s=>Array.from(root.querySelectorAll(s))
  const top=select('.rd-top'), cover=select('.rd-cover'), scene=select('.rd-view img')
  const caption=select('.rd-copy'), line=select('.rd-progress'), more=select('.rd-next')
  const media=select('.rd-window'), frames=all('.rd-frame'), nav=all('.rd-nav a')
  const pod=select('.rd-window .pod-doors')
  const stack=select('#begin'), directory=stack.classList.contains('rd-directory')
  const rows=all(directory?'.rd-row':'.rd-step')
  const reduce=motionPreference()
  const film=filmTrack(root)
  const screening=select('.rd-screening'), heroFilm=select('.rd-cover .room-film')
  const podFilm=select('.rd-window [data-film="scan"]')
  const gardenFilm=select('.rd-window [data-film="garden"]')
  const saveData=!!navigator.connection?.saveData
  if(saveData)all('.room-film').forEach(video=>video.hidden=true)
  const tiny=matchMedia('(max-width: 799px)')
  const eventGroup=new AbortController()
  function on(el,type,fn){el.addEventListener(type,fn,{passive:true,signal:eventGroup.signal})}
  // The pod poster is closed. While downloading, show the existing doors
  // beneath it until the first scroll-selected frame is decoded.
  if(podFilm)on(podFilm,'seeked',()=>{podFilm.dataset.ready='true'})
  let frame=0, focus=-1, last=-1
  function request(){if(!frame)frame=requestAnimationFrame(render)}
  function render(){
    frame=0
    const h=window.innerHeight, y=window.scrollY, small=tiny.matches
    const gentle=reduce.matches, hero=cover.getBoundingClientRect(), screen=media.getBoundingClientRect()
    const topSize=top.offsetHeight
    let anchor=small?Math.max(h*.5,(h+Math.min(h*.55,screen.bottom))/2):(h+topSize)/2
    // For long steps align the doors with the start of the text, even in
    // landscape or with larger text. An anchor jump must reach a full stop.
    if(pod)anchor=topSize+(small&&getComputedStyle(stack).display==='block'?screen.height:0)
    const positions=rows.map(row=>{
      const b=row.getBoundingClientRect()
      return pod?b.top:b.top+b.height/2
    })
    if(directory){
      // Even a short directory should show the first photo on arrival and
      // reach the last one before the list scrolls off the screen.
      const start=stack.getBoundingClientRect().top-topSize
      const first=positions[0]-start, lastRow=positions[positions.length-1]-start
      const remaining=document.documentElement.scrollHeight-h-y-start
      const travel=Math.max(1,Math.min(lastRow-first,remaining))
      anchor=first+(lastRow-first-travel)*limit(-start/travel)
    }
    const bottom=more?.getBoundingClientRect()
    const ratio=limit((y-root.offsetTop)/Math.max(1,root.offsetHeight-h))
    const pass=limit(-hero.top/hero.height)
    const pin=screening?.getBoundingClientRect()
    const hasScrolled=(pin||hero).top<-34
    if((top.dataset.solid==='true')!==hasScrolled)top.dataset.solid=String(hasScrolled)
    line.style.transform='scaleX('+ratio+')'
    if(hero.bottom>-h*.5){
      if(pin){
        const progress=gentle?0:limit(-pin.top/Math.max(1,pin.height-hero.height))
        if(!gentle)film.seek(heroFilm,progress)
        if(screening.dataset.room==='energy'){
          const opened=smooth((progress-.08)/.77)
          screening.style.setProperty('--rd-frame',1-opened)
          screening.style.setProperty('--rd-shadow',smooth((opened-.15)/.33))
          screening.dataset.wide=String(opened>.41)
        }
      }
      scene.style.transform=gentle||pin?'none':'translate3d(0,'+pass*14+'%,0) scale('+(1.01+.1*pass)+')'
      caption.style.transform=gentle?'none':'translateY('+(-48*pass)+'px)'
      caption.style.opacity=gentle?1:1-.8*smooth((pass-.45)/.5)
    }
    if(bottom){
      const value=limit((h-bottom.top)/(h+bottom.height))
      more.querySelector('img').style.transform=gentle?'none':'scale('+(1.14-.13*value)+')'
    }
    const step=positions.reduce((closest,pos,i)=>Math.abs(pos-anchor)<Math.abs(positions[closest]-anchor)?i:closest,0)
    const current=focus<0?step:focus
    if(current!==last){
      rows.forEach((row,i)=>{
        row.dataset.current=String(i===current)
        if(nav[i])nav[i].setAttribute('aria-current',i===current?'step':'false')
      })
      last=current
    }
    if(pod){
      // The same view spans stepping in, closing the doors and stepping out.
      const progress=i=>smooth(((anchor-positions[i])/(positions[i+1]-positions[i])-.19)/.62)
      const closed=gentle?Number(current===3):progress(2)-progress(3)
      movePod(pod,closed)
      if(!gentle&&anchor>positions[1]-h*.5&&screen.bottom>0)film.seek(podFilm,1-closed)
    }
    const entrance=smooth((h-screen.top)/Math.max(1,h*.72))
    media.style.clipPath=gentle||entrance===1?'none':'inset(0 '+(1-entrance)*7+'% 0 '+(1-entrance)*7+'% round '+(1-entrance)*43+'% '+(1-entrance)*43+'% 0 0)'
    const offset=i=>(anchor-positions[i])/Math.max(1,i?positions[i]-positions[i-1]:h)
    for(let i=0;i<frames.length;i++){
      const node=frames[i], photo=node.firstElementChild
      const along=offset(i)
      let p=i===0?1:smooth((along+.78)/.56)
      if(directory||gentle)p=i===(pod?Math.min(current,2):current)?1:0
      node.style.opacity=directory||effect==='light'||pod?p:p>0?1:0
      node.style.clipPath=directory||gentle?'none':mask(effect,p)
      if(!gentle&&gardenFilm&&node.contains(gardenFilm)&&screen.top<h*1.3&&screen.bottom>0&&along>=-1.15){
        film.seek(gardenFilm,limit((along+.66)/1.26))
      }
      const shift=limit(along+.75)
      photo.style.transform=gentle||pod?'none':'scale('+(1.025+.1*(i%2===0?shift:1-shift))+')'
      const light=node.querySelector('.rd-light')
      if(light)light.style.transform='translate3d(0,'+(limit(along+.5)*100-50)+'%,0)'
    }
    if(!directory){
      for(let i=0;i<rows.length;i++){
        const along=offset(i)
        const inner=rows[i].firstElementChild
        const travel=Math.max(-1,Math.min(1,along))
        inner.style.transform=gentle?'none':'translateY('+(-18*travel)+'px)'
        inner.querySelector('aside').style.transform=gentle?'none':'translateY('+(1-smooth((along+.49)/.52))*30+'px)'
      }
    }
  }
  if(directory){
    rows.forEach((row,i)=>{
      const active=()=>{focus=i;request()}
      const release=()=>{focus=-1;request()}
      on(row,'pointerenter',event=>{if(event.pointerType==='mouse')active()})
      on(row,'pointerleave',release)
      on(row,'focusin',active)
      on(row,'focusout',release)
      on(row,'toggle',request)
    })
  }
  on(window,'scroll',()=>{focus=-1;request()})
  on(window,'resize',request)
  on(reduce,'change',request)
  const observer=new ResizeObserver(()=>{
    if(screening?.dataset.room==='energy')screening.style.setProperty('--rd-text-height',caption.offsetHeight+'px')
    request()
  })
  if(screening?.dataset.room==='energy')observer.observe(caption)
  observer.observe(root)
  observer.observe(stack)
  const notes=select('[data-reveal]')
  let seen
  if(notes&&'IntersectionObserver' in window){
    seen=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting)return
      seen.disconnect()
      if(!reduce.matches)notes.animate([{transform:'translateY(26px)'},{transform:'none'}],{duration:550,easing:'cubic-bezier(.2,.65,.2,1)'})
    })
    seen.observe(notes)
  }
  render()
  return ()=>{film.destroy();cancelAnimationFrame(frame);observer.disconnect();seen?.disconnect();eventGroup.abort()}
}
