import Link from 'next/link'
import {tourFilm} from '../data/search.mjs'
import {applyTourLighting} from './tourLighting'
import {MotionToggle,motionPreference} from './MotionPreference'
import React,{useEffect,useRef,useState} from 'react'
import {ChevronsLeftRight,ChevronsRightLeft,Play,Pause,RotateCcw,ArrowUp,ArrowDown,ArrowLeft,ArrowRight,Box,Footprints,Images,Map as PlanIcon,Maximize2,Minimize2,RotateCw,ChevronLeft,ChevronRight,Film} from 'lucide-react'
import {MusicToggle} from './Ambience'
import {canWalk,inDoorway,nearImaging,roomViews,duration as DURATION} from '../data/virtual_nav.mjs'

const FT=.3048, revision='pavilion-r6', model='/suzu/virtual/Suzu_Flagship_Virtual.glb?v='+revision
// The numbered markers correspond to the suite numbers at each door.
const destinations={
 reception:['R',8,26],garden:['G',22.5,31],consult:['06',35.5,31.8],
 assessment:['01',21.5,7.7],scan:['02',36.5,5.68],exam:['02',36.5,5.68],skin:['03',51.5,7.7],
 energy:['04',48.5,29],treatment:['05',61.5,29],corridor:['A',42,19],
 private:['B',55,38.1],recovery:['C',74,34.6]
}
const stops=roomViews.map(([image,name,eye,focus,lens])=>({image,name,eye,focus,lens,pin:destinations[image]}))
// Twelve shots with a half-second dissolve, including both states of Suite 02.
const order=['reception','garden','consult','corridor','assessment','exam','scan','skin','energy','treatment','private','recovery']
 .map(key=>stops.findIndex(stop=>stop.image===key))
const podView=i=>['scan','exam'].includes(stops[i].image)
const locations=order.filter(i=>stops[i].image!=='exam')
const still=i=>'/suzu/cinema/'+stops[i].image+'.webp'
const filmDuration=54.5
const shot=t=>order[Math.min(11,Math.max(0,Math.floor((t-.25)/4.5)))]
const startOf=i=>stops[i].image==='exam'?26.96:stops[i].image==='scan'?31:order.indexOf(i)*4.5+.5
const details={
 reception:'reception',garden:'garden-lounge',consult:'consultation',assessment:'assessment',
 exam:'body-imaging',scan:'body-imaging',skin:'skin-imaging',corridor:'gallery',energy:'treatment-suite',treatment:'treatment-suite'
}
const centers={reception:'17%',energy:'28%',treatment:'37%',consult:'43%',corridor:'46%'}
const marker=i=>stops[i].pin[0]
function FloorPlan({active,onChoose,viewRef,showLocation}){
 if(stops[active]?.image==='exam')active=stops.findIndex(stop=>stop.image==='scan')
 return <div className="szt-plan">
  <div className="szt-plan-copy"><span>3,200 sq ft · Six suites</span><h2>Find <em>your room.</em></h2>
   <p>Choose a room to step inside. Select 02 to try the sliding privacy doors.</p>
   <div className="szt-legend">{[...locations].sort((a,b)=>marker(a).localeCompare(marker(b))).map(i=><button key={i} aria-pressed={active===i} onClick={()=>onChoose(i)}><b>{marker(i)}</b>{stops[i].name}</button>)}</div>
   {showLocation&&<span className="szt-key"><i/> Your position</span>}
  </div>
  <div className="szt-map">
   <img src={'/suzu/virtual/plan.jpg?v='+revision} alt="Floor plan with three diagnostic rooms across the main gallery from the garden, consultation room and two treatment suites."/>
   {locations.map(i=><button key={i} title={stops[i].name} aria-label={'Enter '+stops[i].name} aria-pressed={i===active} onClick={()=>onChoose(i)}
     style={{left:stops[i].pin[1]*1.25+'%',top:stops[i].pin[2]*2.5+'%'}}>{marker(i)}</button>)}
   <span className="szt-here" ref={viewRef} hidden={!showLocation} aria-hidden="true"/>
  </div>
 </div>
}
const modes=[['film','Guided tour',Film],['walk','Free walk',Footprints],['orbit','Cutaway',Box],['photo','Gallery',Images]]
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0')
// Meshopt stores quantized attributes; dequantize before applying world matrices to static batches.
function floatGeometry(src,THREE){
 const g=src.clone()
 for(const [key,a] of Object.entries(g.attributes)){
  if(a.array instanceof Float32Array&&!a.isInterleavedBufferAttribute)continue
  const values=new Float32Array(a.count*a.itemSize)
  for(let i=0;i<a.count;i++)for(let c=0;c<a.itemSize;c++)values[i*a.itemSize+c]=a.getComponent(i,c)
  g.setAttribute(key,new THREE.BufferAttribute(values,a.itemSize,false))
 }
 return g
}
const isCover=o=>/^(CEILING[ _]|Plaster[ _]lintel|Bronze[ _]soffit|Bronze[ _]transom|Window[ _]rail|Grazing[ _]light|Shadow[ _]recess[ _]over|Exterior[ _]timber[ _]fin|Garden[ _]diffusion|Stone[ _]landing)/.test(o.name)
function batchStatic(root,THREE,mergeGeometries){
  root.updateMatrixWorld(true);const batches=new Map(),sources=[]
  root.traverse(o=>{
    if(!o.isMesh||o.isSkinnedMesh||Array.isArray(o.material)||!o.geometry||o.parent?.userData.travel!=null||/Entrance[ _]glass/i.test(o.name))return
    const material=o.material;if(material.transparent)return
    const g=o.geometry
    // Keep dense foliage and fittings quantized, shared and independently frustum culled.
    if((g.index?.count??g.attributes.position.count)>30000)return
    const pos=new THREE.Vector3().setFromMatrixPosition(o.matrixWorld)
    const ceil=isCover(o)
    const key=[material.uuid,ceil?'roof':'room',Math.floor(pos.x/8),Math.floor(pos.z/8),Object.keys(g.attributes).sort().join(','),!!g.index].join('|')
    let entry=batches.get(key);if(!entry){entry={material,ceil,meshes:[]};batches.set(key,entry)}entry.meshes.push(o)
  })
  for(const {material,ceil,meshes} of batches.values()){
    if(meshes.length<2)continue
    const copies=meshes.map(m=>floatGeometry(m.geometry,THREE).applyMatrix4(m.matrixWorld));let merged
    try{merged=mergeGeometries(copies,false)}catch{}finally{copies.forEach(g=>g.dispose())}
    if(!merged)continue
    const m=new THREE.Mesh(merged,material);m.name=ceil?'CEILING_BATCH':'STATIC_BATCH';m.castShadow=true;m.receiveShadow=true;merged.computeBoundingBox();merged.computeBoundingSphere()
    for(const o of meshes){o.removeFromParent();sources.push(o.geometry)}
    root.add(m)
  }
  const retained=new Set();root.traverse(o=>{if(o.geometry)retained.add(o.geometry)})
  for(const g of new Set(sources))if(!retained.has(g))g.dispose()
}
function frameLens(camera,lens,room){
 // Bound horizontal angle on wide screens so the edges stay rectilinear.
 const portrait=camera.aspect<1
 const pod=room==='scan'||room==='exam'
 const horizontal=pod?108:Math.min(94,Math.max(79,2*Math.atan(18/lens)*180/Math.PI))
 const vertical=2*Math.atan(Math.tan(horizontal*Math.PI/360)/camera.aspect)*180/Math.PI
 camera.fov=Math.min(pod?89:82,Math.max(pod?73:portrait?71:47,vertical))
 camera.updateProjectionMatrix()
}
function makeCameraAt(camera,s){
 const [x,y,z]=s.eye, [a,b,c]=s.focus
 camera.position.set(x*FT,z*FT,y*FT)
 camera.lookAt(a*FT,c*FT,b*FT)
 frameLens(camera,s.lens,s.image)
}
function release(root){
 const seen=new Set()
 root?.traverse(o=>{
   o.geometry?.dispose()
   for(const m of [].concat(o.material||[])){
    if(seen.has(m))continue
    seen.add(m)
    for(const tex of Object.values(m))if(tex?.isTexture){tex.source?.data?.close?.();tex.dispose()}
    m.dispose()
   }
 })
}
export default function VirtualWalkthrough(){
 const viewRef=useRef(null),host=useRef(null),api=useRef(null),movie=useRef(null),strip=useRef(null)
 const state=useRef({t:0,i:0,mode:'film',play:false,closed:false})
 const [ready,status]=useState('idle'),[mode,setMode]=useState('film'),[playing,setPlaying]=useState(false)
 const [time,setTime]=useState(0),[selected,setSelected]=useState(0),[progress,setProgress]=useState(0)
 const [mapOpen,setMapOpen]=useState(false),[closed,setClosed]=useState(false),[inSuite,setInSuite]=useState(false)
 const [large,enlarge]=useState(false),[notice,warn]=useState(''),[attempt,reload]=useState(0)
 const [filmTime,record]=useState(0),[filmError,report]=useState(false)
 const [waiting,buffer]=useState(false),[opened,openFilm]=useState(false),[quiet,reduceMotion]=useState(false)
 const film=mode==='film'
 const live=['tour','orbit','walk'].includes(mode)&&ready==='ready'
 const slides=mode==='slides'
 const activeRoom=film?shot(filmTime):slides?order[Math.min(order.length-1,Math.floor(time*order.length/DURATION))]:selected
 const current=stops[activeRoom]
 const timeline=film?filmTime:time
 const duration=film?filmDuration:DURATION
 function play(value){
  const s=state.current
  if(s.mode==='film'){
   const video=movie.current
   if(value&&video){
    if(!video.hasAttribute('src')){video.src=tourFilm}
    if(video.ended||video.currentTime>=filmDuration-.04)video.currentTime=0
    openFilm(true)
    video.play().catch(e=>{
     if(e.name==='AbortError'||s.mode!=='film')return
     if(video.error)report(true)
     s.play=false;setPlaying(false);buffer(false)
    })
   }else video?.pause()
  }
  s.play=value;setPlaying(value)
 }
 function setDoors(value){state.current.closed=value;setClosed(value)}
 function toggleDoors(){
  const s=state.current
  if(s.mode==='walk'&&!s.closed&&api.current?.atDoor()){
   warn('Step clear of the doorway before closing the doors.');return
  }
  if(s.mode==='tour'||s.mode==='slides')play(false)
  warn('')
  const next=!s.closed
  setDoors(next)
  if((s.mode==='walk'||s.mode==='photo')&&podView(s.i)){
   s.i=stops.findIndex(stop=>stop.image===(next?'exam':'scan'))
   setSelected(s.i)
  }
 }
 function positionFilm(v){
  const point=Math.min(filmDuration,Math.max(0,v))
  if(movie.current){
   if(!movie.current.hasAttribute('src')){movie.current.src=tourFilm}
   movie.current.currentTime=point
  }
  openFilm(true);record(point)
 }
 function seek(v){
  if(state.current.mode==='film')return positionFilm(v)
  state.current.t=v;api.current?.seek(v);setTime(v)
 }
 function switchTo(value,target=activeRoom,run=true){
  const s=state.current
  play(false);setMapOpen(false);warn('');buffer(false)
  if(value==='film'&&filmError)value='slides'
  if(s.mode!==value && (value==='slides'||value==='tour')){s.t=0;setTime(0)}
  s.i=target;setSelected(target)
  if(value==='tour'||value==='slides')setDoors(false)
  else if(value!==s.mode||value==='walk'||value==='photo')setDoors(stops[target].image==='exam')
  s.mode=value;setMode(value)
  if(['tour','walk','orbit'].includes(value)&&(ready==='idle'||ready==='failed')){
   status('loading');setProgress(0);reload(n=>n+1)
  }
  if(value==='walk')api.current?.jump(target)
  if(value==='film'&&target!==shot(filmTime))positionFilm(startOf(target))
  else if(value==='film'&&!opened)positionFilm(0)
  if(value==='tour'||value==='slides'||value==='film')play(run)
 }
 function focusView(){
  requestAnimationFrame(()=>{
   const stage=host.current?.closest('.szt-stage')
   if(!stage)return
   const shell=stage.closest('.szt-shell')
   if(shell.classList.contains('szt-large')){shell.scrollTop=0;return}
   const head=document.querySelector('.site-head')?.getBoundingClientRect().height||0
   const rect=shell.querySelector('.szt-bar').getBoundingClientRect()
   const bottom=stage.getBoundingClientRect().bottom
   if(rect.top<head || bottom+64>innerHeight){
    window.scrollTo({top:window.scrollY+rect.top-head,behavior:motionPreference().matches?'instant':'smooth'})
   }
  })
 }
 function enterRoom(i){switchTo('walk',i);focusView()}
 function choose(i){
  setMapOpen(false)
  if(film&&!filmError){
   play(false);positionFilm(startOf(i))
  }else switchTo((mode==='photo'||slides||film)?'photo':'walk',i)
  focusView()
 }
 function advance(step){choose(order[(order.indexOf(activeRoom)+step+order.length)%order.length])}
 useEffect(()=>{
  const pref=motionPreference()
  const sync=()=>{
   reduceMotion(pref.matches)
   if(pref.matches){
    play(false)
    if(state.current.mode==='film')switchTo('photo',shot(movie.current?.currentTime||0))
   }
  }
  sync()
  const pause=()=>{if(document.hidden)play(false)}
  pref.addEventListener('change',sync)
  document.addEventListener('visibilitychange',pause)
  const search=new URLSearchParams(window.location.search)
  const view=search.get('view')
  const i=stops.findIndex(stop=>stop.image===search.get('room'))
  if(view==='plan')setMapOpen(true)
  else if(view==='guided'&&!pref.matches){switchTo('film');focusView()}
  else if(view==='cutaway')switchTo('orbit')
  else if(i>=0)enterRoom(i)
  else if(!pref.matches&&state.current.mode==='film'){
   // A silent preview travels just through the entrance. The full film is opt-in.
   const v=movie.current
   if(!v.hasAttribute('src')){v.src=tourFilm}
   v.play().catch(()=>{})
  }
  return ()=>{
   pref.removeEventListener('change',sync)
   document.removeEventListener('visibilitychange',pause)
  }
 },[])
 useEffect(()=>{if(mapOpen)api.current?.refresh()},[mapOpen])
 useEffect(()=>{
  const rail=strip.current
  const item=rail?.querySelector('[aria-pressed=true]')
  if(!item||rail.scrollWidth<=rail.clientWidth)return
  const r=item.getBoundingClientRect(),b=rail.getBoundingClientRect()
  if(r.left<b.left||r.right>b.right)rail.scrollBy({left:r.left-b.left+(r.width-b.width)/2,behavior:quiet?'instant':'smooth'})
 },[activeRoom,mode,quiet])
 function filmFrame(e){
  if(state.current.mode!=='film')return
  const v=e.currentTarget
  if(!opened){
   if(v.currentTime>3.85)v.pause()
   return
  }
  record(v.currentTime)
 }
 function begin(){
  if(!opened)positionFilm(0)
  play(true);focusView()
 }
 useEffect(()=>{
  if(!slides||!playing)return
  let prev=performance.now()
  const timer=setInterval(()=>{
   const now=performance.now()
   if(document.hidden){play(false);return}
   const t=Math.min(DURATION,state.current.t+(now-prev)/1000)
   prev=now;state.current.t=t;setTime(t)
   if(t===DURATION)play(false)
  },200)
  return()=>clearInterval(timer)
 },[slides,playing])
 useEffect(()=>{
  if(!large)return
  const old=document.body.style.overflow
  document.body.style.overflow='hidden'
  const close=e=>{if(e.key==='Escape')enlarge(false)}
  window.addEventListener('keydown',close)
  return()=>{document.body.style.overflow=old;window.removeEventListener('keydown',close)}
 },[large])
 useEffect(()=>{
  if(!attempt)return
  const node=host.current
  let disposeLighting=()=>{}
  let dead=false,renderer,control,observer,frame,env,root,drag,dirty=true,unbind=()=>{}
  function cleanup(){
   dead=true;cancelAnimationFrame(frame);observer?.disconnect();control?.dispose();unbind()
   disposeLighting();release(root);env?.dispose();renderer?.dispose();renderer?.domElement.remove();api.current=null
  }
  function failed(){
   if(dead)return
   cleanup()
   if(['tour','walk','orbit'].includes(state.current.mode)){play(false);setMode('photo');state.current.mode='photo'}
   status('failed')
  }
  async function boot(){
   const [THREE,{GLTFLoader},{MeshoptDecoder},{mergeGeometries},{RoomEnvironment},{OrbitControls}]=await Promise.all([
    import('three'),import('three/addons/loaders/GLTFLoader.js'),import('three/addons/libs/meshopt_decoder.module.js'),
    import('three/addons/utils/BufferGeometryUtils.js'),import('three/addons/environments/RoomEnvironment.js'),import('three/addons/controls/OrbitControls.js')])
   if(dead)return
   const s=state.current
   let canvas=document.createElement('canvas')
   let gl=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance',failIfMajorPerformanceCaveat:true})
   const slowContext=!gl
   if(!gl){
    canvas=document.createElement('canvas')
    gl=canvas.getContext('webgl2',{antialias:false})
   }
   if(!gl)throw Error('WebGL 2 unavailable')
   const info=gl.getExtension('WEBGL_debug_renderer_info')
   const software=slowContext||!!info&&/SwiftShader|llvmpipe|softpipe|Software Rasterizer|Basic Render Driver/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
   s.software=software
   if(software&&gl.getContextAttributes()?.antialias){
    const plain=document.createElement('canvas'),cpu=plain.getContext('webgl2',{antialias:false})
    if(cpu){gl.getExtension('WEBGL_lose_context')?.loseContext();canvas=plain;gl=cpu}
   }
   renderer=new THREE.WebGLRenderer({canvas,context:gl})
   renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22
   canvas.tabIndex=0;canvas.setAttribute('aria-label','Interactive clinic. In free walk, use the arrow keys to move.')
   node.appendChild(canvas)
   const result=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(model,e=>{
    if(!dead&&e.total>0)setProgress(Math.round(e.loaded/e.total*100))
   })
   if(dead){release(result.scene);return}
   root=result.scene
   const guided=result.cameras.find(c=>c.name.includes('WALKTHROUGH'))||result.cameras[0]
   if(!guided||!result.animations.length)throw Error('Tour camera unavailable')
   const scene=new THREE.Scene()
   scene.background=new THREE.Color('#372d23')
   scene.add(new THREE.HemisphereLight('#fffcf5','#e8d8c4',1.75),new THREE.AmbientLight('#fff7ec',.68))
   const sun=new THREE.DirectionalLight('#fff8ed',1.1)
   sun.position.set(12,26,18);scene.add(sun)
   const grazing=new THREE.DirectionalLight('#ffe5c8',.59)
   grazing.position.set(-22,7,-8);scene.add(grazing)
   // Opaque reeded panels can batch with their solid backing.
   root.traverse(o=>{
    if(!o.isMesh||!o.material)return
    const m=o.material
    if(/^(Reeded highlights|Fluted glass)/.test(m.name)){
     m.transparent=false;m.opacity=1;m.depthWrite=true
    }
    if(m.transparent)m.depthWrite=false
   })
   if(software){
    // CPU rasterizers struggle with the reflection prepass and physically based shaders.
    const simple=new Map()
    scene.add(new THREE.AmbientLight('#fff8f2',.91))
    root.updateMatrixWorld(true)
    root.traverse(o=>{
     if(!o.isMesh||Array.isArray(o.material))return
     const m=o.material
     if(!simple.has(m)){
      const {color,map,normalMap,normalScale,emissive,emissiveIntensity,side,transparent,opacity,alphaTest,depthWrite,vertexColors}=m
      simple.set(m,new THREE.MeshLambertMaterial({color,map,normalMap,normalScale,emissive,emissiveIntensity,side,transparent,opacity,alphaTest,depthWrite,vertexColors}))
     }
     simple.get(m).name=m.name
     o.material=simple.get(m)

    })
   }else{
    const pm=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment()
    env=pm.fromScene(room,.04);scene.environment=env.texture;scene.environmentIntensity=.52;room.dispose();pm.dispose()
   }
   // Stable light above the skylight plus a local fill for the interior.
   const skylight=new THREE.PointLight('#fff4de',16,5.65,2)
   skylight.position.set(22.5*FT,10.84*FT,31*FT);scene.add(skylight)
   const fill=new THREE.PointLight('#fff2df',5,4.9,2);scene.add(fill)

   const roof=[],leaves=[]
   const reduce=motionPreference()
   let aperture=s.closed?0:1
   root.traverse(o=>{if(o.userData.travel!=null)leaves.push(o)})
   const lighting=await applyTourLighting({THREE,root,scene,renderer,software,skylight,fill})
   if(dead){lighting.dispose();return}
   disposeLighting=lighting.dispose
   batchStatic(root,THREE,mergeGeometries);scene.add(root)

   root.traverse(o=>{if(isCover(o))roof.push(o)})
   const walk=new THREE.PerspectiveCamera(65,1,.03,200),orbit=new THREE.PerspectiveCamera(45,1,.05,200)
   control=new OrbitControls(orbit,canvas)
   control.minDistance=10;control.maxDistance=140;control.maxPolarAngle=Math.PI*.48
   control.enableDamping=true;control.enabled=false;control.addEventListener('change',()=>{dirty=true})
   const reset=()=>{control.target.set(40*FT,0,20*FT);orbit.position.copy(control.target).addScaledVector(new THREE.Vector3(.02,21,10.4),Math.max(1,1.56/orbit.aspect));control.update();dirty=true}
   const resize=()=>{
    const w=node.clientWidth,h=node.clientHeight
    if(!w||!h||dead)return
    const maxSide=software?(s.play?790:1250):(s.play?1480:2120)
    const scale=Math.min(window.devicePixelRatio||1,maxSide/Math.max(w,h))
    renderer.setSize(Math.round(w*scale),Math.round(h*scale),false)
    const first=!orbit.userData.framed
    orbit.userData.framed=true
    for(const camera of [walk,orbit,guided]){camera.aspect=w/h;camera.updateProjectionMatrix()}
    frameLens(walk,stops[s.i].lens,stops[s.i].image);frameLens(guided,18.6)
    if(first||s.mode==='orbit')reset()
    dirty=true
   }
   observer=new ResizeObserver(resize);observer.observe(node);resize();reset()
   const mixer=new THREE.AnimationMixer(root)
   const actions=result.animations.map(clip=>{const a=mixer.clipAction(clip);a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;return a})
   const seek=t=>{for(const a of actions)a.reset().play();mixer.setTime(t);dirty=true}
   const up=new THREE.Vector3(0,1,0)
   const destination=walk.position.clone()
   let rotationLeft=0
   function move(d){
    const dir=new THREE.Vector3()
    walk.getWorldDirection(dir);dir.y=0;dir.normalize()
    if(d==='left'||d==='right')dir.cross(up)
    const pos=destination.clone().addScaledVector(dir,FT*(d==='back'||d==='left'?-.65:.65))
    if(canWalk(pos.x,pos.z,.46,s.closed||aperture<1)){
     destination.copy(pos);warn('');dirty=true
    }else if(inDoorway(pos.x,pos.z)&&s.closed)warn('Open the privacy doors to pass through.')
    else warn('Turn toward a doorway or choose another room.')
   }
   const turn=angle=>{rotationLeft+=angle;dirty=true}
   const jump=i=>{
    makeCameraAt(walk,stops[i]);destination.copy(walk.position);rotationLeft=0
    setInSuite(nearImaging(walk.position.x,walk.position.z))
    dirty=true
   }
   jump(s.i);seek(s.t)
   api.current={move,turn,jump,seek,reset,atDoor:()=>inDoorway(walk.position.x,walk.position.z)||inDoorway(destination.x,destination.z),refresh:()=>requestAnimationFrame(()=>{dirty=true})}
   const keys=e=>{
    if(s.mode!=='walk'||e.metaKey||e.altKey||e.ctrlKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return
    if(e.key.toLowerCase()==='p'&&nearImaging(walk.position.x,walk.position.z)){
     e.preventDefault();if(!e.repeat)toggleDoors();return
    }
    const direction={w:'forward',s:'back',a:'left',d:'right',ArrowUp:'forward',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right'}[e.key]
    if(direction){e.preventDefault();move(direction)}
   }
   const down=e=>{if(s.mode==='walk'){canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}}
   const stop=()=>{drag=null}
   const pan=e=>{
    if(!drag||s.mode!=='walk')return
    walk.rotateOnWorldAxis(up,(drag[0]-e.clientX)*.004);dirty=true
    const pitch=Math.asin(walk.getWorldDirection(new THREE.Vector3()).y)
    walk.rotateX(THREE.MathUtils.clamp((drag[1]-e.clientY)*.003,-1.28-pitch,1.28-pitch))
    drag=[e.clientX,e.clientY]
   }
   const onHide=()=>{if(document.hidden)play(false)}
   const events=[[window,'keydown',keys],[canvas,'pointerdown',down],[canvas,'pointermove',pan],[canvas,'lostpointercapture',stop],[canvas,'webglcontextlost',failed],[document,'visibilitychange',onHide]]
   events.forEach(([obj,name,fn])=>obj.addEventListener(name,fn))
   let pending=null
   unbind=()=>{
    if(pending)gl.deleteSync(pending)
    events.forEach(([obj,name,fn])=>obj.removeEventListener(name,fn))
   }
   let prev='',running=false,previous=performance.now(),shown=0
   const pos=new THREE.Vector3(),facing=new THREE.Vector3()

   function draw(now){
    if(dead)return
    const delta=Math.min(.5,(now-previous)/1000);previous=now
    if(s.mode!==prev){
     prev=s.mode;control.enabled=prev==='orbit';dirty=true
     roof.forEach(o=>{o.visible=!control.enabled})
     if(prev==='tour')seek(s.t)
     if(prev==='walk')seek(4)
    }
    if(running!==s.play){running=s.play;resize()}
    if(!['walk','orbit','tour'].includes(s.mode)){frame=requestAnimationFrame(draw);return}
    if(s.play&&s.mode==='tour'&&!document.hidden){
     // Slow the steepest turns in the embedded Blender path.
     const speed=.87-.64*Math.exp(-(((s.t-31.2)/.65)**2))
     const advance=Math.min(delta,.1)*speed
     mixer.update(advance);s.t=Math.min(DURATION,s.t+advance);dirty=true
     if(now-shown>100||s.t===DURATION){shown=now;setTime(s.t)}
     if(s.t===DURATION)play(false)
    }
    if(s.mode==='walk'&&(rotationLeft||!walk.position.equals(destination))){
     const portion=reduce.matches?1:1-Math.exp(-Math.min(delta,.16)*15)
     const angle=Math.abs(rotationLeft)<.001?rotationLeft:rotationLeft*portion
     walk.rotateOnWorldAxis(up,angle);rotationLeft-=angle
     walk.position.lerp(destination,portion)
     if(walk.position.distanceToSquared(destination)<.000001)walk.position.copy(destination)
     setInSuite(nearImaging(walk.position.x,walk.position.z));dirty=true
    }
    if(control.enabled)control.update()
    const target=s.closed?0:1
    if(aperture!==target){
     aperture=reduce.matches?target:THREE.MathUtils.clamp(aperture+Math.sign(target-aperture)*delta/.98,0,1)
     dirty=true
    }
    if(dirty)for(const leaf of leaves)leaf.rotation.y=leaf.userData.travel*aperture*aperture*(3-2*aperture)
    // Keep UI input and the timeline live while the CPU finishes the last frame.
    if(pending){
     if(gl.clientWaitSync(pending,0,0)===gl.TIMEOUT_EXPIRED){frame=requestAnimationFrame(draw);return}
     gl.deleteSync(pending);pending=null
    }
    if(dirty&&['tour','walk','orbit'].includes(s.mode)){
     const active=s.mode==='tour'?guided:control.enabled?orbit:walk
     active.getWorldPosition(pos)
     if(viewRef.current&&!control.enabled){
      const dot=viewRef.current
      active.getWorldDirection(facing)
      dot.style.left=Math.max(0,Math.min(100,pos.x/FT*1.25))+'%'
      dot.style.top=Math.max(0,Math.min(99,pos.z/FT*2.5))+'%'
      dot.style.rotate=(Math.atan2(facing.x,-facing.z)*180/Math.PI)+'deg'
     }
     lighting.frame(control.enabled)
     scene.background.set(control.enabled?'#e9e2d4':'#dbceb7')
     renderer.render(scene,active);dirty=false
     if(software){pending=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush()}
    }
    frame=requestAnimationFrame(draw)
   }
   await renderer.compileAsync(scene,s.mode==='tour'?guided:s.mode==='orbit'?orbit:walk)
   if(dead)return
   previous=performance.now()
   draw(previous);status('ready')
  }
  boot().catch(failed)
  return()=>{if(!dead)cleanup()}
 },[attempt])
 useEffect(()=>{
  if(slides)setDoors(stops[activeRoom].image==='exam')
 },[slides,activeRoom])
 const imaging=mode==='tour'?time>32&&time<38.5:mode==='walk'&&live?inSuite:mode!=='orbit'&&podView(activeRoom)
 const showingVideo=film&&!filmError
 const showClock=(showingVideo&&opened)||slides||(live&&mode==='tour')
 const nextUrl=details[current.image]
 const slide=i=>{switchTo('slides',i);seek(order.indexOf(i)*DURATION/order.length)}
 const openPlan=()=>{
  if(!mapOpen)play(false)
  setMapOpen(!mapOpen);focusView()
 }
 return <section className="sz-tour" aria-label="Inside Suzu">
  {(live||!showingVideo||opened)&&<h1 className="szt-heading">Inside Suzu</h1>}
  <div className={'szt-shell'+(large?' szt-large':'')}>
   <div className="szt-bar">
    <div className="szt-options">{modes.map(([id,text,Icon])=><button type="button" key={id}
     aria-pressed={mode===id||(id==='film'&&mode==='tour')||(id==='photo'&&slides)}
     onClick={()=>{if(id==='film'&&film&&!filmError)begin();else{switchTo(id);focusView()}}}><Icon/>{text}</button>)}</div>
    <MotionToggle/><MusicToggle/>
    <button className="szt-map-toggle" type="button" aria-expanded={mapOpen} aria-pressed={mapOpen} onClick={openPlan}><PlanIcon/>Plan</button>
    <button type="button" aria-label={large?'Exit full view':'Expand tour'} aria-pressed={large} onClick={()=>enlarge(!large)}>{large?<Minimize2/>:<Maximize2/>}</button>
   </div>
   {mapOpen&&<FloorPlan active={mode==='orbit'||mode==='tour'?-1:activeRoom} onChoose={enterRoom} viewRef={viewRef} showLocation={live&&(mode==='tour'||mode==='walk')}/>}
   <div className="szt-stage" data-mode={mode} data-room={current.image} style={{'--focus':centers[current.image]||'50%'}}>
    <div ref={host} className="szt-canvas" style={{visibility:live?'visible':'hidden'}}/>
    <video ref={movie} className="szt-movie" hidden={!showingVideo} muted playsInline
      style={{transition:playing&&!quiet?'object-position .55s ease-in-out':'none'}}
      preload="auto" poster={still(0)}
      disablePictureInPicture aria-label="Film of the proposed Suzu clinic"
      onTimeUpdate={filmFrame} onWaiting={()=>buffer(true)} onPlaying={()=>buffer(false)} onSeeked={()=>buffer(false)}
      onEnded={()=>{play(false);record(filmDuration)}}
      onError={()=>{report(true);if(state.current.mode==='film')switchTo('photo',shot(filmTime))}}/>
    {!live&&<div className="szt-poster">
     {!showingVideo&&<img key={current.image} src={still(activeRoom)} alt={current.name+' concept'}/>}
     <div className="szt-caption">
      <div className="szt-name">
       <small>{showingVideo&&!opened?'Tulsa, Oklahoma':(order.indexOf(activeRoom)+1).toString().padStart(2,'0')+'　/　12'}</small>
       {showingVideo&&!opened?<h1>Inside <em>Suzu</em></h1>:<h2 key={current.image}>{current.name}</h2>}
      </div>
      {showingVideo&&!opened?<button type="button" onClick={begin}><Play/>Start guided tour<small>{clock(filmDuration)}</small></button>:
       mode==='photo'||showingVideo||slides?<button type="button" onClick={()=>enterRoom(activeRoom)}><Footprints/>Walk here in 3D</button>:
       <span role="status">{progress===100?'Preparing the rooms…':'Loading 3D'+(progress?' · '+progress+'%':'…')}</span>}
     </div>
     {(film||mode==='photo')&&<div className="szt-arrows">
      <button type="button" aria-label="Previous room" onClick={()=>advance(-1)}><ChevronLeft/></button>
      <button type="button" aria-label="Next room" onClick={()=>advance(1)}><ChevronRight/></button>
     </div>}
     {showingVideo&&waiting&&opened&&playing&&<span role="status" className="szt-wait">Loading film…</span>}
    </div>}
    {imaging&&(!film||!playing)&&<button className="szt-door" type="button"
      onClick={()=>{if(film){const toClose=movie.current.currentTime>29.25;positionFilm(toClose?26.96:31.28)}else if(slides)switchTo('photo',stops.findIndex(s=>s.image===(closed?'scan':'exam')));else toggleDoors()}}
      aria-keyshortcuts={live&&mode==='walk'?'P':undefined}>
     {(film?filmTime<29.25:closed)?<><ChevronsLeftRight/>Open privacy doors</>:<><ChevronsRightLeft/>Close privacy doors</>}
    </button>}
   </div>
   {ready==='failed'&&<p role="status" className="szt-fallback">This browser couldn’t open 3D. Try Free walk again or explore the film and gallery.</p>}
   {filmError&&!live&&<p role="status" className="szt-fallback">The film couldn’t load. All twelve room views are available below.</p>}
   {(live||showClock)&&<div className="szt-controls">
    {showClock&&<><button className="szt-play" type="button" onClick={()=>{if(timeline>=duration)seek(0);play(!playing)}}>{playing?<Pause/>:<Play/>}{playing?'Pause':'Play'}</button>
      <button type="button" aria-label="Restart from entrance" onClick={()=>{seek(0);play(true)}}><RotateCcw/></button>
      <input aria-label="Guided tour position" type="range" min="0" max={duration} step=".05" value={timeline} onChange={e=>{play(false);seek(+e.target.value)}}/>
      <span>{clock(timeline)} / {clock(duration)}</span></>}
    {mode==='orbit'&&<><button type="button" onClick={()=>api.current?.reset()}><RotateCcw/>Reset view</button><span>Drag to rotate. Pinch or scroll to zoom.</span></>}
    {mode==='walk'&&<><div className="szt-steps">
     <button type="button" aria-label="Turn left" onClick={()=>api.current?.turn(Math.PI/8)}><RotateCcw/></button>
     {[['left',ArrowLeft],['forward',ArrowUp],['back',ArrowDown],['right',ArrowRight]].map(([d,I])=><button key={d} type="button" aria-label={'Move '+d} onClick={()=>api.current?.move(d)}><I/></button>)}
     <button type="button" aria-label="Turn right" onClick={()=>api.current?.turn(-Math.PI/8)}><RotateCw/></button></div>
     <span role="status">{notice||(imaging?'Drag to look around. Press P or tap above to move the doors.':'Drag to look around. Use the controls or arrow keys to move.')}</span></>}
   </div>}
   <div ref={strip} className="szt-rooms" aria-label="Room views">{order.map(i=><button type="button" key={stops[i].image}
    aria-pressed={i===activeRoom&&mode!=='orbit'&&mode!=='tour'} onClick={()=>choose(i)}><img src={still(i)} alt=""/><span><small aria-hidden="true">{marker(i)} </small>{stops[i].name}</span></button>)}</div>
   <div className="szt-more">
    {mode==='photo'&&<button type="button" onClick={()=>{slide(activeRoom);focusView()}}><Play/>Room slideshow</button>}
    {mode!=='tour'&&<button type="button" onClick={()=>{switchTo('tour',0);focusView()}}><Box/>Play the 3D camera path</button>}
    {mode!=='tour'&&mode!=='orbit'&&nextUrl&&<Link prefetch={false} href={'/visit/'+nextUrl+'/'}>Explore {current.name.toLowerCase()} ↗</Link>}
    {(current.image==='consult'||current.image==='recovery')&&<Link prefetch={false} href="/care/migraine/">Migraine care ↗</Link>}
   </div>
  </div>
  <p className="szt-foot">Choose a room for a closer look, or open Plan to find your way around. Select Walk here in 3D to move through the room.</p>
 </section>
}
