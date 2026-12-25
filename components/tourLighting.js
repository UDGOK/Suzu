// The room atlas was baked in metres from the SUZU mesh. Each chart describes
// an axis-aligned surface, including separate sides of interior partitions.
async function readBake(THREE) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 5500)
  async function read(name) {
    const r = await fetch('/suzu/light/' + name, {signal: controller.signal})
    if (!r.ok) throw new Error('Lighting unavailable')
    return name.endsWith('.json') ? r.json() : r.blob()
  }
  try {
    const [rows, data] = await Promise.all([read('planes.json'), read('rooms.webp')])
    const image = await createImageBitmap(data, {colorSpaceConversion:'none'})
    const atlas = new THREE.Texture(image)
    atlas.flipY = false
    atlas.channel = 1
    atlas.needsUpdate = true
    return {atlas, charts: new Map(rows.map(([name, count, rects]) => [name, {count, rects}]))}
  } catch {
    // The GLB's original vertex lighting remains available without the atlas.
    return {}
  } finally {
    clearTimeout(timeout)
  }
}

function projectSurface(THREE, mesh, chart) {
  const {position, normal} = mesh.geometry.attributes
  if (chart.count !== position.count) return false
  const p = new THREE.Vector3(), n = new THREE.Vector3()
  const world = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld)
  const uv = new Float32Array(position.count * 2)
  const [front, back] = chart.rects
  for (let i = 0; i < position.count; ++i) {
    p.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
    n.fromBufferAttribute(normal, i).applyNormalMatrix(world)
    const rect = back && n.getComponent(front[11]) * front[0] < 0 ? back : front
    const [, u, v, w, h, x, y, width, height, a, b] = rect
    uv[i*2] = (x + width * (p.getComponent(a) - u) / w) / 2048
    uv[i*2+1] = (y + height * (p.getComponent(b) - v) / h) / 2048
  }
  mesh.geometry.setAttribute('uv1', new THREE.BufferAttribute(uv, 2))
  return true
}

// Keep view-dependent reflections and the original normal maps. The irradiance
// atlas replaces the coarse per-vertex shading on the large static surfaces.
function bakedFinish(source, atlas) {
  const m = source.clone()
  m.vertexColors = false
  m.lightMap = atlas
  m.lightMapIntensity = 0
  m.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      vec3 roomLight = lightMapTexel.rgb * 2.08;
      roomLight *= mix(vec3(0.70), vec3(1.08), smoothstep(vec3(0.0), vec3(1.0), roomLight));
      reflectedLight.directDiffuse *= roomLight;
      reflectedLight.indirectDiffuse *= roomLight;
      reflectedLight.indirectSpecular *= clamp(roomLight * 2.0, 0.15, 1.0);
    `)
  }
  return m
}

// Wrap the existing grain texture around the olive trunk in world units.
// UVs follow the vertical grain rather than stretching across the canopy.
function finishBark(THREE, mesh, oak) {
  const p = new THREE.Vector3(), position = mesh.geometry.attributes.position
  const uv = new Float32Array(position.count * 2)
  for (let i = 0; i < position.count; ++i) {
    p.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
    uv[2*i] = p.y * 1.3
    uv[2*i+1] = 4.2 * (p.x * 0.74 + p.z * 0.67 + Math.sin(p.y*9+p.x*3.5)*0.022)
  }
  mesh.geometry.setAttribute('uv', new THREE.BufferAttribute(uv,2))
  const m = mesh.material
  m.map = oak.clone()
  m.map.repeat.set(1,1)
  m.map.offset.set(0,0)
  m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping
  m.map.needsUpdate = true
  m.color.setRGB(2.05, 3.85, 7.05)
}

export async function applyTourLighting({THREE,root,scene,renderer,software,skylight,fill}) {
  const {atlas, charts} = await readBake(THREE)
  const processed = new Set(), baked = new Map(), seams = []
  root.updateMatrixWorld(true)
  let oak
  root.traverse(o => {
    if (o.material?.name === 'Natural oak') oak = o.material.map
  })
  root.traverse(mesh => {
    if (!mesh.isMesh || Array.isArray(mesh.material)) return
    // Suppress the sub-pixel, coplanar joint strips that shimmer at eye height.
    // The honed stone texture already carries its own grout lines.
    if (mesh.name.startsWith('Limestone_seam')) {
      seams.push(mesh)
      return
    }
    const m = mesh.material
    if (!processed.has(m)) {
      processed.add(m)
      if (m.name.includes('fluted bark') && oak) finishBark(THREE, mesh, oak)
      if (m.name.includes('silver green leaves')) m.color.setRGB(0.49, 0.65, 0.72)
      if (/^(Distant ridge|Sunlit grass|Juniper grove|Far slope|Ochre earth|Russet clay|Gilt furrow)/.test(m.name)) {
        m.vertexColors = false
      }
      if (m.map && !software) m.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
      if (m.normalMap) m.normalScale.multiplyScalar(0.76)
      if (/^(Dark walnut|Walnut veneer)/.test(m.name)) {
        m.color.multiply(new THREE.Color(1.30,1.43,1.56))
        if (m.normalMap) m.normalScale.multiplyScalar(0.45)
      }
      if (m.name === 'Walnut veneer') {
        // Vertical veneer grain on the tall imaging-room cabinet.
        m.color.setRGB(0.74,0.84,0.94)
        for (const tex of [m.map,m.normalMap]) if (tex) {
          tex.rotation = Math.PI/2
          tex.repeat.set(1.6,1.6)
        }
      }
      if (m.name === 'Fluted opal diffuser') {
        m.emissiveIntensity = 0.48
        m.color.setRGB(0.68,0.69,0.64)
        m.onBeforeCompile = shader => {
          shader.fragmentShader = shader.fragmentShader.replace('#include <aomap_fragment>', `
            #include <aomap_fragment>
            float edge = 1.0 - abs(dot(normal, normalize(vViewPosition)));
            reflectedLight.indirectDiffuse *= 0.70 + 0.62 * pow(clamp(edge,0.0,1.0), 2.0);
          `)
        }
      }
      if (/^(Stone ivory|Limewash|Limestone plaster|Large format)/.test(m.name)) {
        m.color.multiply(new THREE.Color(1.00,1.025,1.045))
      }
      if (/^Translucent warm glass/.test(m.name)) {
        m.opacity = 0.082
        if (!software) m.roughness = 0.095
      }
      if (/^(Brushed architectural brass|Champagne bronze|Satin champagne bronze)/.test(m.name)) {
        if (!software) {
          m.metalness = 0.54
          m.roughness = 0.33
        }
        m.color.multiply(new THREE.Color(0.95,1.08,1.24))
      }
    }
    const chart = charts?.get(mesh.name)
    if (chart && projectSurface(THREE, mesh, chart)) {
      if (!baked.has(m)) baked.set(m, bakedFinish(m, atlas))
      mesh.material = baked.get(m)
    }
  })
  for (const m of seams) m.removeFromParent()
  renderer.toneMappingExposure = software ? 1.10 : 0.88
  scene.environmentIntensity = 0.43
  // Daylight and the imaging canopy have fixed origins. Moving a camera lamp
  // through the rooms would cause surfaces to pulse as visitors move around.
  fill.position.set(11.125,2.48,1.731)
  fill.color.set('#fff9f0')
  fill.distance = 3.32
  skylight.color.set('#fff9ee')
  const frame = orbit => {
    fill.intensity = orbit ? 1.0 : 3.5
    skylight.intensity = orbit ? 2.3 : 7.7
  }
  frame(false)
  return {frame, dispose() {
    atlas?.image.close()
    atlas?.dispose()
    for (const m of baked.keys()) m.dispose()
  }}
}
