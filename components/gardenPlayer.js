// The app shell owns one transport. Route changes and visual timelines only
// subscribe to it. No network or audio context is started before a gesture.
const file='/suzu/motion/still-garden.mp3'
const period=132
const initial={status:'off',volume:48}
let current=initial
const listeners=new Set()
const enabled=()=>current.status==='playing'||current.status==='loading'
function publish(changes){
  current={...current,...changes}
  listeners.forEach(fn=>fn())
}

// The master has 240 ms of matching audio on each side of the 132 s
// cycle. Blend the duplicate samples to remove codec boundary differences
// without asking a browser to seek, restart or buffer at the loop point.
function prepare(buffer){
  const rate=buffer.sampleRate
  const length=Math.round(period*rate)
  const start=Math.floor((buffer.length-length)/2)
  const overlap=Math.floor(.12*rate)
  if(start<overlap)throw Error('Incomplete music')
  for(let ch=0;ch<buffer.numberOfChannels;ch++){
    const data=buffer.getChannelData(ch)
    for(let j=0;j<overlap;j++){
      const i=start+length-overlap+j
      const mix=.5-.5*Math.cos(Math.PI*j/(overlap-1))
      data[i]+=mix*(data[i-length]-data[i])
    }
  }
  return {buffer,start:start/rate}
}

let context,level,source,track,request,native,offset=0,began=0
let generation=0,hidden=false,idle,timeout
const gain=()=>current.volume/100
function fade(value,seconds){
  if(!level)return
  const now=context.currentTime, param=level.gain
  const from=param.value
  param.cancelScheduledValues(now)
  param.setValueAtTime(from,now)
  param.linearRampToValueAtTime(value,now+seconds)
}
function volume(value){
  publish({volume:value})
  if(value===0&&enabled())stop()
  if(native)native.volume=gain()
  if(source&&enabled()&&!hidden)fade(gain(),.12)
}
function load(){
  if(!track){
    const engine=context
    request=new AbortController()
    track=fetch(file,{signal:request.signal}).then(r=>{
      if(!r.ok)throw Error('Music unavailable')
      return r.arrayBuffer()
    }).then(data=>engine.decodeAudioData(data)).then(prepare)
  }
  return track
}
function stop(status='off'){
  generation++
  clearTimeout(timeout)
  clearTimeout(idle)
  if(native)native.pause()
  if(source){
    offset=(context.currentTime-began+period)%period
    fade(0,.09)
    source.stop(context.currentTime+.1)
    source=null
  }
  if(context)idle=setTimeout(()=>context?.suspend().catch(()=>{}),160)
  publish({status})
}
function failed(id){
  if(id!==generation)return
  request?.abort()
  track=null
  stop('error')
}
async function start(){
  if(hidden||document.hidden)return
  const id=++generation
  clearTimeout(idle)
  clearTimeout(timeout)
  publish({status:'loading'})
  // Avoid leaving the player stuck in loading after a network/OS failure.
  timeout=setTimeout(()=>failed(id),30000)
  try{
    const AudioEngine=window.AudioContext||window.webkitAudioContext
    if(!native&&!context&&AudioEngine){
      try{
        context=new AudioEngine({latencyHint:'playback'})
        level=context.createGain()
        level.gain.value=0
        level.connect(context.destination)
        context.onstatechange=resumeInterrupted
      }catch{
        context?.close().catch(()=>{})
        context=level=null
      }
    }
    if(!context){
      if(!native){
        native=new Audio(file)
        native.loop=true
        native.addEventListener('error',()=>{if(enabled())failed(generation)})
      }
      if(native.error)native.load()
      native.volume=gain()
      await native.play()
    }else{
      // Unlock synchronously in the tap handler, including on mobile Safari.
      const [,audio]=await Promise.all([context.resume(),load()])
      if(id!==generation)return
      if(!source){
        source=context.createBufferSource()
        source.buffer=audio.buffer
        source.loop=true
        source.loopStart=audio.start
        source.loopEnd=audio.start+period
        source.connect(level)
        began=context.currentTime-offset
        source.start(0,audio.start+offset)
      }
      fade(gain(),1.35)
    }
    if(id!==generation)return
    if(context&&context.state!=='running')throw Error('Audio interrupted')
    clearTimeout(timeout)
    publish({status:'playing'})
  }catch{failed(id)}
}

function set(on){
  if(on&&!enabled()){
    if(current.volume===0)volume(15)
    start()
  }
  else if(!on&&enabled())stop()
}
function visibility(away){
  if(hidden===away)return
  hidden=away
  if(!enabled())return
  if(away){
    // Pause the sample clock while away. A later manual stop always wins.
    generation++
    clearTimeout(timeout)
    if(native)native.pause()
    if(context){
      fade(0,.09)
      idle=setTimeout(()=>context?.suspend().catch(()=>{}),120)
    }
  }else start()
}
// Calls and device handoffs can interrupt the context even when the page
// never became hidden. Resume only the current opt-in, including on Safari.
function resumeInterrupted(){
  if(hidden||document.hidden||!context||current.status!=='playing')return
  if(context.state==='interrupted'||context.state==='suspended')start()
}
function mount(){
  const sync=()=>visibility(document.hidden)
  const hide=()=>visibility(true)
  sync()
  document.addEventListener('visibilitychange',sync)
  window.addEventListener('pagehide',hide)
  window.addEventListener('pageshow',sync)
  window.addEventListener('focus',resumeInterrupted)
  return ()=>{
    document.removeEventListener('visibilitychange',sync)
    window.removeEventListener('pagehide',hide)
    window.removeEventListener('pageshow',sync)
    window.removeEventListener('focus',resumeInterrupted)
    if(context)context.onstatechange=null
    stop()
    clearTimeout(idle)
    request?.abort()
    context?.close().catch(()=>{})
    context=level=native=track=request=null
    offset=0
    hidden=false
  }
}
export const garden={
  mount,enabled,set,volume,
  toggle:()=>set(!enabled()),
  subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)},
  snapshot:()=>current,
  serverSnapshot:()=>initial
}
