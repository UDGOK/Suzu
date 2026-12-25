import React,{useEffect,useRef,useState} from 'react'
import {ChevronsLeftRight,ChevronsRightLeft,Play,Pause,RotateCcw,ArrowUp,ArrowDown,ArrowLeft,ArrowRight,Box,Footprints,Images,Map as PlanIcon,Maximize2,Minimize2,RotateCw} from 'lucide-react'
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
const order=Object.keys(destinations).map(key=>stops.findIndex(stop=>stop.image===key))
const podView=i=>['scan','exam'].includes(stops[i].image)
const locations=order.filter(i=>stops[i].image!=='exam')
const still=(i,closed=stops[i].image==='exam')=>podView(i)
 ? '/suzu/pod/'+(closed?'closed':'open')+'.webp'
 : '/suzu/virtual/'+stops[i].image+'.jpg?v='+revision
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
const modes=[['photo','Gallery',Images],['tour','Guided tour',Play],['walk','Free walk',Footprints],['orbit','Cutaway',Box]]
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
 // Preserve the Blender frame at 16:10, with a wider vertical view on a phone.
 camera.fov=2*Math.atan(18/(lens*Math.max(1.06,Math.min(camera.aspect,1.68))))*180/Math.PI
 // Frame the entire threshold and both leaves at the entry stop.
 if(room==='scan'||room==='exam')camera.fov=Math.min(105,Math.max(90,2*Math.atan(.79/camera.aspect)*180/Math.PI))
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
 const viewRef=useRef(null),host=useRef(null),api=useRef(null),state=useRef({t:0,i:1,mode:'photo',play:false,closed:false})
 const [ready,status]=useState('idle'),[mode,setMode]=useState('photo'),[playing,setPlaying]=useState(false)
 const [time,setTime]=useState(0),[selected,setSelected]=useState(1),[progress,setProgress]=useState(0)
 const [mapOpen,setMapOpen]=useState(false)
 const [closed,setClosed]=useState(false),[inSuite,setInSuite]=useState(false)
 function setDoors(value){
  state.current.closed=value;setClosed(value)
 }
 function toggleDoors(){
  const s=state.current
  if(s.mode==='walk'&&!s.closed&&api.current?.atDoor()){
   warn('Step clear of the doorway before closing the doors.')
   return
  }
  if(s.mode==='tour'||s.mode==='slides'||s.mode==='light')play(false)
  warn('')
  const next=!s.closed
  setDoors(next)
  if((s.mode==='walk'||s.mode==='photo')&&podView(s.i)){
   s.i=stops.findIndex(stop=>stop.image===(next?'exam':'scan'))
   setSelected(s.i)
  }
 }
 useEffect(()=>{if(mapOpen)api.current?.refresh()},[mapOpen])
 const [large,enlarge]=useState(false),[notice,warn]=useState(''),[attempt,reload]=useState(0)
 const live=['tour','orbit','walk'].includes(mode)&&ready==='ready'
 const slides=mode==='slides'||mode==='light'||(mode==='tour'&&ready==='failed')
 function play(value){state.current.play=value;setPlaying(value)}
 function switchTo(value,full=false,target){
  if(value==='tour'&&state.current.software&&!full)value='light'
  if(value==='tour')state.current.force=full
  if(value==='walk'&&slides)state.current.i=target??(podView(activeRoom)?stops.findIndex(stop=>stop.image===(state.current.closed?'exam':'scan')):activeRoom)
  if(value==='tour'||value==='light'||value==='slides')setDoors(false)
  else if(value!==state.current.mode)setDoors(stops[state.current.i].image==='exam')
  state.current.mode=value;setMode(value);warn('')
  if(['tour','walk','orbit'].includes(value)&&(ready==='idle'||(ready==='failed'&&value!=='tour'))){status('loading');setProgress(0);reload(n=>n+1)}
  if((value==='tour'||value==='slides'||value==='light')&&state.current.t>=DURATION)seek(0)
  if(value==='walk'){setSelected(state.current.i);api.current?.jump(state.current.i)}
  play(value==='tour'||value==='slides'||value==='light')
 }
 function focusView(){
  if(large)return
  requestAnimationFrame(()=>{
   const stage=host.current?.closest('.szt-stage')
   if(!stage)return
   const head=document.querySelector('.site-head')?.getBoundingClientRect().height||0
   const rect=stage.getBoundingClientRect()
   if(rect.top<head || rect.bottom>innerHeight){
    const bar=stage.closest('.szt-shell')?.querySelector('.szt-bar')?.offsetHeight||0
    const room=Math.min(bar+6,Math.max(0,innerHeight-head-rect.height-62))
    window.scrollBy({top:rect.top-head-room,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
   }
  })
 }
 function enterRoom(i){
  state.current.i=i;setSelected(i);warn('');setDoors(stops[i].image==='exam')
  switchTo('walk',false,i)
  focusView()
 }
 function choose(i){
  state.current.i=i;setSelected(i);warn('');setDoors(stops[i].image==='exam')
  if(slides){state.current.mode='photo';setMode('photo');play(false)}
  else if(mode==='tour'||mode==='orbit')switchTo('walk')
  api.current?.jump(i)
 }
 function seek(v){state.current.t=v;api.current?.seek(v);setTime(v)}
 useEffect(()=>{
  // Resolve once after hydration. The mode ref also guards Strict Mode's effect replay.
  if(state.current.mode!=='photo')return
  const search=new URLSearchParams(window.location.search)
  if(search.get('view')==='plan')setMapOpen(true)
  if(search.get('view')==='guided'){switchTo('tour');focusView();return}
  if(search.get('view')==='cutaway'){switchTo('orbit');return}
  const room=search.get('room')
  const i=stops.findIndex(stop=>stop.image===room)
  if(i<0)return
  choose(i)
  switchTo('walk');focusView()
 },[])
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
  let dead=false,renderer,control,observer,frame,env,root,drag,dirty=true,unbind=()=>{}
  function cleanup(){
   dead=true;cancelAnimationFrame(frame);observer?.disconnect();control?.dispose();unbind()
   release(root);env?.dispose();renderer?.dispose();renderer?.domElement.remove();api.current=null
  }
  function failed(){
   if(dead)return
   cleanup()
   if(!['tour','slides'].includes(state.current.mode)){play(false);setMode('photo');state.current.mode='photo'}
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
   if(slowContext&&!s.force&&s.mode==='tour'){
    s.software=true;s.mode='light';setMode('light');status('idle');return
   }
   if(!gl){
    canvas=document.createElement('canvas')
    gl=canvas.getContext('webgl2',{antialias:false})
   }
   if(!gl)throw Error('WebGL 2 unavailable')
   const info=gl.getExtension('WEBGL_debug_renderer_info')
   const software=slowContext||!!info&&/SwiftShader|llvmpipe|softpipe|Software Rasterizer|Basic Render Driver/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
   s.software=software
   if(software&&s.mode==='tour'&&!s.force){
    // Guided playback can start immediately on CPU-only WebGL. Free walk
    // and cutaway still load the full scene on request.
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    s.mode='light';setMode('light');status('idle')
    return
   }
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
   const reduce=window.matchMedia('(prefers-reduced-motion: reduce)')
   let aperture=s.closed?0:1
   root.traverse(o=>{if(o.userData.travel!=null)leaves.push(o)})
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
    const maxSide=software?(s.play?590:990):(s.play?1240:1900)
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
   function move(d){
    const dir=new THREE.Vector3()
    walk.getWorldDirection(dir);dir.y=0;dir.normalize()
    if(d==='left'||d==='right')dir.cross(up)
    const pos=walk.position.clone().addScaledVector(dir,FT*(d==='back'||d==='left'?-.7:.7))
    if(canWalk(pos.x,pos.z,.46,s.closed||aperture<1)){
     walk.position.copy(pos);setInSuite(nearImaging(pos.x,pos.z));warn('');dirty=true
    }else if(inDoorway(pos.x,pos.z)&&s.closed)warn('Open the privacy doors to pass through.')
    else warn('Turn toward a doorway or choose another room.')
   }
   const turn=angle=>{walk.rotateOnWorldAxis(up,angle);dirty=true}
   const jump=i=>{
    makeCameraAt(walk,stops[i])
    setInSuite(nearImaging(walk.position.x,walk.position.z))
    dirty=true
   }
   jump(s.i);seek(s.t)
   api.current={move,turn,jump,seek,reset,atDoor:()=>inDoorway(walk.position.x,walk.position.z),refresh:()=>requestAnimationFrame(()=>{dirty=true})}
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
    turn((drag[0]-e.clientX)*.004)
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
   let lastGuidedFrame=0,misses=0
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
    if(s.play&&s.mode==='tour'&&!document.hidden){
     // A masked renderer name can hide CPU fallback. Test actual delivery
     // between completed views and preserve the full route when requested.
     if(lastGuidedFrame&&!s.force&&now-lastGuidedFrame>650){
      if(++misses>=2){
       s.software=true;s.mode='light';setMode('light')
       lastGuidedFrame=0;misses=0
       frame=requestAnimationFrame(draw);return
      }
      lastGuidedFrame=0
     }
     mixer.update(delta);s.t=Math.min(DURATION,s.t+delta);dirty=true
     if(now-shown>100||s.t===DURATION){shown=now;setTime(s.t)}
     if(s.t===DURATION)play(false)
    }
    else{lastGuidedFrame=0;misses=0}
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
     fill.position.set(pos.x,2.63,pos.z+.33)
     fill.intensity=control.enabled?0:software?2.15:2.95
     skylight.intensity=control.enabled?2.3:14
     scene.background.set(control.enabled?'#e9e2d4':'#dbceb7')
     if(s.mode==='tour'&&s.play){
      if(lastGuidedFrame&&now-lastGuidedFrame<200)misses=0
      lastGuidedFrame=now
     }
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
 const activeRoom=slides?order[Math.min(order.length-1,Math.floor(time*order.length/DURATION))]:selected
 useEffect(()=>{
  if(slides)setDoors(stops[activeRoom].image==='exam')
 },[slides,activeRoom])
 const cover=still(activeRoom,closed)
 const current=stops[activeRoom]
 const imaging=mode==='tour'&&!slides?time>32&&time<38.5:mode==='walk'&&live?inSuite:mode!=='orbit'&&podView(activeRoom)
 return <section className="sz-tour">
  <div className="szt-intro"><h1>Inside <em>Suzu</em></h1><p>Explore six suites around the indoor garden. Start with the <a href="/visit/body-imaging/">body imaging concept</a> or take the guided tour.</p></div>
  <div className={'szt-shell'+(large?' szt-large':'')}>
   <div className="szt-bar">
    <div className="szt-options">{modes.map(([id,text,Icon])=><button type="button" key={id} aria-pressed={mode===id||(id==='tour'&&mode==='light')||(id==='photo'&&mode==='slides')} onClick={()=>{switchTo(id);focusView()}}><Icon/>{text}</button>)}</div>
    <MusicToggle/>
    <button className="szt-map-toggle" type="button" aria-expanded={mapOpen} aria-pressed={mapOpen} onClick={()=>setMapOpen(v=>!v)}><PlanIcon/>Plan</button>
    <button type="button" aria-label={large?'Exit full view':'Expand tour'} aria-pressed={large} onClick={()=>enlarge(!large)}>{large?<Minimize2/>:<Maximize2/>}</button>
   </div>
   {mapOpen&&<FloorPlan active={slides?activeRoom:mode==='walk'||mode==='photo'?selected:-1} onChoose={enterRoom} viewRef={viewRef} showLocation={live&&(mode==='tour'||mode==='walk')}/>}
   <div className="szt-stage">
    <div ref={host} className="szt-canvas" style={{visibility:live?'visible':'hidden'}}/>
    {!live&&<div className={'szt-poster'+(slides?' szt-film':'')} data-playing={playing} style={{'--backdrop':'url('+cover+')'}}><img key={cover} src={cover} alt={podView(activeRoom)?(closed?'The two curved opal panels meet at the center of Suite 02.':'Open privacy doors reveal two ivory arches beneath a round light in Suite 02.'):current.name+' rendering'}/>
     <div className="szt-caption">
     {slides?<span>{current.name}</span>:mode==='photo'?<><span>{current.name}</span><button type="button" onClick={()=>switchTo('tour')}><Play/> {time>0&&time<DURATION?'Resume guided tour':ready==='failed'?'Play room views':'Start 3D tour'}<small>{clock(DURATION)}</small></button></>:<span role="status">{mode==='walk'?current.name+' · ':''}{progress===100?'Preparing the rooms…':'Loading 3D'+(progress?' · '+progress+'%':'…')}</span>}
     </div>
    </div>}
    {imaging&&<button className="szt-door" type="button" onClick={toggleDoors}
      aria-keyshortcuts={live&&mode==='walk'?'P':undefined}
      title={live&&mode==='walk'?'Press P to move the doors':undefined}>
     {closed?<ChevronsLeftRight/>:<ChevronsRightLeft/>}
     {closed?'Open privacy doors':'Close privacy doors'}
    </button>}
   </div>
   {ready==='failed'&&<p role="status" className="szt-fallback">3D is unavailable. You can still play a slideshow of all {stops.length} views. Choose Free walk to retry 3D.</p>}
   {(live||slides)&&<div className="szt-controls">
    {(mode==='tour'||slides)&&<><button className="szt-play" type="button" onClick={()=>{if(time>=DURATION)seek(0);play(!playing)}}>{playing?<Pause/>:<Play/>}{playing?'Pause':'Play'}</button><button type="button" aria-label="Restart from entrance" onClick={()=>{seek(0);play(true)}}><RotateCcw/></button><input aria-label="Guided tour position" type="range" min="0" max={DURATION} step=".1" value={time} onChange={e=>{play(false);seek(+e.target.value)}}/><span>{clock(time)} / {clock(DURATION)}</span></>}
    {mode==='orbit'&&<><button type="button" onClick={()=>api.current?.reset()}><RotateCcw/>Reset view</button><span>Drag to rotate. Pinch or scroll to zoom.</span></>}
    {mode==='walk'&&<><div className="szt-steps">
     <button type="button" aria-label="Turn left" onClick={()=>api.current?.turn(Math.PI/8)}><RotateCcw/></button>
     {[['left',ArrowLeft],['forward',ArrowUp],['back',ArrowDown],['right',ArrowRight]].map(([d,I])=><button key={d} type="button" aria-label={'Move '+d} onClick={()=>api.current?.move(d)}><I/></button>)}
     <button type="button" aria-label="Turn right" onClick={()=>api.current?.turn(-Math.PI/8)}><RotateCw/></button></div>
     <span role="status">{notice||(imaging?'Drag to look around. Use the arrow keys to move and P for the doors.':'Drag to look around. Use the controls or arrow keys to move.')}</span></>}
   </div>}
   {mode==='light'&&<div className="szt-light szt-options-lite">
    <span>Lightweight tour for this device</span>
    <button onClick={()=>switchTo('walk')}><Footprints/>Step inside this room</button>
    <button onClick={()=>switchTo('tour',true)}><Box/>Load full 3D tour</button>
   </div>}
   {mode==='photo'&&ready!=='failed'&&<div className="szt-light"><button type="button" onClick={()=>{seek(0);switchTo('slides')}}><Play size={14}/>Play the room slideshow</button></div>}
   {imaging&&<div className="szt-suite"><div><b>Suite 02　/　Design concept</b><p>Two curved panels slide around the imaging area. A circular light sits above the paired arches.</p></div><a href="/visit/body-imaging/">Explore the visit ↗</a></div>}
   <div className="szt-rooms" aria-label="Room views">{order.map(i=><button type="button" key={stops[i].image} aria-pressed={slides?i===activeRoom:i===selected&&['walk','photo'].includes(mode)} onClick={()=>{choose(i);focusView()}}><img src={still(i)} alt=""/><span><small aria-hidden="true">{marker(i)} </small>{stops[i].name}</span></button>)}</div>
  </div>
  <p className="szt-foot">Open Plan to see the 80 × 40 ft layout. Choose a room below the viewer to change the scene, or select a marker on the plan to enter in 3D.</p>
 </section>
}
