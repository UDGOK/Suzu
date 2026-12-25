import {motionPreference} from './MotionPreference'

export function RoomFilm({room}){
  return <video className="room-film" data-film={room} aria-hidden="true" muted
    playsInline disablePictureInPicture disableRemotePlayback controls={false}
    poster={'/suzu/motion/'+room+'.webp'} preload="none"/>
}

// Each short film is fetched once per route, just as the scene approaches.
// A local media URL keeps reverse seeks independent of HTTP range latency.
export function filmTrack(root){
  const reduce=motionPreference()
  const pending=new Map(), films=new Map()
  const controller=new AbortController()
  const options={signal:controller.signal}
  function load(room){
    if(!films.has(room)){
      const request=fetch('/suzu/motion/'+room+'.mp4',options).then(response=>{
        if(!response.ok)throw Error('Film unavailable')
        return response.blob()
      }).then(blob=>{
        if(controller.signal.aborted)return
        const url=URL.createObjectURL(blob)
        controller.signal.addEventListener('abort',()=>URL.revokeObjectURL(url),{once:true})
        return url
      })
      films.set(room,request)
    }
    return films.get(room)
  }
  function advance(video){
    if(!pending.has(video)||reduce.matches||video.seeking||!video.duration)return
    const target=Math.min(video.duration-.045,pending.get(video))
    if(Math.abs(video.currentTime-target)>.018)video.currentTime=target
  }
  function seek(video,progress){
    if(!video||reduce.matches||video.error||!root.contains(video))return
    if(!pending.has(video)){
      for(const event of ['loadedmetadata','seeked','canplay'])video.addEventListener(event,()=>advance(video),options)
      const fallback=()=>{if(!controller.signal.aborted)video.dataset.failed='true'}
      video.addEventListener('error',fallback,options)
      load(video.dataset.film).then(url=>{
        if(!url||controller.signal.aborted)return
        video.muted=true
        video.preload='auto'
        video.src=url
        video.load()
      }).catch(fallback)
    }
    // Replace the pending seek on fast swipes instead of queuing each frame.
    pending.set(video,Math.max(0,Math.min(120,Math.round(progress*120)))/24)
    advance(video)
  }
  return {seek,destroy(){
    controller.abort()
    pending.forEach((_,video)=>{video.removeAttribute('src');video.load()})
    pending.clear()
    films.clear()
  }}
}
