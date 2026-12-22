import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const DOOR_WIDTH = 2.25
const DOOR_SPRING = 2.15
const DOOR_TOP = 3.48
const PI = Math.PI

function ease(value, start, end) {
  const t = Math.min(1, Math.max(0, (value-start)/(end-start)))
  return t*t*(3-2*t)
}

function surfaceTexture(kind) {
  const surface = document.createElement('canvas')
  surface.width = surface.height = 512
  const ctx = surface.getContext('2d')
  let state = 1423
  function random() {
    state = (1664525*state+1013904223) >>> 0
    return state/4294967296
  }
  ctx.fillStyle = kind==='wood' ? '#47271c' : '#413c39'
  ctx.fillRect(0,0,512,512)
  if (kind==='wood') {
    for(let i=0;i<1400;i++) {
      ctx.fillStyle = random()<.45 ? '#17100b30' : '#ab784126'
      ctx.fillRect(random()*512,0,.4+random()*4,512)
    }
  } else {
    for(let row=0;row<8;row++) {
      for(let col=-1;col<6;col++) {
        const x = col*102+(row%2)*51
        const y = row*64
        const tone = 80+Math.floor(random()*54)
        const stone = ctx.createLinearGradient(x,y,x,y+64)
        stone.addColorStop(0,`rgb(${tone+23},${tone+16},${tone+9})`)
        stone.addColorStop(.1,`rgb(${tone+5},${tone},${tone-5})`)
        stone.addColorStop(1,`rgb(${tone-9},${tone-14},${tone-19})`)
        ctx.fillStyle=stone
        ctx.fillRect(x+2,y+2,98,60)
      }
    }
  }
  const pixels = ctx.getImageData(0,0,512,512)
  for(let i=0;i<pixels.data.length;i+=4) {
    const noise = (random()-.5)*34
    for(let channel=0;channel<3;channel++) pixels.data[i+channel] += noise
  }
  ctx.putImageData(pixels,0,0)
  const texture = new THREE.CanvasTexture(surface)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  return texture
}

function signTexture(text) {
  const canvas = document.createElement('canvas')
  canvas.width=512
  canvas.height=100
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#211814'
  ctx.fillRect(0,0,512,100)
  ctx.strokeStyle='#a07a44'
  ctx.lineWidth=4
  ctx.strokeRect(8,8,496,84)
  ctx.fillStyle='#f0d69b'
  ctx.font='bold 40px Georgia'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.fillText(text,256,52)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace=THREE.SRGBColorSpace
  return map
}

function archPoints(width,spring,top) {
  const halves=[]
  for(let i=0;i<=12;i++) {
    const arc=i/12
    halves.push(new THREE.Vector2(-width/2*(1-arc*arc),spring+(top-spring)*arc))
  }
  return [...halves,...halves.slice(0,-1).reverse().map(p=>new THREE.Vector2(-p.x,p.y))]
}

export function createSkillsSet(canvas) {
  let renderer
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias:true }) }
  catch { return null }
  renderer.setClearColor('#130d15')
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.22

  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2('#1b1520',.043)
  const camera = new THREE.PerspectiveCamera(63,1,.04,58)
  camera.rotation.order='YXZ'
  const ambient = new THREE.HemisphereLight('#bac3e2','#604635',1.58)
  scene.add(ambient)
  const stoneMap=surfaceTexture('stone')
  const stone = new THREE.MeshStandardMaterial({map:stoneMap,bumpMap:stoneMap,bumpScale:.025,roughness:.89,side:THREE.DoubleSide})
  const ribs = new THREE.MeshStandardMaterial({color:'#a19279',roughness:.81})
  const gilding = new THREE.MeshStandardMaterial({color:'#d19643',metalness:.55,roughness:.38})
  const darkWood = new THREE.MeshStandardMaterial({map:surfaceTexture('wood'),roughness:.72})
  const doorArt = new THREE.MeshStandardMaterial({map:darkWood.map,roughness:.68})
  const runner = new THREE.MeshStandardMaterial({color:'#76212a',roughness:.98})
  const floor = new THREE.MeshStandardMaterial({map:stoneMap,color:'#9d8a79',roughness:.68,side:THREE.DoubleSide})
  const sleeve = new THREE.MeshStandardMaterial({color:'#281d24',roughness:.92})
  const flameMaterial = new THREE.MeshBasicMaterial({color:'#ffe19b'})
  const lanterns=[]
  const staticGeometry = new Map()
  let disposed = false
  const addedTextures = []
  const loader = new THREE.TextureLoader()
  function loadArtwork(file, apply) {
    loader.load('/images/'+file,texture=>{
      if(disposed) { texture.dispose(); return }
      texture.colorSpace=THREE.SRGBColorSpace
      texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
      addedTextures.push(texture)
      apply(texture)
    })
  }
  loadArtwork('corridor-stone.jpg',texture=>{
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping
    for(const material of [stone,floor]) {
      material.map=texture
      material.bumpMap=texture
      material.bumpScale=.022
      material.needsUpdate=true
    }
  })
  loadArtwork('corridor-carvings.jpg',texture=>{
    doorArt.map=texture
    doorArt.bumpMap=texture
    doorArt.bumpScale=.028
    doorArt.needsUpdate=true
  })
  loadArtwork('corridor-runner.jpg',texture=>{
    texture.wrapT=THREE.RepeatWrapping
    runner.map=texture
    runner.color.set('#e6d1b9')
    runner.needsUpdate=true
  })

  function mesh(geometry,material,parent=scene) {
    const object=new THREE.Mesh(geometry,material)
    parent.add(object)
    return object
  }
  function batch(geometry,material) {
    const list=staticGeometry.get(material)||[]
    list.push(geometry)
    staticGeometry.set(material,list)
  }
  function box(w,h,d,x,y,z,material,parent) {
    const geometry=new THREE.BoxGeometry(w,h,d)
    if (!parent) {
      geometry.translate(x,y,z)
      batch(geometry,material)
      return
    }
    const object=mesh(geometry,material,parent)
    object.position.set(x,y,z)
    return object
  }
  function plane(w,h,x,y,z,yaw,pitch,material,repeatX,repeatY) {
    const geometry=new THREE.PlaneGeometry(w,h)
    const uv=geometry.attributes.uv
    for(let n=0;n<uv.count;n++) uv.setXY(n,uv.getX(n)*repeatX,uv.getY(n)*repeatY)
    geometry.rotateX(pitch)
    geometry.rotateY(yaw)
    geometry.translate(x,y,z)
    batch(geometry,material)
  }
  function arch(width,spring,top,radius,parent,yaw=0,x=0,z=0) {
    const pts=[new THREE.Vector2(-width/2,0),...archPoints(width,spring,top),new THREE.Vector2(width/2,0)]
    const path=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p.x,p.y,0)),false,'centripetal')
    const geo=new THREE.TubeGeometry(path,36,radius,6,false)
    if(parent) return mesh(geo,ribs,parent)
    geo.rotateY(yaw)
    geo.translate(x,0,z)
    batch(geo,ribs)
  }
  function lantern(x,y,z,intensity=14) {
    box(.22,.08,.22,x,y-.17,z,gilding)
    box(.18,.055,.18,x,y+.17,z,gilding)
    for(const dx of [-.09,.09]) for(const dz of [-.09,.09]) {
      box(.015,.31,.015,x+dx,y,z+dz,gilding)
    }
    const flame=mesh(new THREE.SphereGeometry(.091,10,8),flameMaterial)
    flame.position.set(x,y,z)
    flame.scale.set(.66,1.7,.66)
    const light=new THREE.PointLight('#ffb367',intensity,9,1.75)
    light.position.copy(flame.position)
    scene.add(light)
    lanterns.push({light,flame,intensity})
  }

  plane(6.4,30,0,0,-6,0,-PI/2,floor,2,7)
  plane(2.06,28,0,.022,-6,0,-PI/2,runner,1,7)
  plane(6.4,5.6,0,2.8,-21,0,0,stone,2,1.7)
  plane(30,5.6,3.2,2.8,-6,-PI/2,0,stone,8,1.7)

  // Side-wall openings are real holes. Infill over each pointed arch is
  // built from its outline, leaving the entire doorway clear.
  const stations=[{z:0,label:'I  ·  SKILLS'},{z:-8,label:'II  ·  PROJECTS'}]
  let from=-21
  for(const {z} of [...stations].reverse()) {
    const edge=z-DOOR_WIDTH/2
    plane(edge-from,5.6,-3.2,2.8,(edge+from)/2,PI/2,0,stone,(edge-from)/3.6,1.7)
    from=z+DOOR_WIDTH/2
  }
  plane(9-from,5.6,-3.2,2.8,(from+9)/2,PI/2,0,stone,(9-from)/3.6,1.7)

  // The vaulted ceiling and repeating ribs give the corridor depth cues
  // as the nearest pillars and beams move past the fixed lens.
  const ceiling=archPoints(6.4,4.25,5.65)
  for(let i=1;i<ceiling.length;i++) {
    const a=ceiling[i-1], b=ceiling[i]
    const geometry=new THREE.BufferGeometry()
    geometry.setAttribute('position',new THREE.Float32BufferAttribute([a.x,a.y,9,b.x,b.y,9,b.x,b.y,-21,a.x,a.y,-21],3))
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute([a.x/3,0,b.x/3,0,b.x/3,7,a.x/3,7],2))
    geometry.setIndex([0,1,2,0,2,3])
    const triangles=geometry.toNonIndexed()
    triangles.computeVertexNormals()
    batch(triangles,stone)
    geometry.dispose()
  }
  for(const z of [7,3,-3.6,-11.8,-17.5,-20.8]) {
    arch(6.12,4.18,5.48,.10,null,0,0,z)
    for(const side of [-1,1]) {
      box(.34,.32,.46,side*3.02,.16,z,ribs)
      box(.29,.23,.43,side*3.01,4.21,z,ribs)
      for(const [y,top,bottom,h] of [[.33,.20,.24,.11],[.41,.185,.205,.045],[3.97,.22,.16,.17],[4.07,.23,.22,.048]]) {
        const collar=new THREE.CylinderGeometry(top,bottom,h,12)
        collar.translate(side*3.055,y,z)
        batch(collar,ribs)
      }
    }
  }
  for(const z of [4,-2.55,-6,-11.4,-15.8]) {
    const side=z===-6 ? 1 : -1
    lantern(side*2.95,2.43,z,17)
    lantern(-side*2.95,2.52,z-1.15,13)
  }

  const tapestry = new THREE.MeshStandardMaterial({color:'#6c2029',roughness:.94,side:THREE.DoubleSide})
  for(const z of [2.7,-4.1,-11.1,-16.3]) {
    for(const side of [-1,1]) {
      const shape=new THREE.Shape().moveTo(-.34,0).lineTo(0,-.17)
        .lineTo(.34,0).lineTo(.34,1.24).lineTo(-.34,1.24).closePath()
      const cloth=new THREE.ShapeGeometry(shape)
      cloth.rotateY(PI/2)
      cloth.translate(side*3.06,2.77,z)
      batch(cloth,tapestry)
      box(.08,.035,.77,side*3.05,4.03,z,gilding)
      const emblem=new THREE.TorusGeometry(.104,.012,6,20)
      emblem.rotateY(PI/2)
      emblem.translate(side*3.035,3.49,z)
      batch(emblem,gilding)
    }
  }

  const doors = stations.map(({z,label})=>{
    const portal=new THREE.Group()
    portal.position.set(-3.17,0,z)
    portal.rotation.y=PI/2
    scene.add(portal)
    const outline=archPoints(DOOR_WIDTH,DOOR_SPRING,DOOR_TOP)
    const wall=new THREE.Shape()
      .moveTo(-DOOR_WIDTH/2,5.6).lineTo(-DOOR_WIDTH/2,DOOR_SPRING)
    outline.forEach(p=>wall.lineTo(p.x,p.y))
    wall.lineTo(DOOR_WIDTH/2,5.6).closePath()
    const wallGeo=new THREE.ShapeGeometry(wall)
    const wallUV=wallGeo.attributes.uv
    for(let i=0;i<wallUV.count;i++) wallUV.setXY(i,wallUV.getX(i)*.35,wallUV.getY(i)*.3)
    mesh(wallGeo,stone,portal)
    arch(DOOR_WIDTH+.14,DOOR_SPRING,DOOR_TOP+.10,.104,portal)
    arch(DOOR_WIDTH+.44,DOOR_SPRING,DOOR_TOP+.28,.075,portal).position.z=-.02
    const sign=mesh(new THREE.PlaneGeometry(1.68,.33),new THREE.MeshBasicMaterial({map:signTexture(label)}),portal)
    sign.position.set(0,3.99,.08)
    const leaves=[-1,1].map(side=>{
      const hinge=new THREE.Group()
      hinge.position.set(side*DOOR_WIDTH/2,0,-.025)
      portal.add(hinge)
      const local = x=>x-side*DOOR_WIDTH/2
      const edge = new THREE.Shape().moveTo(local(side*DOOR_WIDTH/2),.032).lineTo(local(-side*.009),.032)
      const half=outline.filter(p=>side*p.x>=-1e-6)
      const topToSide=side<0 ? [...half].reverse() : half
      topToSide.forEach(p=>edge.lineTo(local(p.x),p.y-.035))
      edge.closePath()
      const woodGeo=new THREE.ExtrudeGeometry(edge,{depth:.095,bevelEnabled:false})
      const woodUV=woodGeo.attributes.uv
      const vertex=woodGeo.attributes.position
      for(let n=0;n<woodUV.count;n++) {
        woodUV.setXY(n,.5+(vertex.getX(n)+hinge.position.x)/DOOR_WIDTH,vertex.getY(n)/DOOR_TOP)
      }
      mesh(woodGeo,[doorArt,darkWood],hinge)
      return hinge
    })

    // Stone jambs carry the visitor from the corridor through the threshold.
    for(const side of [-1,1]) {
      plane(1.25,3.5,-3.83,1.75,z+side*1.126,0,0,stone,.4,1.1)
      plane(7.2,4.9,-7.02,2.45,z+side*2.48,0,0,stone,2.3,1.56)
    }
    plane(7.3,5,-7.03,0,z,0,-PI/2,floor,2,1.5)
    plane(7.3,5,-7.03,4.9,z,0,PI/2,stone,2,1.5)
    if(z!==0) plane(5,4.9,-10.65,2.45,z,PI/2,0,stone,1.7,1.56)
    plane(1.42,6.12,-7.08,.022,z,PI/2,-PI/2,runner,1,2)
    for(const side of [-1,1]) lantern(-7.35,2.31,z+side*1.91,19)
    arch(3.82,2.95,4.55,.11,null,PI/2,-8.6,z)
    if(z===0) {
      for(const side of [-1,1]) {
        const benchZ=z+side*1.75
        box(1.65,.10,.58,-7.7,1.03,benchZ,darkWood)
        for(const x of [-8.38,-7.02]) for(const dz of [-.22,.22]) {
          box(.10,1.,.10,x,.5,benchZ+dz,darkWood)
        }
        const bottles=['#44766c','#7b5c97','#996132']
        bottles.forEach((color,index)=>{
          const glass=new THREE.MeshStandardMaterial({color,metalness:.27,roughness:.23})
          const bottle=new THREE.CylinderGeometry(.069,.105,.24,12)
          bottle.translate(-8.19+index*.33,1.2,benchZ)
          batch(bottle,glass)
          const neck=new THREE.CylinderGeometry(.045,.045,.095,10)
          neck.translate(-8.19+index*.33,1.36,benchZ)
          batch(neck,glass)
        })
      }
      const art = new THREE.MeshBasicMaterial({color:'#1e1712'})
      const alcove=mesh(new THREE.PlaneGeometry(9.04,5.08),art)
      alcove.rotation.y=PI/2
      alcove.position.set(-10.65,2.45,z)
      loadArtwork('potions-classroom.jpg',texture=>{
        art.color.set('#ffffff')
        art.map=texture
        art.needsUpdate=true
      })
    } else {
      const roomSign=mesh(new THREE.PlaneGeometry(2.4,.47),
        new THREE.MeshBasicMaterial({map:signTexture(label)}))
      roomSign.rotation.y=PI/2
      roomSign.position.set(-10.60,2.60,z)
      box(.40,.31,2.18,-9.64,.15,z,ribs)
      box(.38,.14,1.73,-9.8,.34,z,sleeve)
    }
    const warm=new THREE.PointLight('#ffb666',29,12,1.6)
    warm.position.set(-5.2,3.41,z)
    scene.add(warm)
    return leaves
  })

  for(const [material,geometries] of staticGeometry) {
    // Box buffers are indexed; normalize the group before batching.
    const buffers=geometries.map(geometry=>geometry.index?geometry.toNonIndexed():geometry)
    mesh(mergeGeometries(buffers),material)
    new Set([...geometries,...buffers]).forEach(geometry=>geometry.dispose())
  }

  return {
    resize(width,height) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.45))
      renderer.setSize(width,height,false)
      camera.aspect=width/height
      camera.updateProjectionMatrix()
    },
    draw(t,selected,light,reduced,now) {
      const station=stations[selected]
      const approach=ease(t,.49,.66)
      const orient=ease(t,.628,.745)
      const enter=ease(t,.793,.977)
      const shift=ease(t,.676,.766)
      const movement=reduced?0:Math.sin(PI*approach)+Math.sin(PI*enter)+.5*Math.sin(PI*shift)
      const phase=(approach*(selected?10:5)+shift*2+enter*4)*PI*2
      const sway=Math.sin(phase)*movement
      const standoff = camera.aspect<.8?.18:.64
      camera.position.set(-standoff*shift-(6.71-standoff)*enter+.035*sway,
        1.72+.024*movement*Math.cos(phase*2),7.0+(station.z-7)*approach+.029*sway*orient)
      camera.rotation.set(-.032*(1-orient)+.15*orient*(1-enter)+.022*enter,PI/2*orient,.009*sway)
      ambient.intensity=light?2.07:1.58
      renderer.toneMappingExposure=light?1.32:1.15
      doors.forEach(([left,right],index)=>{
        const swing=index===selected?ease(t,.745,.82)*1.45:0
        left.rotation.y=swing
        right.rotation.y=-swing
      })
      lanterns.forEach(({light,flame,intensity},index)=>{
        const flicker=reduced?0:Math.sin(now*.008+index*10.2)*.12+Math.sin(now*.017+index)*.055
        light.intensity=intensity*(1+flicker)
        flame.scale.y=1.71+flicker*1.9
      })
      renderer.render(scene,camera)
    },
    dispose() {
      disposed=true
      const materials=new Set()
      scene.traverse(object=>{
        if (object.isMesh) {
          object.geometry.dispose()
          for(const material of [].concat(object.material)) materials.add(material)
        }
      })
      materials.forEach(material=>{ material.map?.dispose(); material.dispose() })
      addedTextures.forEach(texture=>texture.dispose())
      stoneMap.dispose()
      renderer.dispose()
    }
  }
}
