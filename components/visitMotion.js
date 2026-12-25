import {filmTrack} from './RoomFilm'
import {motionPreference} from './MotionPreference'

// The scroll position is the source of truth. The optional guided player moves
// the same page as the visitor would. No wheel or touch scrolling is trapped.
const clamp = x => Math.max(0,Math.min(1,x))
const ease = x => x*x*(3-2*x)
const between = (a,b,x) => ease(clamp((x-a)/(b-a)))
export function mountVisit(root){
  const $=selector=>root.querySelector(selector)
  const all=selector=>Array.from(root.querySelectorAll(selector))
  const reduce=motionPreference()
  const film=filmTrack(root)
  const listeners=new AbortController()
  const on=(el,event,handler,options={})=>el.addEventListener(event,handler,{...options,signal:listeners.signal})
  const shell=$('#hero'), mast=$('#mast'), startBtn=$('.watch'), enter=$('.enter-room')
  const path=$('.journey'), pin=$('.stage'), copy=$('.visit-caption'), chrome=$('.visit-controls')
  const labels=all('.chapter')
  const frames=all('.still').map((f,i)=>({f,pic:f.firstElementChild,label:labels[i],video:f.querySelector('.room-film')}))
  const n=frames.length, stop=n+.36
  const arrival=$('#hero .room-film')
  const studio=$('.suite-arch')
  const doorTitle=$('.door-title')
  const portals=$('.portals')
  const mini=$('.sound-dock'), message=$('.sound-notice'), audio=document.getElementById('suzu-garden-music')
  const playIcon=$('.play-toggle svg path')
  const soundBtn=$('.visit-head .sound-switch'), listen=$('.listen'), playBtn=$('.play-toggle')
  const timer=$('.running-time'), segments=all('.route button'), lines=all('.route i')
  const heroCopy=$('.garden-copy'), foot=$('.scene-foot'), garden=$('.garden-scene')
  const cue=$('.first-room')
  const seconds=8, entrySeconds=5.6
  let base=0, unit=1, t=0, chapter=-1, raf=0, startedAt=0, from=0
  let guiding=false, wantMusic=false, pausedWithSound=false, noticeTimer
  const timeFor = x => x<=1 ? x*entrySeconds : entrySeconds+(x-1)*seconds
  const total = timeFor(stop)
  const positionFor = s => s<=entrySeconds ? s/entrySeconds : 1+(s-entrySeconds)/seconds
  const format=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
  const musicOn=()=>!audio.paused&&!audio.ended
  function soundState() {
    const on=musicOn()
    if(soundBtn.getAttribute('aria-pressed')!==String(on)){
      soundBtn.setAttribute('aria-pressed',String(on))
      listen.setAttribute('aria-pressed',String(on))
      listen.lastElementChild.textContent=on?'Music off':'Music only'
      soundBtn.lastElementChild.textContent=on?'Music on':'Music off'
    }
    const dockVisible=on&&((chapter===0&&t>.11)||scrollY>base+unit*stop+30)
    if(mini.hidden===dockVisible)mini.hidden=!dockVisible
  }
  function music(on){
    wantMusic=on
    if(!on){audio.pause();soundState();return}
    if(audio.error)audio.load()
    message.textContent=''
    audio.play().catch(err=>{
      if(!wantMusic||err.name==='AbortError')return
      wantMusic=false
      soundState()
      message.textContent='Music couldn’t start. Tap the music control to try again.'
      clearTimeout(noticeTimer)
      noticeTimer=setTimeout(()=>message.textContent='',4600)
    })
  }
  for(const ev of ['play','pause','ended','error'])on(audio,ev,soundState)
  on(soundBtn,'click',()=>{pausedWithSound=false;music(!musicOn())})
  on(listen,'click',()=>{pausedWithSound=false;music(!musicOn())})
  on(mini,'click',()=>{pausedWithSound=false;music(false)})
  const done=()=>t>=stop-.003
  function controlState(){
    const openingAction=guiding?'Pause visit':'Play with music'
    if(startBtn.lastElementChild.textContent!==openingAction){
      startBtn.lastElementChild.textContent=openingAction
      startBtn.querySelector('path').setAttribute('d',guiding?'M6 5h4v14H6ZM14 5h4v14h-4Z':'M6.5 4 20 12 6.5 20Z')
    }
    const text = guiding?'Pause visit':done()?'Replay visit':t>1.2?'Resume visit':'Play visit'
    if(playBtn.dataset.label!==text){
      playBtn.dataset.label=text
      playIcon.setAttribute('d',guiding?'M6 5h4v14H6ZM14 5h4v14h-4Z':'M6.5 4 20 12 6.5 20Z')
      playBtn.lastElementChild.textContent=text
    }
    const clock=format(Math.min(total,timeFor(t)))+' / '+format(total)
    if(timer.textContent!==clock)timer.textContent=clock
  }
  function updateActive(next){
    if(next===chapter)return
    const focused=document.activeElement
    const wasHero=shell.contains(focused)||mast.contains(focused)
    const wasInside=chrome.contains(focused)||copy.contains(focused)
    chapter=next
    mast.inert=shell.inert=chapter>0
    chrome.inert=chapter===0
    if(chapter>0&&mast.classList.contains('open'))$('.menu').click()
    for(let i=0;i<n;i++){
      const active=chapter===i+1
      frames[i].label.inert=frames[i].f.inert=!active
      segments[i].setAttribute('aria-current',active?'step':'false')
    }
    if(chapter===1&&wasHero)playBtn.focus({preventScroll:true})
    if(!chapter&&wasInside)startBtn.focus({preventScroll:true})
    const forward=$('.visit-arrows button:last-child')
    forward.setAttribute('aria-label',chapter===n?'Continue to care':'Next stop')
  }
  function paint(){
    raf=0
    t=clamp((scrollY-base)/(unit*stop))*stop
    const still=reduce.matches
    const index=Math.floor(t)
    const local=t-index
    const x=index===0?clamp((local-.2)/.65):clamp((local-.50)/.44)
    const eased=still?Number(x>=.5):ease(x)
    const current=Math.min(n,index+Number(x>=.5))
    updateActive(current)
    const entry=still?+!!current:between(.09,.53,t)
    const revealed=still?+!!current:between(.34,.65,t)
    heroCopy.style.opacity=foot.style.opacity=1-entry
    heroCopy.style.translate='0 '+(-44*entry)+'px'
    if(!still && t<1 && garden.dataset.photo==='Conservatory')film.seek(arrival,clamp(t/.79))
    // A different camera path for each featured room. The garden tracks
    // forward, the pod opens along its centerline, the suite expands from an arch.
    const suiteProgress=between(7.09,7.47,t)
    const onPaper=!still && current===7 && suiteProgress<.25
    if(pin.classList.contains('on-paper')!==onPaper)pin.classList.toggle('on-paper',onPaper)
    shell.style.visibility=t>=1?'hidden':'visible'
    chrome.style.opacity=revealed
    chrome.style.visibility=chapter?'visible':'hidden'
    const portal= !still && frames[index]?.f.dataset.room==='consult' && eased>0 && eased<1
    portals.hidden=!portal
    if(portal){
      const amount=100*eased
      portals.firstChild.style.transform='translate3d(-'+amount+'%,0,0)'
      portals.lastChild.style.transform='translate3d('+amount+'%,0,0)'
      portals.style.opacity=between(0,.18,x)*(1-between(.72,1,x))
    }
    for(let i=0;i<n;i++){
      const {f,pic,label,video}=frames[i]
      const step=i+1
      const incoming=step===index+1
      const visible=step===index||incoming
      if(f.hidden===visible)f.hidden=!visible
      if(visible){
        const p=clamp((t-step+ .64)/1.64)
        const scale=still?1:1.015+(i%2 ? 1-p : p)*(step===n?.24:f.dataset.room==='scan'?.067:.126)
        if(video && !still){
          const at=t-step
          const progress=f.dataset.room==='scan'?clamp((at+.015)/.535):clamp((at+.16)/.78)
          film.seek(video,progress)
          if(f.dataset.room==='scan'){
            const split=between(-.02,.143,at)
            doorTitle.style.opacity=1-split
            doorTitle.style.setProperty('--split',split*19+'vw')
          }
          if(f.dataset.room==='energy'){
            // Drive the frame and its lighting with the same eased position.
            studio.style.setProperty('--open',suiteProgress)
            f.style.setProperty('--shade',between(7.125,7.27,t))
          }
        }else pic.style.transform='scale('+scale+')'
        f.style.opacity=(incoming&&!portal)?eased:1
        f.style.clipPath=incoming&&portal?'inset(0 '+(49.99*(1-eased))+'%)':'none'
        const facial=f.querySelector('.cleansing'),light=f.querySelector('.photo-light')
        if(facial){
          facial.style.opacity=still?'0':between(step+.39,step+.59,t)
          facial.style.transform='scale('+(still?1:1+.12*clamp(t-step+.16))+')'
        }
        if(light){
          light.style.opacity=still?0:between(step-.17,step,t)*(1-between(step+.32,step+.53,t))
          light.style.transform='translateY('+(-30+64*clamp((t-step+.2)/.75))+'vh)'
        }
      }
      const active=step===chapter
      if(label.hidden===active)label.hidden=!active
      if(active){
        const doors=!!video&&f.dataset.room==='scan'&&!still
        const fadeIn=still?1:doors?between(step+.129,step+.255,t):between(i===0?.44:step-.38,step-.12,t)
        const fadeOut=still||step===n?0:between(step+.53,step+.81,t)
        const interacting=label.contains(document.activeElement)||label.querySelector('dialog[open]')
        if(doors&&interacting)doorTitle.style.opacity=0
        label.style.opacity=still||interacting?1:Math.max(doors?0:.64,fadeIn*(1-fadeOut))
        label.style.visibility=doors&&!interacting&&fadeIn<.05?'hidden':'visible'
        label.style.transform='translate3d(0,'+(38*(1-fadeIn)-30*fadeOut)+'px,0)'
        label.querySelector('p').style.translate='0 '+(17*(1-fadeIn))+'px'
      }
      const ratio=step===1?clamp(t/1.5):step===n?clamp((t-step+.5)/.86):clamp(t-step+.5)
      lines[i].style.transform='scaleX('+ratio+')'
    }
    controlState()
    soundState()
  }
  function schedule(){if(!raf)raf=requestAnimationFrame(paint)}
  function measure(){
    const origin=path.getBoundingClientRect().top+scrollY
    base=origin+Math.max(0,-parseFloat(getComputedStyle(pin).top)||0)
    unit=(path.offsetHeight-pin.offsetHeight)/stop
    cue.style.top=base-origin+unit*1.06+'px'
    schedule()
  }
  let tick=0
  function pause(both=false){
    if(guiding&&both)pausedWithSound=musicOn()
    guiding=false
    cancelAnimationFrame(tick)
    if(both)music(false)
    controlState()
  }
  const place=(amount,instant=true)=>window.scrollTo({top:amount<=0?0:base+amount*unit,behavior:instant||reduce.matches?'instant':'smooth'})
  function drive(now){
    if(!guiding)return
    const clock=Math.min(total,from+Math.max(0,now-startedAt)/1000)
    const next=positionFor(clock)
    if(!reduce.matches||clock===total)place(next)
    else {
      const target=Math.min(n,Math.floor(next))
      if(target>chapter)place(target+.04)
    }
    if(clock>=total){
      guiding=false
      pausedWithSound=musicOn()
      music(false)
      schedule()
    }else tick=requestAnimationFrame(drive)
  }
  function play(withMusic){
    if(guiding){pause(true);return}
    if(done()){place(1);t=1;audio.currentTime=0}
    if(withMusic||pausedWithSound)music(true)
    pausedWithSound=false
    guiding=true
    startedAt=performance.now()
    from=timeFor(t)
    controlState()
    tick=requestAnimationFrame(drive)
  }
  function jump(i){
    pause()
    if(i>n){document.getElementById('care').scrollIntoView({behavior:reduce.matches?'instant':'smooth'});return}
    place(i<=0?0:i+(i===5?.283:.08),Math.abs(chapter-i)>1)
  }
  on(startBtn,'click',()=>play(true))
  on(playBtn,'click',()=>play(false))
  for(const link of [enter,$('#nav a[href="#visit"]')]){
    on(link,'click',e=>{e.preventDefault();jump(1)})
  }
  segments.forEach((b,i)=>on(b,'click',()=>jump(i+1)))
  all('.visit-arrows button').forEach((b,i)=>on(b,'click',()=>jump(chapter+(i?1:-1))))
  function interrupt(){if(guiding)pause()}
  on(window,'wheel',interrupt,{passive:true})
  on(window,'touchmove',interrupt,{passive:true})
  on(document,'pointerdown',e=>{if(e.target===document.documentElement)interrupt()})
  on(document,'click',e=>{if(e.target.closest('a,.room-details,.brief-entry'))interrupt()},{capture:true})
  on(document,'keydown',e=>{
    if(['Home','End','PageUp','PageDown','ArrowUp','ArrowDown'].includes(e.key)||e.key===' '&&!e.target.closest('button'))interrupt()
    if(e.key==='Escape'&&guiding)pause(true)
    if(chapter && scrollY <= base+unit*stop+1 && !e.target.closest('dialog') && !e.defaultPrevented &&
        ['ArrowLeft','ArrowRight'].includes(e.key)&&!e.altKey&&!e.metaKey&&!e.ctrlKey){
      e.preventDefault()
      jump(chapter+(e.key==='ArrowLeft'?-1:1))
    }
  })
  on(document,'visibilitychange',()=>{if(document.hidden)pause(true)})
  on(window,'pagehide',()=>pause(true))
  on(window,'scroll',schedule,{passive:true})
  on(window,'resize',measure)
  on(reduce,'change',()=>{pause();measure()})
  const observer=new ResizeObserver(measure)
  observer.observe(pin)
  observer.observe(path)
  measure()
  if(location.hash==='#visit')place(1.06)
  return ()=>{
    listeners.abort()
    film.destroy()
    observer.disconnect()
    guiding=wantMusic=false
    cancelAnimationFrame(tick)
    cancelAnimationFrame(raf)
    clearTimeout(noticeTimer)
    // The app shell owns playback while visitors move to a room or care page.
  }
}
