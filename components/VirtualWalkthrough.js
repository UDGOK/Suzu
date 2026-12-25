import React,{useEffect,useRef,useState} from 'react'
import {Play,Pause,RotateCcw,ArrowUp,ArrowDown,ArrowLeft,ArrowRight,Box,Footprints,Images,Maximize2,Minimize2,RotateCw} from 'lucide-react'
import {canWalk} from '../data/virtual_nav.mjs'

const FT=.3048, DURATION=36, model='/suzu/virtual/Suzu_Flagship_Virtual.glb'
const stops=[
 {name:'Reception',time:4,x:11,y:55,look:[5,47],image:'reception'},
 {name:'Gallery hall',time:8,x:13.2,y:40.4,look:[35,40.4],image:'corridor'},
 {name:'Assessment',time:12,x:15.5,y:34.5,look:[16,25],image:'assessment'},
 {name:'Garden lounge',time:19,x:36,y:47.5,look:[41,54],image:'garden'},
 {name:'Consultation',time:25,x:56.5,y:46.1,look:[56,54],image:'consult'},
 {name:'Skin imaging',time:27,x:79.2,y:34.9,look:[76.8,24.9],image:'skin'},
 {name:'Treatment',time:32,x:106,y:34.2,look:[106,26],image:'energy'}
]
const poster='/suzu/interiors/Suzu_Conservatory.jpg'
const still=i=>'/suzu/virtual/'+stops[i].image+'.jpg'
const modes=[['photo','Gallery',Images],['tour','Guided tour',Play],['walk','Free walk',Footprints],['orbit','Cutaway',Box]]
const clock=t=>'0:'+String(Math.floor(t)).padStart(2,'0')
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
function batchStatic(root,THREE,mergeGeometries){
  root.updateMatrixWorld(true);const batches=new Map(),sources=[]
  root.traverse(o=>{
    if(!o.isMesh||o.isSkinnedMesh||Array.isArray(o.material)||!o.geometry||/Entrance[ _]glass/i.test(o.name))return
    const material=o.material;if(material.transparent)return
    const g=o.geometry
    // Keep dense foliage and fittings quantized, shared and independently frustum culled.
    if((g.index?.count??g.attributes.position.count)>30000)return
    const pos=new THREE.Vector3().setFromMatrixPosition(o.matrixWorld)
    const ceil=o.name.startsWith('CEILING_')||o.name.startsWith('CEILING ')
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
// On software graphics, cluster vertices only on dense decorative objects. Keep the
// original attributes of each representative and share the reduced index across copies.
function reduceDetails(meshes,THREE){
 const shared=new Map()
 for(const mesh of meshes){
  const g=mesh.geometry,p=g.attributes.position,idx=g.index
  if(!idx||idx.count<30000)continue
  if(shared.has(p)){mesh.geometry=shared.get(p);continue}
  g.computeBoundingBox()
  const {min,max}=g.boundingBox
  const scale=axis=>16/Math.max(1e-6,max[axis]-min[axis])
  const sx=scale('x'),sy=scale('y'),sz=scale('z')
  const grid=new Int32Array(17**3).fill(-1),remap=new Uint32Array(p.count)
  for(let i=0;i<p.count;i++){
   const key=Math.round((p.getX(i)-min.x)*sx)+17*Math.round((p.getY(i)-min.y)*sy)+289*Math.round((p.getZ(i)-min.z)*sz)
   if(grid[key]===-1)grid[key]=i
   remap[i]=grid[key]
  }
  const indices=[],seen=new Set()
  for(let i=0;i<idx.count;i+=3){
   const a=remap[idx.getX(i)],b=remap[idx.getX(i+1)],c=remap[idx.getX(i+2)]
   if(a===b||a===c||b===c)continue
   const key=(a*p.count+b)*p.count+c
   if(seen.has(key))continue
   seen.add(key);indices.push(a,b,c)
  }
  if(!indices.length)continue
  const reduced=new THREE.BufferGeometry()
  for(const [name,attribute] of Object.entries(g.attributes))reduced.setAttribute(name,attribute)
  reduced.setIndex(indices)
  shared.set(p,reduced);mesh.geometry=reduced
 }
}
function makeCameraAt(camera,s){camera.position.set(s.x*FT,5.3*FT,s.y*FT);camera.lookAt(s.look[0]*FT,4.8*FT,s.look[1]*FT)}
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
 const host=useRef(null),api=useRef(null),state=useRef({t:0,i:0,mode:'photo',play:false})
 const [ready,status]=useState('idle'),[mode,setMode]=useState('photo'),[playing,setPlaying]=useState(false)
 const [time,setTime]=useState(0),[selected,setSelected]=useState(-1),[progress,setProgress]=useState(0)
 const [large,enlarge]=useState(false),[notice,warn]=useState(''),[attempt,reload]=useState(0)
 const live=mode!=='photo'&&mode!=='slides'&&ready==='ready'
 const slides=mode==='slides'||(mode==='tour'&&ready==='failed')
 function play(value){state.current.play=value;setPlaying(value)}
 function switchTo(value){
  state.current.mode=value;setMode(value);warn('')
  if(value!=='photo'&&value!=='slides'&&(ready==='idle'||(ready==='failed'&&value!=='tour'))){status('loading');setProgress(0);reload(n=>n+1)}
  if((value==='tour'||value==='slides')&&state.current.t>=DURATION)seek(0)
  if(value==='walk')api.current?.jump(state.current.i)
  play(value==='tour'||value==='slides')
 }
 function choose(i){
  state.current.i=i;setSelected(i);warn('')
  if(slides)switchTo('photo')
  else if(mode==='tour'||mode==='orbit')switchTo('walk')
  api.current?.jump(i)
 }
 function seek(v){state.current.t=v;api.current?.seek(v);setTime(v)}
 useEffect(()=>{
  // Resolve once after hydration. The mode ref also guards Strict Mode's effect replay.
  if(state.current.mode!=='photo')return
  const room=new URLSearchParams(window.location.search).get('room')
  const i=stops.findIndex(stop=>stop.image===room)
  if(i<0)return
  choose(i)
  switchTo('walk')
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
   let gl=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'})
   if(!gl)throw Error('WebGL 2 unavailable')
   const info=gl.getExtension('WEBGL_debug_renderer_info')
   const software=!!info&&/SwiftShader|llvmpipe|softpipe|Software Rasterizer|Basic Render Driver/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
   if(software&&gl.getContextAttributes()?.antialias){
    const plain=document.createElement('canvas'),cpu=plain.getContext('webgl2',{antialias:false})
    if(cpu){gl.getExtension('WEBGL_lose_context')?.loseContext();canvas=plain;gl=cpu}
   }
   renderer=new THREE.WebGLRenderer({canvas,context:gl})
   renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.07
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
   scene.add(new THREE.HemisphereLight('#fffcf5','#a0988a',1),new THREE.AmbientLight('#f8e6d1',.22))
   const sun=new THREE.DirectionalLight('#fff8ed',1.1)
   sun.position.set(12,26,18);scene.add(sun)
   const fineDetails=[],decor=[]
   if(software){
    // CPU rasterizers struggle with the reflection prepass and physically based shaders.
    const simple=new Map()
    scene.add(new THREE.AmbientLight('#fff6e7',1.15))
    root.updateMatrixWorld(true)
    root.traverse(o=>{
     if(!o.isMesh||Array.isArray(o.material))return
     const m=o.material
     if(!simple.has(m)){
      const {color,map,emissive,side,transparent,opacity,alphaTest,depthWrite,vertexColors}=m
      simple.set(m,new THREE.MeshLambertMaterial({color,map,emissive,side,transparent,opacity,alphaTest,depthWrite,vertexColors}))
     }
     o.material=simple.get(m)
     if(/^(potted_plant_|tree_small_|Warm white LED)/.test(m.name))decor.push(o)
     if(/^potted_plant_/.test(m.name))fineDetails.push([o,o.getWorldPosition(new THREE.Vector3())])
    })
   }else{
    const pm=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment()
    env=pm.fromScene(room,.04);scene.environment=env.texture;scene.environmentIntensity=.65;room.dispose();pm.dispose()
   }
   const lamps=Array.from({length:software?1:4},()=>{const light=new THREE.PointLight('#fff0d7',26,7,2);scene.add(light);return light})
   const roof=[]
   batchStatic(root,THREE,mergeGeometries);scene.add(root)
   if(software)reduceDetails(decor,THREE)
   root.traverse(o=>{if(/^CEILING[_ ]/.test(o.name))roof.push(o)})
   const walk=new THREE.PerspectiveCamera(65,1,.03,200),orbit=new THREE.PerspectiveCamera(45,1,.05,200)
   control=new OrbitControls(orbit,canvas)
   control.minDistance=10;control.maxDistance=140;control.maxPolarAngle=Math.PI*.48
   control.enableDamping=true;control.enabled=false;control.addEventListener('change',()=>{dirty=true})
   const reset=()=>{control.target.set(18.3,0,9.15);orbit.position.copy(control.target).addScaledVector(new THREE.Vector3(14,29,23),Math.max(1,1.38/orbit.aspect));control.update();dirty=true}
   const resize=()=>{
    const w=node.clientWidth,h=node.clientHeight
    if(!w||!h||dead)return
    const maxSide=software?(s.play?480:720):(s.play?960:1440)
    const scale=Math.min(window.devicePixelRatio||1,maxSide/Math.max(w,h))
    renderer.setSize(Math.round(w*scale),Math.round(h*scale),false)
    for(const camera of [walk,orbit,guided]){camera.aspect=w/h;camera.updateProjectionMatrix()}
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
    if(canWalk(pos.x,pos.z)){walk.position.copy(pos);warn('');dirty=true}
    else warn('Turn toward a doorway or choose another room.')
   }
   const turn=angle=>{walk.rotateOnWorldAxis(up,angle);dirty=true}
   const jump=i=>{makeCameraAt(walk,stops[i]);dirty=true}
   jump(s.i);seek(s.t)
   api.current={move,turn,jump,seek,reset}
   const keys=e=>{
    if(s.mode!=='walk'||e.metaKey||e.altKey||e.ctrlKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return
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
   const pos=new THREE.Vector3()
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
    if(s.play&&s.mode==='tour'){
     mixer.update(delta);s.t=Math.min(DURATION,s.t+delta);dirty=true
     if(now-shown>100||s.t===DURATION){shown=now;setTime(s.t)}
     if(s.t===DURATION)play(false)
    }
    if(control.enabled)control.update()
    // Keep UI input and the timeline live while the CPU finishes the last frame.
    if(pending){
     if(gl.clientWaitSync(pending,0,0)===gl.TIMEOUT_EXPIRED){frame=requestAnimationFrame(draw);return}
     gl.deleteSync(pending);pending=null
    }
    if(dirty&&s.mode!=='photo'&&s.mode!=='slides'){
     const active=s.mode==='tour'?guided:control.enabled?orbit:walk
     active.getWorldPosition(pos)
     for(const [mesh,center] of fineDetails)mesh.visible=control.enabled||center.distanceToSquared(pos)<64
     lamps.forEach((light,i)=>{light.position.set(pos.x+(software?0:i%2?2:-2),2.6,pos.z+(software?0:i<2?2:-2));light.intensity=control.enabled?0:software?12:26})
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
 const activeRoom=slides?Math.min(stops.length-1,Math.floor(time*stops.length/DURATION)):selected
 const cover=activeRoom<0?poster:still(activeRoom)
 const current=stops[Math.max(0,activeRoom)]
 return <section className="sz-tour">
  <div className="szt-intro"><h1>Inside <em>Suzu</em></h1><p>Explore the proposed Tulsa clinic, from the garden lounge to the private treatment rooms.</p></div>
  <div className={'szt-shell'+(large?' szt-large':'')}>
   <div className="szt-bar">
    <div className="szt-options">{modes.map(([id,text,Icon])=><button type="button" key={id} aria-pressed={mode===id||(id==='photo'&&mode==='slides')} onClick={()=>switchTo(id)}><Icon/>{text}</button>)}</div>
    <button type="button" aria-label={large?'Exit full view':'Expand tour'} aria-pressed={large} onClick={()=>enlarge(!large)}>{large?<Minimize2/>:<Maximize2/>}</button>
   </div>
   <div className="szt-stage">
    <div ref={host} className="szt-canvas" style={{visibility:live?'visible':'hidden'}}/>
    {!live&&<div className="szt-poster"><img key={cover} src={cover} alt={activeRoom<0?'Suzu garden lounge design concept':current.name+' rendering'}/>
     <div className="szt-caption">
     {slides?<span>{current.name}</span>:mode==='photo'?<><span>{selected<0?'Interior concept':current.name}</span><button type="button" onClick={()=>switchTo('tour')}><Play/> {time>0&&time<DURATION?'Resume guided tour':ready==='failed'?'Play room views':'Start 3D tour'}<small>0:36</small></button></>:<span role="status">{mode==='walk'&&selected>=0?current.name+' · ':''}{progress===100?'Preparing the rooms…':'Loading 3D'+(progress?' · '+progress+'%':'…')}</span>}
     </div>
    </div>}
   </div>
   {ready==='failed'&&<p role="status" className="szt-fallback">3D is unavailable. The guided tour uses still views of all seven rooms. Choose Free walk to retry 3D.</p>}
   {(live||slides)&&<div className="szt-controls">
    {(mode==='tour'||slides)&&<><button className="szt-play" type="button" onClick={()=>{if(time>=DURATION)seek(0);play(!playing)}}>{playing?<Pause/>:<Play/>}{playing?'Pause':'Play'}</button><button type="button" aria-label="Restart from entrance" onClick={()=>{seek(0);play(true)}}><RotateCcw/></button><input aria-label="Guided tour position" type="range" min="0" max="36" step=".1" value={time} onChange={e=>{play(false);seek(+e.target.value)}}/><span>{clock(time)} / 0:36</span></>}
    {mode==='orbit'&&<><button type="button" onClick={()=>api.current?.reset()}><RotateCcw/>Reset view</button><span>Drag to rotate. Pinch or scroll to zoom.</span></>}
    {mode==='walk'&&<><div className="szt-steps">
     <button type="button" aria-label="Turn left" onClick={()=>api.current?.turn(Math.PI/8)}><RotateCcw/></button>
     {[['left',ArrowLeft],['forward',ArrowUp],['back',ArrowDown],['right',ArrowRight]].map(([d,I])=><button key={d} type="button" aria-label={'Move '+d} onClick={()=>api.current?.move(d)}><I/></button>)}
     <button type="button" aria-label="Turn right" onClick={()=>api.current?.turn(-Math.PI/8)}><RotateCw/></button></div>
     <span role="status">{notice||'Drag to look around. Use the controls or arrow keys to move.'}</span></>}
   </div>}
   {mode==='photo'&&ready!=='failed'&&<div className="szt-light"><button type="button" onClick={()=>{seek(0);switchTo('slides')}}><Play size={14}/>Play the seven-room slideshow</button></div>}
   <div className="szt-rooms" aria-label="Room views">{stops.map(({name},i)=><button type="button" key={name} aria-pressed={slides?i===activeRoom:i===selected&&['walk','photo'].includes(mode)} onClick={()=>choose(i)}><img src={still(i)} alt=""/><span>{name}</span></button>)}</div>
  </div>
  <p className="szt-foot">Choose a thumbnail to see a room. During the 3D tour, selecting a room switches to free walk.</p>
 </section>
}
