import {useEffect,useRef,useState} from 'react'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'

function dispose(root) {
  const materials=new Set()
  root.traverse(o=>{
    if (!o.isMesh) return
    o.geometry.dispose()
    for (const m of [o.material].flat()) materials.add(m)
  })
  for (const m of materials) {
    for (const v of Object.values(m)) if(v?.isTexture) v.dispose()
    m.dispose()
  }
}

// Fetch bytes through the authenticated file endpoint. The private models are self-contained.
async function sceneFile(url,signal) {
  const response=await fetch(url,{cache:'no-store',signal})
  if(!response.ok)throw new Error('Model unavailable')
  const manager=new T.LoadingManager()
  manager.setURLModifier(path=>{
    if(/^(blob:|data:)/.test(path))return path
    throw new Error('External model reference')
  })
  return (await new GLTFLoader(manager).parseAsync(await response.arrayBuffer(),'')).scene
}

export default function PrivateModel({url,cover,room,open,cut,reset,config,onFail}){
  const mount=useRef(), api=useRef(), state=useRef({open,cut,reset})
  const [phase,show]=useState('loading')
  useEffect(()=>{
    state.current={open,cut,reset}
    api.current?.sync()
  },[open,cut,reset])
  useEffect(()=>{
    const host=mount.current
    const stop=new AbortController()
    let dead=false,frame,gl,env,controls,sizer
    const scene=new T.Scene()
    const camera=new T.PerspectiveCamera(40,1,.04,80)
    const error=()=>{if(!dead){show('failed');onFail(true)}}
    const lost=e=>{e.preventDefault();error()}
    const create=async()=>{
      const canvas=document.createElement('canvas')
      const context=canvas.getContext('webgl2',{antialias:true,alpha:false})
      if(!context)throw new Error('No WebGL')
      const info=context.getExtension('WEBGL_debug_renderer_info')
      const software=info && /SwiftShader|llvmpipe|softpipe|Software Rasterizer|Basic Render Driver/i.test(context.getParameter(info.UNMASKED_RENDERER_WEBGL))
      gl=new T.WebGLRenderer({canvas,context,antialias:true})
      gl.setPixelRatio(software ? 0.95 : Math.min(window.devicePixelRatio||1,1.8))
      gl.toneMapping=T.ACESFilmicToneMapping
      gl.toneMappingExposure=1.09
      gl.shadowMap.enabled=!software
      gl.shadowMap.type=T.PCFSoftShadowMap
      canvas.setAttribute('aria-label',room?'Interactive proposed room':'Interactive equipment model')
      canvas.addEventListener('webglcontextlost',lost)
      host.appendChild(canvas)
      const model=await sceneFile(url,stop.signal)
      if(dead){dispose(model);return}
      scene.add(model)
      if(!room) model.rotation.y=Math.PI/2
      const doors=[],shell=[]
      const materials=new Map()
      model.traverse(o=>{
        const sign=o.name.startsWith('LeafL_')?-1:o.name.startsWith('LeafR_')?1:0
        if(sign)doors.push([o,sign,o.position.x])
        if(sign||/^(Roof_|Room_(Left|Right|Back)|Screen_Front|Screen_(Left|Right)|Cabinet_)/.test(o.name))shell.push(o)
        if(o.isMesh){
          if(software && o.material?.isMeshStandardMaterial){
            const {material:m}=o
            if(!materials.has(m)){
              const {color,emissive,emissiveIntensity,side}=m
              materials.set(m,new T.MeshLambertMaterial({color,emissive,emissiveIntensity,side}))
            }
            o.material=materials.get(m)
          }
          o.receiveShadow=true
          o.castShadow=!o.name.startsWith('Roof_')&&!o.name.startsWith('Room_')
        }
      })
      scene.background=new T.Color(0xe9dfcf)
      if(!software){
        const studio=new RoomEnvironment(),pm=new T.PMREMGenerator(gl)
        env=pm.fromScene(studio,.035)
        pm.dispose()
        studio.dispose()
        scene.environment=env.texture
        scene.environmentIntensity=.64
      } else {
        materials.forEach((_,original)=>original.dispose())
        const bounce=new T.DirectionalLight(0xffeadc,1.2)
        bounce.position.set(3,2,1.7)
        scene.add(bounce)
      }
      const key=new T.DirectionalLight(0xfff1dc,1.75)
      key.position.set(-2.2,5.5,4)
      key.castShadow=!software
      key.shadow.mapSize.set(1024,1024)
      Object.assign(key.shadow.camera,{left:-3.8,right:3.8,top:3.8,bottom:-3.8,near:.5,far:14})
      key.shadow.normalBias=.012
      key.shadow.bias=-.0003
      scene.add(key,new T.HemisphereLight(0xfffbf1,0xe2d0bb,software ? 1.56 : .64))
      const fill=new T.PointLight(0xffeed9,3.4,5)
      fill.position.set(0,2.32,.25)
      scene.add(fill)
      if(!room){
        const floor=new T.Mesh(new T.CircleGeometry(14,80),new T.ShadowMaterial({opacity:.2}))
        floor.rotation.x=-Math.PI/2
        floor.position.y=-.003
        floor.receiveShadow=true
        scene.add(floor)
      }
      controls=new OrbitControls(camera,canvas)
      controls.enablePan=false
      controls.minDistance=room?2:1.4
      controls.maxDistance=16
      controls.minPolarAngle=.03
      controls.maxPolarAngle=Math.PI*.5
      let prev={},current=state.current.open?1:0,target=current,from=current,started=0
      const pose=()=>{
        const cut=room&&state.current.cut
        controls.minAzimuthAngle=room&&!cut?-.52:-Infinity
        controls.maxAzimuthAngle=room&&!cut ? .52 : Infinity
        controls.maxPolarAngle=room&&!cut?Math.PI*.53:Math.PI*.499
        controls.minPolarAngle=room&&!cut?1.29:.025
        const dist=room&&!cut?Math.max(5.74,1.56+5.57/camera.aspect):Math.max(6.15,6.85/camera.aspect)
        controls.target.set(0,room&&!cut?1.46:1.17,room&&!cut ? .48 : 0)
        const dir=room&&!cut?[.126,.017,1]:cut?[.38,.83,1]:[.84,.46,1]
        camera.position.set(...dir).normalize().multiplyScalar(dist).add(controls.target)
        controls.update()
      }
      const draw=()=>{
        if(dead)return
        const t=window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : Math.min(1,(performance.now()-started)/720)
        current=t===1?target:from+(target-from)*t*t*(3-2*t)
        for (const [leaf,sign,x] of doors)leaf.position.x=x+sign*config.travel*current
        gl.render(scene,camera)
        frame=current===target?null:requestAnimationFrame(draw)
      }
      const schedule=()=>{if(!frame&&!dead)frame=requestAnimationFrame(draw)}
      const sync=()=>{
        const s=state.current
        if(target!==Number(s.open)){
          from=current
          target=Number(s.open)
          started=performance.now()
        }
        if(room)for(const part of shell)part.visible=!s.cut
        if(s.reset!==prev.reset||s.cut!==prev.cut)pose()
        prev=s
        schedule()
      }
      controls.addEventListener('change',schedule)
      const size=()=>{
        const w=host.clientWidth,h=host.clientHeight
        if(!h||!w||dead)return
        camera.aspect=w/h
        camera.updateProjectionMatrix()
        gl.setSize(w,h,false)
        pose();schedule()
      }
      sizer=new ResizeObserver(size)
      sizer.observe(host)
      size()
      api.current={sync}
      sync()
      show('ready')
    }
    create().catch(error)
    return ()=>{
      dead=true
      api.current=null
      stop.abort()
      cancelAnimationFrame(frame)
      sizer?.disconnect()
      controls?.dispose()
      scene.traverse(o=>o.shadow?.dispose())
      dispose(scene)
      env?.dispose()
      if(gl){
        gl.domElement.removeEventListener('webglcontextlost',lost)
        gl.domElement.remove()
        gl.dispose();gl.forceContextLoss()
      }
    }
  },[url,room,config,onFail])
  return <div className="oa-window">
    {phase!=='ready'&& <img src={cover} alt="Proposed room with privacy doors open"/>}
    <div className="oa-mount" ref={mount} hidden={phase==='failed'}/>
    {phase!=='ready' && <span role="status">{phase==='failed'?'3D unavailable · Room illustration':'Loading 3D…'}</span>}
  </div>
}
