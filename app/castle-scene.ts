import * as THREE from 'three'
import { projectTaps } from './project-timeline'

const smooth = (start: number, end: number, value: number) =>
  THREE.MathUtils.smoothstep(value, start, end)

function stoneTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const context = canvas.getContext('2d')!
  const image = context.createImageData(512, 512)
  const cells = [8, 32, 128].map(size => ({
    size, values: Float32Array.from({length:size*size}, () => Math.random()),
    index: Int16Array.from({length:512},(_,coordinate)=>Math.floor(coordinate*size/512)),
    blend: Float32Array.from({length:512},(_,coordinate)=>{
      const cell=coordinate*size/512
      return smooth(0,1,cell-Math.floor(cell))
    }),
  }))
  const pixels=image.data
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const grain = Math.random()
      let value = 137 + 24 * grain - (grain < .023 ? 46 : 0)
      for(let level=0;level<cells.length;level++){
        const {size,values,index,blend}=cells[level]
        const i=index[x], next=(i+1)%size, j=index[y]
        const top=j*size, bottom=((j+1)%size)*size
        const tx=blend[x],ty=blend[y]
        const a=THREE.MathUtils.lerp(values[top+i],values[top+next],tx)
        const b=THREE.MathUtils.lerp(values[bottom+i],values[bottom+next],tx)
        value+=(THREE.MathUtils.lerp(a,b,ty)-.5)*(55-level*14)
      }
      const index = (y * 512 + x) * 4
      pixels[index]=pixels[index+1]=pixels[index+2]=value
      pixels[index+3]=255
    }
  }
  context.putImageData(image, 0, 0)
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.anisotropy = 4
  return texture
}

// Batch only static, opaque objects that already share geometry and material.
// Keep the groups spatially bounded so the renderer can cull them as before.
function batchStaticMeshes(root:THREE.Object3D,recursive=false) {
  root.updateWorldMatrix(true,true)
  const rootInverse=new THREE.Matrix4().copy(root.matrixWorld).invert()
  const transform=new THREE.Matrix4()
  const groups=new Map<string,THREE.Mesh[]>()
  const batches:THREE.InstancedMesh[]=[]
  function collect(object:THREE.Object3D) {
    if(!(object instanceof THREE.Mesh)||object instanceof THREE.InstancedMesh||!object.visible) return
    const material=object.material
    if(Array.isArray(material)||material.transparent||material.opacity!==1||object.renderOrder!==0) return
    transform.multiplyMatrices(rootInverse,object.matrixWorld)
    const x=transform.elements[12], z=transform.elements[14]
    const key=[object.geometry.id, material.id, object.castShadow, object.receiveShadow,
      Math.floor(x/9),Math.floor(z/9)].join('/')
    const members=groups.get(key)
    if(members) members.push(object)
    else groups.set(key,[object])
  }
  if(recursive) root.traverse(collect)
  else root.children.forEach(collect)
  for(const members of groups.values()){
    if(members.length<3) continue
    const shared=members[0]
    const batch=new THREE.InstancedMesh(shared.geometry,shared.material,members.length)
    batch.castShadow=shared.castShadow
    batch.receiveShadow=shared.receiveShadow
    for(let i=0;i<members.length;i++){
      const member=members[i]
      batch.setMatrixAt(i,transform.multiplyMatrices(rootInverse,member.matrixWorld))
      member.removeFromParent()
    }
    batch.computeBoundingSphere()
    root.add(batch)
    batches.push(batch)
  }
  return batches
}

const flameVertex = `
varying vec2 flameUv;
void main() {
  flameUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`

const flameFragment = `
varying vec2 flameUv;
uniform float time;
uniform float phase;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main() {
  float y=flameUv.y, t=time+phase;
  float drift=(noise(vec2(y*5.-t*7.,t*1.8))-.5)*.43*y;
  float x=abs(flameUv.x-.5-drift);
  float width=(.26+.07*sin(t*8.)) * pow(1.-y,.82);
  float heat=(1.-smoothstep(width*.22,width+.018,x))*smoothstep(0.,.14,y);
  heat*=(1.-smoothstep(.59,.98,y + (noise(vec2(x*16.,y*7.-t*5.))-.5)*.26));
  vec3 color=mix(vec3(1.,.12,.012),vec3(1.,.86,.43),smoothstep(.18,.91,heat));
  gl_FragColor=vec4(color, heat);
  #include <colorspace_fragment>
}`

export function createCastleScene(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:'high-performance'})
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.22
  const scene = new THREE.Scene()
  const sky = new THREE.Color()
  const fog = new THREE.FogExp2(0x192334, .012)
  scene.fog = fog
  const camera = new THREE.PerspectiveCamera(53, 1, .07, 150)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const texture = stoneTexture()
  const stone = new THREE.MeshStandardMaterial({
    color:0x9b8d7f, map:texture, bumpMap:texture, bumpScale:.068, roughness:.95,
  })
  const trim = stone.clone()
  trim.color.set(0xb5a998)
  const mortar = stone.clone()
  mortar.color.set(0x554f4d)
  const wood = new THREE.MeshStandardMaterial({color:0x54301e,map:texture,bumpMap:texture,bumpScale:.045,roughness:.82})
  const iron = new THREE.MeshStandardMaterial({color:0x322d28,metalness:.72,roughness:.44})
  const brass = new THREE.MeshStandardMaterial({color:0xa6783a,metalness:.75,roughness:.4})
  const earth = stone.clone()
  earth.color.set(0x45494a)
  const cube = new THREE.BoxGeometry()
  const materials = new Set<THREE.Material>([stone,trim,mortar,wood,iron,brass,earth])
  const geometries = new Set<THREE.BufferGeometry>([cube])
  const instanceBatches:THREE.InstancedMesh[]=[]

  function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, x=0, y=0, z=0, parent: THREE.Object3D=scene) {
    geometries.add(geometry)
    materials.add(material)
    const object = new THREE.Mesh(geometry,material)
    object.position.set(x,y,z)
    object.receiveShadow = !material.transparent
    parent.add(object)
    return object
  }
  function box(x: number,y: number,z: number,w: number,h: number,d: number,material: THREE.Material,parent: THREE.Object3D=scene) {
    const object = mesh(cube,material,x,y,z,parent)
    object.scale.set(w,h,d)
    return object
  }
  const skyMaterial = new THREE.ShaderMaterial({
    side:THREE.BackSide, depthWrite:false, fog:false,
    uniforms:{daylight:{value:0}},
    vertexShader:`
      varying vec3 skyRay;
      void main() {
        skyRay=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float daylight;
      varying vec3 skyRay;
      float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float noise(vec2 p) {
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main() {
        vec3 ray=normalize(skyRay);
        float height=smoothstep(-.11,.72,ray.y);
        vec3 night=mix(vec3(.032,.071,.128),vec3(.002,.008,.022),height);
        vec3 day=mix(vec3(.64,.69,.73),vec3(.16,.30,.48),height);
        vec2 p=ray.xz*4./(max(ray.y,0.)+.46);
        float cloud=noise(p)*.60+noise(p*2.2)*.27+noise(p*5.1)*.13;
        vec3 color=mix(night,day,daylight);
        color=mix(color,mix(vec3(.13,.17,.23),vec3(.75,.79,.83),daylight),
                  smoothstep(.45,.72,cloud)*smoothstep(-.04,.24,ray.y)*mix(.22,.58,daylight));
        vec2 starGrid=vec2(atan(ray.x,-ray.z),ray.y)*160.;
        float starSeed=hash(floor(starGrid));
        float star=(1.-smoothstep(.012,.095,length(fract(starGrid)-.5)))*smoothstep(.986,1.,starSeed);
        vec2 moon=vec2(atan(ray.x,-ray.z)-.49,ray.y-.34);
        float disk=1.-smoothstep(.018,.019,length(moon));
        float shade=1.-smoothstep(.017,.018,length(moon-vec2(-.007,.005)));
        float halo=exp(-length(moon)*62.)*.16;
        color+=(star*.55+vec3(1.,.64,.23)*(disk*(1.-shade)*1.2+halo))*(1.-daylight);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  })
  const skyDome=mesh(new THREE.SphereGeometry(125,24,16),skyMaterial)
  skyDome.renderOrder=-10
  const dummy = new THREE.Object3D()
  const stoneTint = new THREE.Color()
  type Block = [x: number,y: number,z: number,width: number,height: number,depth: number]
  const blocks: Block[] = []
  function masonry(x: number,z: number,width: number,height: number,depth: number,base=0) {
    box(x,base+height/2,z,width,height,depth-.08,mortar)
    const course = .50
    for (let row=0; row<Math.ceil(height/course); row++) {
      const h = Math.min(course,height-row*course)
      for (let left=-(row%2)*.52; left<width; left+=1.04) {
        const a=Math.max(0,left), b=Math.min(width,left+1.04)
        if (b-a<.04) continue
        blocks.push([x-width/2+(a+b)/2,base+row*course+h/2,z,b-a-.027,h-.026,depth+.05*Math.sin(row*11+left*19)])
      }
    }
  }

  // Bridge spans a ravine. The side walls have independent depth and coping.
  box(0,-.47,18,7,.9,40,mortar)
  for (let row=0;row<45;row++) {
    for (let col=0;col<6;col++) {
      const x=(col-2.5)*1.16
      blocks.push([x,-.085,.43+row*.85,1.134,.16,.827])
    }
  }
  const extrude = (shape: THREE.Shape, depth: number, bevelSize=.025) =>
    new THREE.ExtrudeGeometry(shape,{depth,bevelSize,bevelThickness:bevelSize,bevelSegments:1,steps:1,curveSegments:12})

  function lancet(width:number,height:number) {
    const shape=new THREE.Shape()
    const tip=height*.39, shoulder=height*.12
    shape.moveTo(-width/2,-height/2)
    shape.lineTo(-width/2,shoulder)
    shape.quadraticCurveTo(-width/2,tip,0,height/2)
    shape.quadraticCurveTo(width/2,tip,width/2,shoulder)
    shape.lineTo(width/2,-height/2)
    shape.closePath()
    return shape
  }
  const railing=new THREE.Shape()
  railing.moveTo(0,0);railing.lineTo(3.18,0);railing.lineTo(3.18,.98);railing.lineTo(0,.98);railing.closePath()
  for(let i=0;i<5;i++){
    const opening=lancet(.47,.72)
    const center=.32+i*.635
    const points=opening.getPoints(10)
    const hole=new THREE.Path(points.map(point=>new THREE.Vector2(point.x+center,point.y+.49)))
    hole.closePath()
    railing.holes.push(hole)
  }
  const arcade=extrude(railing,.38,.014)
  for(const side of [-1,1]){
    for(let i=0;i<12;i++){
      const z=i*3.18
      mesh(arcade,stone,side*3.33-.19,0,z+3.18).rotation.y=Math.PI/2
      box(side*3.33,1.02,z+1.59,.55,.14,3.19,trim)
      box(side*3.33,.54,z,.74,1.20,.70,stone)
      box(side*3.33,1.18,z,.85,.14,.83,trim)
    }
  }
  // The first shot is framed by the stone arch at the near end of the bridge.
  const entryArch=new THREE.Shape()
  entryArch.moveTo(-5.7,0);entryArch.lineTo(-4.03,0);entryArch.lineTo(-4.03,2.18)
  entryArch.bezierCurveTo(-4.03,4.99,-1.70,6.02,0,6.02)
  entryArch.bezierCurveTo(1.70,6.02,4.03,4.99,4.03,2.18)
  entryArch.lineTo(4.03,0);entryArch.lineTo(5.7,0);entryArch.lineTo(5.7,7.48);entryArch.lineTo(-5.7,7.48);entryArch.closePath()
  mesh(extrude(entryArch,.77,.042),stone,0,0,31.45)
  for(const side of [-1,1]){
    for(let row=0;row<5;row++)
      blocks.push([side*4.42,.23+row*.46,32.26,.75,.438,.16])
  }

  const glazing = new THREE.MeshStandardMaterial({
    color:0xa05218,emissive:0xff9d34,emissiveIntensity:1.65,roughness:.42,
  })
  const slate=stone.clone()
  slate.color.set(0x344352)
  slate.roughness=.76
  const tracery=stone.clone()
  tracery.color.set(0x826442)
  const windowCache=new Map<string,{frame:THREE.BufferGeometry,pane:THREE.BufferGeometry}>()

  function windowArch(x:number,y:number,z:number,width:number,height:number) {
    const key=width+':'+height
    let parts=windowCache.get(key)
    if(!parts){
      const outline=lancet(width+.17,height+.18)
      const pane=lancet(width,height)
      outline.holes.push(pane)
      parts={frame:extrude(outline,.17,.014),pane:new THREE.ShapeGeometry(pane,12)}
      windowCache.set(key,parts)
    }
    mesh(parts.frame,trim,x,y,z)
    mesh(parts.pane,glazing,x,y,z+.025)
    box(x,y-height*.08,z+.09,.044,height*.76,.055,tracery)
    if(width>.58) {
      box(x,y-height*.19,z+.087,width,.047,.068,tracery)
      box(x,y-height*.50,z+.10,width+.24,.085,.28,trim)
    }
  }

  function tower(x:number,z:number,radius:number,eaves:number,roofHeight:number,base=-2) {
    mesh(new THREE.CylinderGeometry(radius,radius*1.11,eaves-base,32),stone,x,(eaves+base)/2,z)
    for(let y=base+.40;y<eaves-.25;y+=.46){
      const courseRadius=THREE.MathUtils.lerp(radius*1.11,radius,(y-base)/(eaves-base))
      mesh(new THREE.CylinderGeometry(courseRadius+.007,courseRadius+.007,.024,32),mortar,x,y,z)
    }
    for(const y of [eaves-.25,eaves-1.42]){
      mesh(new THREE.CylinderGeometry(radius*1.08,radius*1.11,.17,32),trim,x,y,z)
    }
    for(let i=0;i<21;i++){
      const angle=i*Math.PI*2/21
      const corbel=box(x+Math.sin(angle)*radius,eaves-.49,z+Math.cos(angle)*radius,.19,.32,.27,trim)
      corbel.rotation.y=angle
    }
    mesh(new THREE.ConeGeometry(radius*1.16,roofHeight,14),slate,x,eaves+roofHeight/2,z).castShadow=true
    mesh(new THREE.ConeGeometry(.039,.52,8),brass,x,eaves+roofHeight+.20,z)
    windowArch(x,eaves-.95,z+radius*1.035,.24,.65)
    if(radius>1) windowArch(x,eaves-3.18,z+radius*1.068,.24,.77)
  }

  // The reference fort has a tall central spire, then two descending wings.
  // The central spire rests above the passage and leaves the entry aisle clear.
  tower(0,-5.3,1.96,10.27,4.28,6.1)
  for(const side of [-1,1]){
    masonry(side*3.45,-1.22,3.55,9.2,2.36)
    masonry(side*11.85,-3.24,13.92,7.48,3.55,-.80)
    const roofShape=new THREE.Shape()
    roofShape.moveTo(-1.92,0); roofShape.lineTo(0,1.74); roofShape.lineTo(1.92,0); roofShape.closePath()
    const roof=mesh(extrude(roofShape,14.12,.023),slate,side*11.85-7.06,6.65,-3.30)
    roof.rotation.y=Math.PI/2
    tower(side*5.25,-1.05,1.28,9.13,3.25)
    tower(side*9.18,-3.70,.57,8.48,1.17)
    tower(side*15.85,-3.43,.65,7.90,1.48)
    tower(side*18.80,-3.45,.78,6.74,1.59)
    tower(side*20.15,-4.68,.55,4.78,1.23)
    for(let i=0;i<7;i++){
      const bay=side*(6.93+i*1.66)
      windowArch(bay,4.78,-1.42,.71,1.85)
      windowArch(bay,1.66,-1.42,.51,1.08)
      windowArch(bay,6.83,-1.42,.24,.50)
      const pier=side*(7.76+i*1.66)
      box(pier,3.31,-1.38,.24,6.79,.48,stone)
      box(pier,3.18,-1.29,.39,.16,.64,trim)
      mesh(new THREE.ConeGeometry(.20,.63,4),trim,pier,6.93,-1.36).rotation.y=Math.PI/4
    }
    for(const y of [2.09,6.21]) windowArch(side*3.96,y,-.01,.59,1.40)
    box(side*3.03,4.29,.19,.39,8.58,.75,stone)
    mesh(new THREE.ConeGeometry(.32,1.02,4),slate,side*3.03,8.77,.19).rotation.y=Math.PI/4
    for(const y of [.24,3.74,7.49]) box(side*3.03,y,.21,.55,.20,.89,trim)
  }

  // The pointed opening is a cutout in the masonry, not a surface drawn on the wall.
  const half = 1.71, spring = 2.93, crownHeight = 5.04
  function archHeight(x: number) {
    return spring + (crownHeight-spring)*Math.sqrt(Math.max(0,1-Math.abs(x)/half))
  }
  const lintel = new THREE.Shape()
  lintel.moveTo(-3.05,5.98); lintel.lineTo(-3.05,spring)
  for(let i=0;i<=48;i++){
    const x=-half+2*half*i/48
    lintel.lineTo(x,archHeight(x))
  }
  lintel.lineTo(3.05,spring)
  lintel.lineTo(3.05,5.98)
  lintel.lineTo(0,8.50)
  lintel.closePath()
  mesh(extrude(lintel,1.77,.013),stone,0,0,-1.77)
  windowArch(0,5.86,.02,.66,1.55)
  for(const side of [-1,1]){
    windowArch(side*.71,5.67,.02,.49,1.32)
    windowArch(side*1.16,5.29,.02,.36,.86)
    const gableEdge=box(side*1.53,7.25,.14,4.03,.20,.42,trim)
    gableEdge.rotation.z=-side*.69
  }
  for(const width of [4.55,5.03,5.49]){
    const outline=new THREE.Shape()
    const radius=width*.5
    const peak=7.22+(width-4.55)*.45
    const point=(u:number,offset:number)=>new THREE.Vector2((radius+offset)*Math.cos(u),3.18+(peak-3.18+offset)*Math.pow(Math.sin(u),.78))
    outline.moveTo(radius,3.18)
    for(let i=1;i<=48;i++){const p=point(Math.PI*i/48,0);outline.lineTo(p.x,p.y)}
    for(let i=48;i>=0;i--){const p=point(Math.PI*i/48,.095);outline.lineTo(p.x,p.y)}
    outline.closePath()
    mesh(extrude(outline,.20,.012),trim,0,0,.05)
    for(const side of [-1,1])box(side*radius,1.59,.12,.105,3.18,.30,trim)
  }
  for (const side of [-1,1]) {
    for(let i=0;i<7;i++){
      box(side*(half+.13),.21+i*.42,.13,.25,.403,.42,trim)
    }
    for(let i=0;i<13;i++){
      const ring = new THREE.Shape()
      const point = (u:number, outer:boolean) => {
        const x = side*half*Math.cos(u*Math.PI*.5)
        return new THREE.Vector2(x+(outer?side*.24*Math.cos(u*Math.PI*.5):0),archHeight(x)+(outer?.28*Math.sin(u*Math.PI*.5):0))
      }
      const start=i/13+.004, end=(i+1)/13-.004
      ring.moveTo(point(start,false).x,point(start,false).y)
      for(const [from,to,outer] of [[start,end,false],[end,start,true]] as const){
        for(let j=0;j<=4;j++){
          const p=point(THREE.MathUtils.lerp(from,to,j/4),outer)
          ring.lineTo(p.x,p.y)
        }
      }
      ring.closePath()
      mesh(extrude(ring,.38,.024),trim,0,0,-.07)
    }
  }

  const hinges = [-1,1].map(side=>{
    const hinge=new THREE.Group()
    hinge.position.set(side*half,0,-.24)
    scene.add(hinge)
    const leaf=new THREE.Shape()
    leaf.moveTo(0,0); leaf.lineTo(-side*half,0)
    for(let i=0;i<=30;i++){
      const x=side*half*i/30
      leaf.lineTo(x-side*half,archHeight(x)-.055)
    }
    leaf.closePath()
    mesh(extrude(leaf,.12,.012),wood,0,0,0,hinge)
    for(let i=1;i<8;i++){
      const x=-side*half*i/8
      const y=archHeight(x+side*half)-.16
      box(x,y/2,.135,.015,y,.013,iron,hinge)
    }
    for(const panel of [.43,1.24]){
      const outer=lancet(.66,2.13)
      outer.holes.push(lancet(.58,2.03))
      mesh(extrude(outer,.028,.008),wood,-side*panel,1.48,.136,hinge)
      const upper=lancet(.55,1.04)
      upper.holes.push(lancet(.47,.94))
      mesh(extrude(upper,.029,.008),wood,-side*panel,3.39,.137,hinge)
    }
    for(const y of [.48,1.63,2.76]){
      box(-side*.80,y,.15,1.58,.14,.07,iron,hinge)
      for(let i=0;i<6;i++) mesh(new THREE.SphereGeometry(.041,8,6),brass,-side*(.12+i*.26),y,.20,hinge)
    }
    mesh(new THREE.TorusGeometry(.102,.023,7,18),brass,-side*(half-.22),1.43,.22,hinge)
    return { hinge,side }
  })

  const hallDepth = -23
  const carpetForSteps=new THREE.MeshStandardMaterial({color:0x741f24,roughness:1,map:texture})
  box(0,-.17,-11.6,15,.32,23.8,mortar)
  for(let row=0;row<27;row++){
    for(let col=0;col<12;col++){
      blocks.push([(col-5.5)*1.22,-.085,-.35-row*.85,1.198,.16,.826])
    }
  }
  const landingHeight=2.24
  const stairStart=-15.65
  const stairEnd=-23.21
  const stepDepth=.54
  const stepRise=.16
  box(0,10.0,-11.3,15.6,.65,23,stone)
  const carpet=carpetForSteps
  const darkGold = new THREE.MeshStandardMaterial({color:0xa87534,metalness:.48,roughness:.45})
  box(0,.007,stairStart/2,3.28,.024,-stairStart,carpet)
  for(let step=0;step<14;step++){
    const height=(step+1)*stepRise
    const z=stairStart-(step+.5)*stepDepth
    box(0,height/2,z,9.72,height,stepDepth+.014,stone)
    box(0,height+.014,z,3.28,.026,stepDepth+.014,carpet)
    box(0,height-stepRise/2,z+stepDepth/2,3.28,stepRise,.023,carpet)
    for(const side of [-1,1]) box(side*1.58,height+.03,z,.035,.017,stepDepth+.01,darkGold)
  }
  const textures:THREE.Texture[]=[]
  const velvet=new THREE.MeshStandardMaterial({color:0x621c22,bumpMap:texture,bumpScale:.024,roughness:.94})
  const portraitMap=new THREE.TextureLoader().load('/images/wall-portrait.png')
  textures.push(portraitMap)
  portraitMap.colorSpace=THREE.SRGBColorSpace
  const painting=new THREE.MeshStandardMaterial({map:portraitMap,roughness:.9})
  const paintedPanel=new THREE.PlaneGeometry(.63,.98)
  const shield=new THREE.Shape()
  shield.moveTo(-.17,.21);shield.lineTo(.17,.21);shield.lineTo(.14,-.09)
  shield.quadraticCurveTo(.08,-.17,0,-.23);shield.quadraticCurveTo(-.08,-.17,-.14,-.09);shield.closePath()
  const shieldGeometry=extrude(shield,.015,.008)
  function wallDecor(x:number,y:number,z:number,rotation:number,flag:boolean){
    const decor=new THREE.Group()
    decor.position.set(x,y,z)
    decor.rotation.y=rotation
    scene.add(decor)
    if(flag){
      box(0,0,0,.86,1.47,.047,velvet,decor)
      box(0,.75,.05,1.13,.061,.069,brass,decor)
      box(0,-.72,.046,.86,.041,.045,darkGold,decor)
      mesh(shieldGeometry,brass,0,0,.043,decor)
    }else{
      box(0,0,0,.79,1.15,.09,darkGold,decor)
      mesh(paintedPanel,painting,0,0,.055,decor)
    }
  }
  function ribAcross(side:number,span:number,base:number,spring:number,crown:number,z:number){
    const rib=new THREE.Shape()
    rib.moveTo(0,base+crown)
    rib.quadraticCurveTo(side*span*.88,base+crown*.83,side*span,base+spring)
    rib.lineTo(side*(span+.16),base+spring)
    rib.quadraticCurveTo(side*span*.94,base+crown*.86,0,base+crown+.23)
    rib.closePath()
    mesh(extrude(rib,.28,.022),trim,0,0,z)
  }
  for(const side of [-1,1]){
    box(side*1.58,.023,stairStart/2,.035,.017,-stairStart,darkGold)
    box(side*7.55,5.0,-11.65,.62,10,23.5,stone)
    for(const z of [-2.6,-7.2,-12,-16.8,-21.6]){
      mesh(new THREE.CylinderGeometry(.32,.39,6.13,18),stone,side*6.25,3.36,z)
      box(side*6.25,.37,z,.91,.72,.91,trim)
      box(side*6.25,6.41,z,.88,.32,.88,trim)
      ribAcross(side,6.25,0,6.42,9.83,z)
    }
    const posts=Array.from({length:14},(_,step)=>{
      const z=stairStart-(step+.5)*stepDepth
      const x=side*(4.71-.19*Math.sin(Math.PI*step/26))
      return new THREE.Vector3(x,(step+1)*stepRise+.87,z)
    })
    const rail=new THREE.CatmullRomCurve3(posts)
    mesh(new THREE.TubeGeometry(rail,32,.073,8,false),brass)
    for(const post of posts){
      mesh(new THREE.CylinderGeometry(.037,.054,.87,8),darkGold,post.x,post.y-.435,post.z)
      box(post.x,post.y-.85,post.z,.17,.052,.17,brass)
    }
    wallDecor(side*7.13,3.30,-10.0,-side*Math.PI/2,false)
    wallDecor(side*7.13,4.15,-16.9,-side*Math.PI/2,true)
    wallDecor(side*7.13,4.65,-20.1,-side*Math.PI/2,false)
  }

  // The stair landing shares the same scene and world coordinates as the hall.
  box(0,landingHeight-.25,-29.67,15.2,.49,12.92,stone)
  box(0,landingHeight-.25,-42.1,6.25,.49,12.1,stone)
  for(let row=0;row<25;row++){
    const z=stairEnd-.47-row*.98
    const columns=row<13?14:6
    for(let col=0;col<columns;col++){
      blocks.push([(col-(columns-1)/2)*1.07,landingHeight-.074,z,1.048,.142,.957])
    }
  }
  box(0,landingHeight+.009,-35.5,3.28,.025,24.59,carpet)
  box(0,landingHeight+8.15,-29.7,15.7,.4,13.2,stone)
  box(0,landingHeight+7.46,-42.1,6.6,.5,12.1,stone)
  const contactDoorZ=-47.98
  for(const side of [-1,1]) masonry(side*2.13,-48.42,2.16,7.6,.73,landingHeight)
  const skillsDoorZ=-27.50
  const projectsDoorX=-4.95
  const projectsDoorZ=-35.64
  const experienceDoorZ=-28.90
  for(const side of [-1,1]){
    box(side*1.58,landingHeight+.026,-35.5,.035,.017,24.59,darkGold)
    const sideDoorZ=side<0?skillsDoorZ:experienceDoorZ
    for(const [near,far] of [[-23.04,sideDoorZ+1.05],[sideDoorZ-1.05,-36.16]]){
      box(side*7.63,landingHeight+3.9,(near+far)/2,.61,7.8,near-far,stone)
    }
    if(side<0){
      for(const [left,right] of [[-7.61,projectsDoorX-1.05],[projectsDoorX+1.05,-2.99]]){
        masonry((left+right)/2,-36.03,right-left,7.66,.63,landingHeight)
      }
    }else{
      for(const [left,right] of [[2.99,3.90],[6.0,7.61]]){
        masonry((left+right)/2,-36.03,right-left,7.66,.63,landingHeight)
      }
    }
    box(side*3.13,landingHeight+3.72,-42.04,.47,7.44,12.19,stone)
    for(const z of [-24.4,-30.75,-33.5]){
      mesh(new THREE.CylinderGeometry(.33,.40,4.78,16),stone,side*7.07,landingHeight+2.4,z)
      ribAcross(side,7.07,landingHeight,4.79,7.91,z)
    }
    for(const z of [-36.42,-39.7,-43,-46.2]){
      mesh(new THREE.CylinderGeometry(.24,.30,4.75,16),stone,side*2.81,landingHeight+2.38,z)
      box(side*2.81,landingHeight+.20,z,.67,.41,.67,trim)
      box(side*2.81,landingHeight+4.72,z,.65,.32,.65,trim)
      ribAcross(side,2.81,landingHeight,4.75,7.16,z)
    }
    wallDecor(side*2.40,landingHeight+4.0,-37.0,0,true)
    wallDecor(side*2.40,landingHeight+4.0,-42.7,0,true)
    wallDecor(side*2.87,landingHeight+2.60,-39.15,-side*Math.PI/2,false)
  }
  function corridorDoor(label:string,x:number,z:number,angle=0,swing=false){
    const surround=new THREE.Group()
    surround.position.set(x,landingHeight,z)
    surround.rotation.y=angle
    scene.add(surround)
    const arch=lancet(2.53,4.47)
    arch.holes.push(lancet(2.11,4.10))
    mesh(extrude(arch,.20,.031),trim,0,2.05,.035,surround)
    if(swing){
      const upperWall=new THREE.Shape()
      upperWall.moveTo(-1.07,7.8);upperWall.lineTo(-1.07,2.542)
      upperWall.quadraticCurveTo(-1.055,3.649,0,4.10)
      upperWall.quadraticCurveTo(1.055,3.649,1.07,2.542)
      upperWall.lineTo(1.07,7.8);upperWall.closePath()
      const frontMasonry=angle===0
      mesh(extrude(upperWall,.63,.018),frontMasonry?mortar:stone,
        0,0,frontMasonry?-.78:-.67,surround)
      if(frontMasonry){
        // Continue the surrounding half-meter stone courses across the lintel.
        // Clip each block at the same pointed profile as the doorway.
        const archTop=(x:number)=>{
          const t=Math.sqrt(THREE.MathUtils.clamp(1-Math.abs(x)/1.055,0,1))
          return 2.542+2*t*(1-t)*1.107+t*t*1.558
        }
        for(let row=5;row<16;row++){
          const low=row*.5+.013, high=Math.min(7.77,(row+1)*.5-.013)
          for(let left=-1.05-(row%2)*.52;left<1.05;left+=1.04){
            const x0=Math.max(-1.065,left)+.012
            const x1=Math.min(1.065,left+1.04)-.012
            if(x1<=x0) continue
            if(low>=4.12){
              box((x0+x1)/2,(low+high)/2,-.138,x1-x0,high-low,.124,stone,surround)
              continue
            }
            if(high<=low) continue
            for(const [start,end] of [[x0,Math.min(x1,0)],[Math.max(x0,0),x1]]){
              if(end<=start) continue
              const boundary=(v:number)=>Math.max(low,archTop(v)+.012)
              const a=boundary(start), b=boundary(end)
              if(Math.min(a,b)>=high) continue
              let lo=start, hi=end
              if(Math.max(a,b)>high){
                for(let i=0;i<16;i++){
                  const mid=(lo+hi)/2
                  if((boundary(mid)<=high)===(a<=high)) lo=mid
                  else hi=mid
                }
              }
              const from=a>high?(lo+hi)/2:start
              const to=b>high?(lo+hi)/2:end
              const brick=new THREE.Shape()
              brick.moveTo(from,high);brick.lineTo(to,high)
              for(let i=0;i<=8;i++){
                const px=THREE.MathUtils.lerp(to,from,i/8)
                brick.lineTo(px,Math.min(high,boundary(px)))
              }
              brick.closePath()
              mesh(extrude(brick,.115,.006),stone,0,0,-.192,surround)
            }
          }
        }
      }
    }else{
      mesh(extrude(lancet(2.11,4.10),.14,.015),wood,0,2.05,0,surround)
    }
    const leaves:{hinge:THREE.Group,side:number}[]=[]
    for(const side of [-1,1]){
      const hinge=new THREE.Group()
      const pivot=swing?side*1.057:0
      hinge.position.set(pivot,0,swing?-.18:0)
      surround.add(hinge)
      if(swing){
        const leaf=new THREE.Shape()
        leaf.moveTo(0,0);leaf.lineTo(-pivot,0);leaf.lineTo(-pivot,4.095)
        leaf.quadraticCurveTo(0,3.649,0,2.542);leaf.closePath()
        mesh(extrude(leaf,.14,.012),wood,0,0,0,hinge)
        box(-side*.50,.62,.165,.97,.10,.06,iron,hinge)
        leaves.push({hinge,side})
      }
      const moulding=lancet(.71,2.32)
      moulding.holes.push(lancet(.60,2.22))
      mesh(extrude(moulding,.037,.012),wood,side*.49-pivot,1.73,.16,hinge)
      mesh(new THREE.TorusGeometry(.085,.018,8,17),brass,side*.15-pivot,1.43,.21,hinge)
    }
    if(!swing) box(0,1.74,.155,.026,3.50,.03,iron,surround)
    const canvas=document.createElement('canvas')
    canvas.width=512;canvas.height=88
    const context=canvas.getContext('2d')!
    context.fillStyle='#27190e';context.fillRect(0,0,512,88)
    context.strokeStyle='#a97b45';context.lineWidth=5;context.strokeRect(6,6,500,76)
    context.fillStyle='#ffe1a4';context.font='bold 40px Georgia'
    context.textAlign='center';context.textBaseline='middle'
    context.fillText(label,256,46,475)
    const plaque=new THREE.CanvasTexture(canvas)
    plaque.colorSpace=THREE.SRGBColorSpace
    textures.push(plaque)
    mesh(new THREE.PlaneGeometry(2.05,.35),new THREE.MeshBasicMaterial({map:plaque}),0,4.67,.29,surround)
    return leaves
  }
  const skillsLeaves=corridorDoor('I - SKILLS',-7.25,skillsDoorZ,Math.PI/2,true)
  const projectLeaves=corridorDoor('II - PROJECTS',projectsDoorX,projectsDoorZ,0,true)
  const experienceLeaves=corridorDoor('III - EXPERIENCE',7.25,experienceDoorZ,-Math.PI/2,true)
  const certLeaves=corridorDoor('IV - CERTIFICATIONS',4.95,-35.64,0,true)
  const contactLeaves=corridorDoor('V - CONTACT',0,contactDoorZ,0,true)

  const galleryX=-8.10
  const galleryBack=-51.7
  const gallery=new THREE.Group()
  gallery.position.set(galleryX,landingHeight,projectsDoorZ)
  scene.add(gallery)
  const galleryDepth=projectsDoorZ-galleryBack
  const galleryWidth=9.16
  const gallerySide=galleryWidth/2
  const darkBacking=new THREE.MeshBasicMaterial({color:0x101b2b})
  const moonGlass=new THREE.MeshStandardMaterial({
    color:0x214b79,emissive:0x1b5293,emissiveIntensity:.66,roughness:.32,
  })
  box(0,-.15,-galleryDepth/2,galleryWidth,.30,galleryDepth+.16,mortar,gallery)
  box(0,7.25,-galleryDepth/2,galleryWidth,.47,galleryDepth,stone,gallery)
  box(0,3.55,-galleryDepth,galleryWidth,7.12,.30,stone,gallery)
  const galleryTiles=new THREE.InstancedMesh(cube,stone,160)
  instanceBatches.push(galleryTiles)
  for(let i=0;i<160;i++){
    dummy.position.set((i%10-4.5)*.91,-.073,-.51-Math.floor(i/10))
    dummy.scale.set(.88,.14,.97);dummy.updateMatrix()
    galleryTiles.setMatrixAt(i,dummy.matrix)
  }
  gallery.add(galleryTiles)
  for(const side of [-1,1]){
    box(side*gallerySide,3.5,-galleryDepth/2,.36,7.0,galleryDepth,stone,gallery)
    for(const z of [-4,-8.4,-12.75,-15.44]){
      mesh(new THREE.CylinderGeometry(.27,.34,4.80,16),stone,side*4.19,2.4,z,gallery)
      box(side*4.19,4.83,z,.62,.28,.61,trim,gallery)
      const rib=new THREE.Shape()
      rib.moveTo(0,6.91)
      rib.quadraticCurveTo(side*3.78,6.38,side*4.19,4.91)
      rib.lineTo(side*4.37,4.91)
      rib.quadraticCurveTo(side*3.94,6.61,0,7.12)
      rib.closePath()
      mesh(extrude(rib,.25,.016),trim,0,0,z,gallery)
    }
    for(const z of [-9.8,-13.68]){
      const window=new THREE.Group()
      window.position.set(side*4.38,3.79,z)
      window.rotation.y=-side*Math.PI/2
      gallery.add(window)
      const surround=lancet(1.43,3.79)
      surround.holes.push(lancet(1.14,3.53))
      mesh(extrude(surround,.15,.019),trim,0,0,0,window)
      mesh(new THREE.ShapeGeometry(lancet(1.14,3.53)),moonGlass,0,0,.07,window)
      box(0,-.23,.085,.055,3.04,.037,iron,window)
      for(let k=0;k<6;k++){
        box(0,-1.50+k*.42,.09,1.12,.031,.037,iron,window)
      }
      for(const direction of [-1,1]){
        for(let k=0;k<4;k++){
          const lattice=box(0,-1.29+k*.53,.097,1.22,.015,.03,iron,window)
          lattice.rotation.z=.46*direction
        }
      }
      box(side*3.97,.62,z,.71,1.25,1.65,wood,gallery)
      box(side*3.94,1.25,z,.83,.13,1.77,wood,gallery)
      for(let k=0;k<4;k++) box(side*3.94,1.40+k*.084,z+.30,.45,.081,.5,wood,gallery)
    }
    const warm=new THREE.PointLight(0xffa455,47,9.3,2)
    warm.position.set(side*3.42,3.82,-12.75);gallery.add(warm)
    const blue=new THREE.PointLight(0x5c9dd4,45,8,2)
    blue.position.set(side*3.94,3.35,-10.1);gallery.add(blue)
  }
  const displayFrame=new THREE.Group()
  displayFrame.position.set(0,2.77,-galleryDepth+.32)
  gallery.add(displayFrame)
  box(0,0,0,7.36,3.25,.11,darkBacking,displayFrame)
  for(const side of [-1,1]){
    for(const [offset,size] of [[.04,.21],[.19,.069],[-.12,.047]]){
      box(side*(3.69+offset),0,.14,size,3.45,.16,darkGold,displayFrame)
      box(0,side*(1.65+offset),.14,7.62,size,.16,brass,displayFrame)
    }
    for(const y of [-1.68,1.68]){
      const rosette=mesh(new THREE.TorusKnotGeometry(.13,.036,30,6),brass,side*3.72,y,.30,displayFrame)
      rosette.rotation.z=side*.52
    }
  }
  const wand=new THREE.Group()
  gallery.add(wand)
  const wandWood=new THREE.MeshStandardMaterial({color:0x694028,metalness:.17,roughness:.54,bumpMap:texture,bumpScale:.02})
  const wandLength=.92
  mesh(new THREE.CylinderGeometry(.012,.049,wandLength,12),wandWood,0,wandLength/2,0,wand)
  for(let i=0;i<4;i++) mesh(new THREE.TorusGeometry(.045-i*.003,.007,7,12),brass,0,.14+i*.064,0,wand).rotation.x=Math.PI/2
  const wandTip=mesh(new THREE.SphereGeometry(.037,9,8),new THREE.MeshBasicMaterial({color:0xffdd8b}),0,wandLength,0,wand)
  const boltGeometry=new THREE.BufferGeometry()
  const boltPoints=new Float32Array(3*2*29)
  boltGeometry.setAttribute('position',new THREE.BufferAttribute(boltPoints,3))
  geometries.add(boltGeometry)
  const boltMaterial=new THREE.LineBasicMaterial({color:0xffde88,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})
  materials.add(boltMaterial)
  const bolt=new THREE.LineSegments(boltGeometry,boltMaterial)
  bolt.frustumCulled=false
  gallery.add(bolt)
  const castLight=new THREE.PointLight(0xffae33,0,13,2)
  castLight.position.set(0,2.7,-galleryDepth+1.1)
  gallery.add(castLight)
  const wandDirection=new THREE.Vector3()
  const strikeStart=new THREE.Vector3()
  const strikeEnd=new THREE.Vector3(0,2.84,-galleryDepth+.57)
  const vertical=new THREE.Vector3(0,1,0)
  const arcPath=Array.from({length:14},()=>new THREE.Vector3())

  const certX=7.73
  const experienceRoom=new THREE.Group()
  experienceRoom.position.set(7.25,landingHeight,experienceDoorZ)
  experienceRoom.rotation.y=-Math.PI/2
  scene.add(experienceRoom)
  const certRoom=new THREE.Group()
  certRoom.position.set(certX,landingHeight,-35.64)
  scene.add(certRoom)

  function vaultedChamber(room:THREE.Group,width:number,depth:number,entryX:number){
    const half=width/2
    box(0,-.14,-depth/2,width,.27,depth+.22,mortar,room)
    box(0,7.10,-depth/2,width+.35,.48,depth+.35,stone,room)
    box(0,3.5,-depth,width,7,.37,mortar,room)
    const left=entryX-1.07, right=entryX+1.07
    // Keep the chamber's entrance wall behind the shared corridor facade.
    box((-half+left)/2,3.50,-.70,left+half,7,.49,stone,room)
    box((half+right)/2,3.50,-.70,half-right,7,.49,stone,room)
    const rows=15, backColumns=Math.ceil(width), sideColumns=Math.ceil(depth)
    const tiles=new THREE.InstancedMesh(cube,stone,rows*(backColumns+2*sideColumns))
    instanceBatches.push(tiles)
    let tile=0
    for(let row=0;row<rows;row++){
      const y=.23+row*.46
      for(let col=0;col<backColumns;col++){
        dummy.position.set((col+.5)*width/backColumns-half,y,-depth+.23)
        dummy.scale.set(width/backColumns-.026,.438,.15);dummy.updateMatrix()
        tiles.setMatrixAt(tile++,dummy.matrix)
      }
      for(const side of [-1,1]){
        for(let col=0;col<sideColumns;col++){
          dummy.position.set(side*(half-.095),y,-(col+.5)*depth/sideColumns)
          dummy.scale.set(.21,.438,depth/sideColumns-.025);dummy.updateMatrix()
          tiles.setMatrixAt(tile++,dummy.matrix)
        }
      }
    }
    room.add(tiles)
    for(const z of [-3.5,-7.7,-depth+.67]){
      for(const side of [-1,1]){
        const x=side*(half-.40)
        mesh(new THREE.CylinderGeometry(.25,.31,4.66,16),stone,x,2.41,z,room)
        box(x,.22,z,.72,.44,.70,trim,room)
        box(x,4.75,z,.68,.27,.61,trim,room)
        const rib=new THREE.Shape()
        rib.moveTo(0,6.94);rib.quadraticCurveTo(side*half*.78,6.48,x,4.85)
        rib.lineTo(x+side*.17,4.85);rib.quadraticCurveTo(side*half*.84,6.70,0,7.15)
        rib.closePath()
        mesh(extrude(rib,.25,.023),trim,0,0,z,room)
      }
    }
    const floor=new THREE.InstancedMesh(cube,trim,Math.ceil(width)*Math.ceil(depth))
    instanceBatches.push(floor)
    for(let row=0;row<Math.ceil(depth);row++){
      for(let col=0;col<Math.ceil(width);col++){
        dummy.position.set((col+.5)*width/Math.ceil(width)-half,-.079,-(row+.5)*depth/Math.ceil(depth))
        dummy.scale.set(width/Math.ceil(width)-.023,.15,depth/Math.ceil(depth)-.022);dummy.updateMatrix()
        floor.setMatrixAt(row*Math.ceil(width)+col,dummy.matrix)
      }
    }
    room.add(floor)
  }

  function tallWindow(room:THREE.Group,x:number,z:number,width:number,height:number){
    const inset=lancet(width+.24,height+.28)
    inset.holes.push(lancet(width,height))
    mesh(extrude(inset,.18,.021),trim,x,3.68,z,room)
    mesh(new THREE.ShapeGeometry(lancet(width,height)),moonGlass,x,3.68,z+.074,room)
    box(x,3.45,z+.10,.055,height*.82,.05,iron,room)
    box(x,3.65-height/2,z+.16,width+.30,.12,.33,trim,room)
    for(let row=0;row<6;row++){
      for(const side of [-1,1]){
        const lead=box(x,3.68-height*.40+row*height*.12,z+.118,width*1.03,.018,.03,iron,room)
        lead.rotation.z=side*.52
      }
    }
    mesh(new THREE.TorusGeometry(width*.18,.031,7,22),iron,x,3.68+height*.28,z+.12,room)
  }

  function hangingLantern(room:THREE.Group,x:number,y:number,z:number){
    const amber=new THREE.MeshStandardMaterial({color:0xb96818,emissive:0xf3a23c,emissiveIntensity:1.3})
    box(x,y+.91,z,.041,1.80,.041,iron,room)
    mesh(new THREE.CylinderGeometry(.17,.22,.42,6),amber,x,y,z,room)
    mesh(new THREE.ConeGeometry(.24,.25,6),brass,x,y+.31,z,room)
    mesh(new THREE.ConeGeometry(.23,.22,6),brass,x,y-.32,z,room).rotation.z=Math.PI
    for(let i=0;i<6;i++){
      const angle=i*Math.PI/3
      box(x+Math.sin(angle)*.19,y,z+Math.cos(angle)*.19,.024,.47,.024,iron,room)
    }
    const lamp=new THREE.PointLight(0xffad5a,47,10,2)
    lamp.position.set(x,y-.04,z+.14)
    room.add(lamp)
    return lamp
  }
  vaultedChamber(experienceRoom,8.80,12.7,0)
  vaultedChamber(certRoom,8.67,16.6,4.95-certX)
  const roomLanterns=[
    hangingLantern(experienceRoom,-3.24,4.12,-10.60),
    hangingLantern(experienceRoom,3.24,4.12,-10.60),
    hangingLantern(certRoom,-3.45,4.76,-12.85),
    hangingLantern(certRoom,3.45,4.76,-12.85),
  ]
  for(const side of [-1,1]){
    tallWindow(experienceRoom,side*2.88,-12.40,1.18,4.60)
    tallWindow(certRoom,side*2.46,-16.28,1.42,4.82)
    box(side*3.87,.62,-12.2,.91,1.26,3.42,trim,certRoom)
    for(let i=0;i<5;i++){
      const z=-13.48+i*.62
      mesh(new THREE.CylinderGeometry(.052,.064,.28,9),trim,side*3.87,1.41,z,certRoom)
      mesh(new THREE.SphereGeometry(.045,8,7),glazing,side*3.87,1.60,z,certRoom).scale.y=1.46
    }
  }
  tallWindow(certRoom,0,-16.28,1.66,5.24)
  box(0,.86,-8.75,5.4,.18,1.75,wood,experienceRoom)
  for(const side of [-1,1]){
    for(const z of [-8.04,-9.45]) box(side*2.52,.42,z,.18,.84,.18,wood,experienceRoom)
    for(let i=0;i<4;i++) box(side*2.1,1.02+i*.11,-9.17,.63-i*.035,.10,.49,wood,experienceRoom)
    box(side*4.26,1.65,-11.55,.14,3.3,1.27,wood,experienceRoom)
    for(const edge of [-1,1]) box(side*3.9,1.65,-11.55+edge*.62,.77,3.30,.12,wood,experienceRoom)
    for(let row=0;row<4;row++){
      box(side*3.91,.41+row*.69,-11.55,.84,.10,1.25,wood,experienceRoom)
      for(let col=0;col<6;col++){
        box(side*3.91,.63+row*.69,-11.44+col*.085,.47,.32+(col%3)*.058,.074,
          col%3===0?velvet:wood,experienceRoom)
      }
    }
  }
  const paperMaterial=new THREE.MeshStandardMaterial({color:0xf1d197,roughness:.81,map:texture})
  for(const side of [-1,1]){
    const page=box(side*.49,1.004,-8.56,.97,.082,.77,paperMaterial,experienceRoom)
    page.rotation.z=-side*.047
  }
  const inkGlass=new THREE.MeshPhysicalMaterial({color:0x284653,metalness:.24,roughness:.19,clearcoat:.85})
  const nibGlow=new THREE.MeshBasicMaterial({color:0xffca72})
  const inkwell=new THREE.Group()
  inkwell.position.set(1.70,2.91,-9.44)
  experienceRoom.add(inkwell)
  mesh(new THREE.SphereGeometry(.18,16,12),inkGlass,0,.09,0,inkwell).scale.y=.74
  mesh(new THREE.CylinderGeometry(.073,.088,.13,12),brass,0,.24,0,inkwell)
  const quill=new THREE.Group()
  quill.position.set(1.36,2.91,-9.44)
  quill.scale.setScalar(.68)
  experienceRoom.add(quill)
  const plume=new THREE.Shape()
  plume.moveTo(0,.25);plume.bezierCurveTo(-.30,.71,-.21,1.06,.19,1.42)
  plume.bezierCurveTo(.23,1.06,.22,.62,0,.25)
  mesh(extrude(plume,.017,.011),paperMaterial,0,0,0,quill)
  const spine=box(.063,.71,.038,.025,1.34,.024,brass,quill)
  spine.rotation.z=-.12
  mesh(new THREE.ConeGeometry(.032,.15,8),nibGlow,0,.063,.003,quill).rotation.z=Math.PI
  const inkDust=Array.from({length:11},(_,i)=>mesh(new THREE.SphereGeometry(.021+(i%3)*.006,7,6),
    nibGlow,0,0,0,experienceRoom))

  const owlBody=new THREE.SphereGeometry(1,16,12)
  const owlFeather=new THREE.SphereGeometry(1,9,7)
  const owlEye=new THREE.MeshStandardMaterial({color:0x3c200b,roughness:.21})
  const owlIris=new THREE.MeshStandardMaterial({color:0xe6a938,roughness:.24})
  const owlTones=[[0xd8c9ab,0xf6ead3],[0xa6875b,0xead9b8],[0x644936,0xc5a179]].map(([body,face])=>[
    new THREE.MeshStandardMaterial({color:body,roughness:.90}),
    new THREE.MeshStandardMaterial({color:face,roughness:.85}),
  ])
  function buildOwl(parent:THREE.Object3D,[body,face]:THREE.MeshStandardMaterial[]){
    const bird=new THREE.Group()
    parent.add(bird)
    mesh(owlBody,body,0,-.07,0,bird).scale.set(.33,.48,.29)
    mesh(owlBody,body,0,.37,.032,bird).scale.set(.31,.28,.26)
    mesh(owlBody,face,0,-.06,.18,bird).scale.set(.23,.34,.15)
    const wings=[-1,1].map(side=>{
      mesh(owlBody,face,side*.126,.40,.239,bird).scale.set(.144,.156,.052)
      mesh(owlBody,owlIris,side*.121,.411,.284,bird).scale.set(.067,.068,.023)
      mesh(owlBody,owlEye,side*.121,.412,.302,bird).scale.set(.033,.034,.016)
      const wing=new THREE.Group()
      wing.position.set(side*.25,.15,0)
      bird.add(wing)
      mesh(owlBody,body,side*.41,.055,-.045,wing).scale.set(.47,.16,.22)
      for(let i=0;i<8;i++){
        const feather=mesh(owlFeather,i%3===0?face:body,
          side*(.23+i*.107),-.040+i*.013,-.20-i*.011,wing)
        feather.scale.set(.09,.055,.26-i*.009)
        feather.rotation.y=side*(.26+i*.087)
      }
      for(let talon=0;talon<3;talon++){
        const claw=mesh(owlFeather,brass,side*.15+(talon-1)*.047,-.53,.12,bird)
        claw.scale.set(.024,.034,.097)
      }
      return {wing,side}
    })
    mesh(new THREE.ConeGeometry(.063,.144,8),brass,0,.30,.315,bird).rotation.z=Math.PI
    return {bird,wings}
  }
  const certificateMaterials:THREE.MeshBasicMaterial[]=[]
  const owls=owlTones.map((colors,index)=>{
    const {bird,wings}=buildOwl(certRoom,colors)
    const credential=new THREE.Group()
    bird.add(credential)
    credential.position.set(0,-1.12,.21)
    const artwork=new THREE.MeshBasicMaterial({color:0xfff3da})
    certificateMaterials.push(artwork)
    box(0,0,0,1.96,1.10,.055,paperMaterial,credential)
    mesh(new THREE.PlaneGeometry(1.78,.95),artwork,0,0,.031,credential)
    for(const side of [-1,1]){
      box(side*.133,.59,-.018,.022,.21,.02,brass,credential)
      box(side*.972,0,.032,.029,1.10,.021,darkGold,credential)
      box(0,side*.537,.032,1.96,.025,.021,darkGold,credential)
    }
    return {bird,wings,index,credential}
  })

  const postRoom=new THREE.Group()
  postRoom.position.set(0,landingHeight,contactDoorZ)
  scene.add(postRoom)
  vaultedChamber(postRoom,9.04,13.7,0)
  tallWindow(postRoom,-2.91,-13.4,1.18,4.73)
  tallWindow(postRoom,2.91,-13.4,1.18,4.73)
  roomLanterns.push(hangingLantern(postRoom,-3.00,4.30,-10.8),hangingLantern(postRoom,3.00,4.30,-10.8))
  box(0,3.16,-13.45,4.41,5.19,.078,darkBacking,postRoom)
  box(0,1.03,-9.25,6.85,.19,1.94,wood,postRoom)
  for(const x of [-3.05,3.05]){
    for(const z of [-8.48,-10.02]) box(x,.49,z,.23,.98,.24,wood,postRoom)
  }
  box(0,.77,-8.33,6.65,.39,.17,wood,postRoom)
  const sealWax=new THREE.MeshStandardMaterial({color:0x991a18,roughness:.31})
  const flapShape=new THREE.Shape()
  flapShape.moveTo(-.39,.215);flapShape.lineTo(.39,.215);flapShape.lineTo(0,-.046);flapShape.closePath()
  const mailFlap=extrude(flapShape,.011,.006)
  const mailSeal=new THREE.CylinderGeometry(.065,.073,.019,15)
  const envelopePaper=new THREE.MeshStandardMaterial({color:0xe7c698,roughness:.91})
  const flapPaper=new THREE.MeshStandardMaterial({color:0xf9dfa9,roughness:.92})
  function letter(parent:THREE.Object3D,x:number,y:number,z:number,scale=1){
    const envelope=new THREE.Group()
    envelope.position.set(x,y,z)
    envelope.scale.setScalar(scale)
    parent.add(envelope)
    box(0,0,0,.8,.45,.036,envelopePaper,envelope)
    mesh(mailFlap,flapPaper,0,0,.019,envelope)
    mesh(mailSeal,sealWax,0,-.047,.041,envelope).rotation.x=Math.PI/2
    return envelope
  }
  const scrollTube=new THREE.CylinderGeometry(.119,.116,.51,15)
  for(const side of [-1,1]){
    const cabinet=new THREE.Group()
    cabinet.position.set(side*3.55,0,-11.3)
    cabinet.rotation.y=-side*.20
    postRoom.add(cabinet)
    box(0,2.00,-.28,1.65,4,.15,wood,cabinet)
    for(const edge of [-1,1]) box(edge*.82,2.00,0,.13,4,.68,wood,cabinet)
    for(let row=0;row<5;row++){
      const y=.40+row*.80
      box(0,y,0,1.71,.102,.71,wood,cabinet)
      if(row===4) continue
      const stored=letter(cabinet,-.36,y+.27,.215,.78)
      stored.rotation.z=side*(.1+(row%2)*.12)
      for(let i=0;i<3;i++){
        const scroll=mesh(scrollTube,paperMaterial,.32,y+.135+i*.095,.10-i*.05,cabinet)
        scroll.rotation.z=Math.PI/2
      }
    }
    for(let i=0;i<4;i++) box(side*2.62,1.16+i*.087,-9.53,.51,.080,.44,wood,postRoom)
    mesh(new THREE.CylinderGeometry(.17,.24,.24,15),brass,side*2.71,1.24,-9.02,postRoom)
  }
  const waxStamp=mesh(new THREE.LatheGeometry([
    new THREE.Vector2(.13,0),new THREE.Vector2(.13,.05),new THREE.Vector2(.067,.105),
    new THREE.Vector2(.065,.25),new THREE.Vector2(.105,.32),new THREE.Vector2(.07,.41),
    new THREE.Vector2(0,.43),
  ],18),wood,2.4,1.15,-8.75,postRoom)
  waxStamp.rotation.z=.10
  const sealReady=letter(postRoom,2.00,1.15,-8.88,1.18)
  sealReady.rotation.set(-Math.PI/2,0,-.22)
  const banner=box(0,5.60,-13.22,1.60,1.50,.07,velvet,postRoom)
  banner.rotation.z=.015
  mesh(shieldGeometry,brass,0,5.59,-13.16,postRoom).scale.setScalar(1.7)
  box(0,6.36,-13.13,1.86,.068,.068,brass,postRoom)
  const driftingLetters=Array.from({length:5},(_,i)=>letter(postRoom,0,0,0,.55+i*.055))
  const mailOwl=buildOwl(postRoom,owlTones[0])
  mailOwl.bird.scale.setScalar(.73)
  const carriedLetter=letter(mailOwl.bird,0,-.72,.27,.83)
  carriedLetter.rotation.z=.12
  let officeReached=false
  let mailStarted=-Infinity
  let lastMailRequest=0

  // The classroom extends through the actual opening on the landing's left.
  const lab=new THREE.Group()
  lab.position.set(-7.25,landingHeight,skillsDoorZ)
  lab.rotation.y=Math.PI/2
  scene.add(lab)
  box(0,-.17,-6.4,9.35,.33,13.1,stone,lab)
  box(0,5.93,-6.4,9.35,.53,13.1,stone,lab)
  for(const side of [-1,1]){
    box(side*4.63,2.86,-6.4,.38,5.72,13.1,mortar,lab)
    box(side*2.85,2.86,-.42,3.60,5.72,.52,stone,lab)
  }
  box(0,2.88,-12.96,9.45,5.76,.36,mortar,lab)
  const wallTiles=new THREE.InstancedMesh(cube,stone,12*(10+13*2))
  instanceBatches.push(wallTiles)
  let tileIndex=0
  for(let row=0;row<12;row++){
    const y=.23+row*.46
    for(let col=0;col<10;col++){
      dummy.position.set((col-4.5)*.88+(row%2)*.15,y,-12.72)
      dummy.scale.set(.85,.43,.17);dummy.updateMatrix()
      wallTiles.setMatrixAt(tileIndex++,dummy.matrix)
    }
    for(const side of [-1,1]){
      for(let col=0;col<13;col++){
        dummy.position.set(side*4.44,y,-.63-col*.97+(row%2)*.16)
        dummy.scale.set(.19,.43,.945);dummy.updateMatrix()
        wallTiles.setMatrixAt(tileIndex++,dummy.matrix)
      }
    }
  }
  lab.add(wallTiles)
  for(const z of [-2.7,-6.6,-10.55]){
    for(const side of [-1,1]){
      mesh(new THREE.CylinderGeometry(.21,.27,3.40,14),stone,side*4.07,1.72,z,lab)
      box(side*4.07,3.48,z,.55,.24,.52,trim,lab)
      const rib=new THREE.Shape()
      rib.moveTo(0,5.64);rib.quadraticCurveTo(side*3.66,5.47,side*4.08,3.49)
      rib.lineTo(side*4.25,3.49);rib.quadraticCurveTo(side*3.80,5.70,0,5.86);rib.closePath()
      mesh(extrude(rib,.20,.018),trim,0,0,z,lab)
    }
  }
  const shelfWood=wood.clone()
  shelfWood.color.set(0x603724)
  const jarGlass=new THREE.MeshPhysicalMaterial({
    color:0xb5a08a,transparent:true,opacity:.32,roughness:.19,metalness:.10,
  })
  const liquids=[0x284c75,0x682d5d,0x2c6e41,0x90552a].map(color=>
    new THREE.MeshStandardMaterial({color,roughness:.32,metalness:.12}))
  const jar=new THREE.CylinderGeometry(.088,.097,.27,12)
  const jarContents=new THREE.CylinderGeometry(.073,.080,.135,10)
  const neck=new THREE.CylinderGeometry(.037,.046,.084,10)
  const stopper=new THREE.CylinderGeometry(.041,.044,.052,10)
  function bottle(parent:THREE.Object3D,x:number,y:number,z:number,index:number,scale=1){
    const vessel=new THREE.Group()
    vessel.position.set(x,y,z);vessel.scale.setScalar(scale);parent.add(vessel)
    mesh(jar,jarGlass,0,.143,0,vessel)
    mesh(jarContents,liquids[index%liquids.length],0,.074,0,vessel)
    mesh(neck,jarGlass,0,.308,0,vessel)
    mesh(stopper,shelfWood,0,.365,0,vessel)
  }
  for(const [x,z,rotation] of [[-2.64,-12.18,0],[2.64,-12.18,0],[-4.06,-8.17,Math.PI/2],[4.06,-8.17,-Math.PI/2]]){
    const shelf=new THREE.Group()
    shelf.position.set(x,0,z);shelf.rotation.y=rotation;lab.add(shelf)
    box(0,1.54,-.22,2.37,3.06,.13,shelfWood,shelf)
    for(const side of [-1,1]) box(side*1.15,1.54,0,.115,3.08,.52,shelfWood,shelf)
    for(let row=0;row<5;row++){
      const y=.25+row*.66
      box(0,y,0,2.38,.09,.56,shelfWood,shelf)
      if(row<4) for(let i=0;i<8;i++) bottle(shelf,(i-3.5)*.264,y+.05,.045,i+row,.86+(i%3)*.12)
    }
    instanceBatches.push(...batchStaticMeshes(shelf,true))
  }
  function labTable(z:number,width:number,depth:number){
    box(0,.85,z,width,.145,depth,shelfWood,lab)
    for(const side of [-1,1]) for(const edge of [-1,1])
      box(side*(width/2-.19),.41,z+edge*(depth/2-.17),.14,.82,.14,shelfWood,lab)
  }
  labTable(-7.8,3.9,1.42)
  labTable(-10.7,3.4,1.14)
  for(let i=0;i<6;i++){
    const side=i%2?1:-1
    bottle(lab,side*(.91+Math.floor(i/2)*.34),.93,-7.48-(i%3)*.23,i,1.33+(i%3)*.25)
  }
  const potMetal=new THREE.MeshStandardMaterial({
    color:0x755333,metalness:.62,roughness:.40,bumpMap:texture,bumpScale:.037,side:THREE.DoubleSide,
  })
  const potPoints=[[.05,0],[.40,.03],[.58,.16],[.66,.39],[.63,.59],[.55,.75],[.57,.83],[.51,.83],[.48,.75],[.51,.46],[.44,.21],[.05,.12]]
    .map(([r,y])=>new THREE.Vector2(r,y))
  mesh(new THREE.LatheGeometry(potPoints,48),potMetal,0,.94,-7.81,lab)
  for(const side of [-1,1]){
    mesh(new THREE.TorusGeometry(.12,.035,9,22),potMetal,side*.65,1.51,-7.81,lab)
    box(side*.36,.98,-7.79,.13,.20,.16,potMetal,lab)
  }
  const brew=new THREE.MeshStandardMaterial({color:0x429cd6,emissive:0x269cee,emissiveIntensity:1.2,roughness:.28})
  const brewSurface=mesh(new THREE.CircleGeometry(.51,40),brew,0,1.69,-7.81,lab)
  brewSurface.rotation.x=-Math.PI/2
  const vaporLight=new THREE.PointLight(0x42afff,15,4.4,2)
  vaporLight.position.set(0,1.83,-7.81);lab.add(vaporLight)
  const brewBubbles=Array.from({length:18},(_,index)=>{
    const bubble=mesh(new THREE.SphereGeometry(.038,9,8),brew,0,0,-7.81,lab)
    return {bubble,phase:index/18}
  })
  const mistMaterial=new THREE.ShaderMaterial({
    vertexShader:flameVertex,transparent:true,depthWrite:false,
    blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    uniforms:{time:{value:0},tint:{value:new THREE.Color(0x429cd6)}},
    fragmentShader:`
      varying vec2 flameUv;
      uniform float time;
      uniform vec3 tint;
      void main(){
        float y=flameUv.y;
        float curl=sin(y*8.-time*1.7)*(.09+y*.10);
        float x=abs(flameUv.x-.5-curl);
        float plume=(1.-smoothstep(.02,.15+y*.13,x));
        float wisps=.38+.28*sin(y*23.-time*4.+flameUv.x*12.);
        gl_FragColor=vec4(tint,plume*wisps*smoothstep(0.,.10,y)*(1.-smoothstep(.43,.98,y)));
        #include <colorspace_fragment>
      }`,
  })
  const mist=mesh(new THREE.PlaneGeometry(1.9,2.24),mistMaterial,0,2.77,-7.81,lab)
  for(const [x,z] of [[-2.60,-6.2],[2.60,-9.5]]){
    const chandelier=mesh(new THREE.TorusGeometry(.57,.045,8,30),brass,x,4.25,z,lab)
    chandelier.rotation.x=Math.PI/2
    box(x,5.04,z,.034,1.58,.034,iron,lab)
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      mesh(new THREE.CylinderGeometry(.037,.042,.30,9),trim,x+Math.cos(a)*.56,4.43,z+Math.sin(a)*.56,lab)
      mesh(new THREE.SphereGeometry(.054,8,8),glazing,x+Math.cos(a)*.56,4.64,z+Math.sin(a)*.56,lab).scale.y=1.55
    }
    const lamp=new THREE.PointLight(0xffb269,79,13,2)
    lamp.position.set(x,4.23,z);lab.add(lamp)
  }
  const brewPalette=[0x429cd6,0xb862df,0x50b77c,0xe8a64c].map(color=>new THREE.Color(color))

  const frame = new THREE.Group()
  frame.position.set(0,4.8,hallDepth+.32)
  scene.add(frame)
  const panelWidth=10, panelHeight=5.05
  for(const side of [-1,1]){
    box(side*(panelWidth/2+.12),0,.06,.24,panelHeight+.40,.24,darkGold,frame)
    box(0,side*(panelHeight/2+.12),.06,panelWidth+.42,.24,.24,darkGold,frame)
    for(const y of [-panelHeight/2,panelHeight/2]){
      mesh(new THREE.SphereGeometry(.20,12,8),brass,side*(panelWidth/2+.12),y,.23,frame)
    }
  }

  // This opening ghosts through to the live HTML panel, which is projected to
  // the same plane. Stone, frame and door leaves keep their regular depth.
  const roomReveal=mesh(new THREE.PlaneGeometry(panelWidth,panelHeight),new THREE.MeshBasicMaterial({
    color:0x000000,opacity:0,blending:THREE.NoBlending,
  }),0,0,.065,frame)
  roomReveal.renderOrder=10
  const frameDissolve={value:0}
  frame.traverse(object=>{
    if(!(object instanceof THREE.Mesh)) return
    const material=object.material.clone() as THREE.Material
    material.onBeforeCompile=shader=>{
      shader.uniforms.frameDissolve=frameDissolve
      shader.fragmentShader='uniform float frameDissolve;\n'+shader.fragmentShader.replace(
        '#include <alphatest_fragment>',
        `#include <alphatest_fragment>
         float grain=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
         if(grain<frameDissolve) discard;`,
      )
    }
    object.material=material
    materials.add(material)
  })

  function chandelier(z:number,y:number){
    const ring=mesh(new THREE.TorusGeometry(.95,.048,8,40),brass,0,y,z)
    ring.rotation.x=Math.PI/2
    box(0,(y+10)/2,z,.036,10-y,.036,iron)
    const wax=new THREE.MeshStandardMaterial({color:0xf7d898,roughness:.78})
    const glow=new THREE.MeshBasicMaterial({color:0xffd081})
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      const x=Math.sin(a)*.94, candleZ=z+Math.cos(a)*.94
      mesh(new THREE.CylinderGeometry(.044,.051,.32,9),wax,x,y+.18,candleZ)
      const flame=mesh(new THREE.SphereGeometry(.053,8,8),glow,x,y+.42,candleZ)
      flame.scale.y=1.9
    }
    const bounce=new THREE.PointLight(0xffac52,112,15,2)
    bounce.position.set(0,y+.18,z)
    scene.add(bounce)
  }
  chandelier(-10.4,6.4)
  chandelier(-18.4,6.9)
  chandelier(-37.6,landingHeight+5.5)
  chandelier(-43.6,landingHeight+5.3)
  const floatingCandles: { group:THREE.Group, height:number, phase:number }[]=[]
  const candleWax=new THREE.MeshStandardMaterial({color:0xf4d9a0,roughness:.79})
  const candleFire=new THREE.MeshBasicMaterial({color:0xffcb74})
  const candleBody=new THREE.CylinderGeometry(.035,.042,.31,9)
  const flameCore=new THREE.SphereGeometry(.044,8,8)
  for(let i=0;i<26;i++){
    const upper=i>=10, index=upper?i-10:i, side=index%2===0?1:-1
    const height=(upper?landingHeight:0)+4.47+index%5*.26
    const group=new THREE.Group()
    group.position.set(side*(upper?1.38+index%4*.57:2.5+index%5*.56),height,
      upper?-27.1-index%8*2.05:-7.8-index%5*2.74)
    mesh(candleBody,candleWax,0,0,0,group)
    mesh(flameCore,candleFire,0,.22,0,group).scale.set(.62,1.48,.62)
    scene.add(group)
    floatingCandles.push({group,height,phase:i*1.71})
  }
  const screenFromClip=new THREE.Matrix4()
  const worldFromPanel=new THREE.Matrix4()
  const screenFromPanel=new THREE.Matrix4()
  let portrait=false
  let viewportWidth=1
  let viewportHeight=1

  // Rough ground and distant silhouettes give the bridge a real drop and horizon.
  const rock=new THREE.IcosahedronGeometry(1,1)
  for(let i=0;i<52;i++){
    const side=i%2 ? 1 : -1
    const x=side*(6.1+((i*13)%23)*1.1), z=34-((i*17)%25)
    const size=2+(i%7)*.62
    const outcrop=mesh(rock,earth,x,-6.3-(i%5)*1.4,z)
    outcrop.scale.set(size,size*1.32,size*1.7)
    outcrop.rotation.set(i*.58,i*.93,i*.23)
  }
  box(0,-9,-8,115,.3,140,earth)
  const farMaterial=stone.clone()
  farMaterial.color.set(0x3c4656)
  for(let i=0;i<13;i++){
    const x=(i-6)*10
    const mountain=mesh(rock,farMaterial,x,-6+(i%4)*1.2,-90-(i%5)*4)
    mountain.scale.set(13,7+(i%4)*2,9)
    mountain.rotation.y=i*3
  }

  const blockRegions=new Map<string,{block:Block,index:number}[]>()
  blocks.forEach((block,index)=>{
    const key=Math.floor(block[0]/8)+'/'+Math.floor(block[2]/8)
    const region=blockRegions.get(key)
    if(region) region.push({block,index})
    else blockRegions.set(key,[{block,index}])
  })
  for(const region of blockRegions.values()){
    const batch=new THREE.InstancedMesh(cube,stone,region.length)
    region.forEach(({block:[x,y,z,w,h,d],index},slot)=>{
      dummy.position.set(x,y,z)
      dummy.scale.set(w,h,d)
      dummy.updateMatrix()
      batch.setMatrixAt(slot,dummy.matrix)
      batch.setColorAt(slot,stoneTint.setScalar(.68+.32*(.5+.5*Math.sin(index*16.31))))
    })
    batch.castShadow=batch.receiveShadow=true
    batch.computeBoundingSphere()
    instanceBatches.push(batch)
    scene.add(batch)
  }

  const hemi = new THREE.HemisphereLight(0xb7cdfd,0x53413b,1.18)
  const key = new THREE.DirectionalLight(0xa3bff7,1.28)
  key.position.set(-13,16,8)
  key.target.position.set(0,1,8)
  key.castShadow=true
  key.shadow.mapSize.set(1024,1024)
  Object.assign(key.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:.5,far:55})
  key.shadow.normalBias=.05
  scene.add(hemi,key,key.target)
  for (const side of [-1,1]){
    const wash=new THREE.PointLight(0xff963d,96,13,2)
    wash.position.set(side*10.2,1.35,.76)
    scene.add(wash)
  }
  const flames: { sprite:THREE.Mesh<THREE.PlaneGeometry,THREE.ShaderMaterial>, light:THREE.PointLight, phase:number }[] = []
  const flamePlane=new THREE.PlaneGeometry(1,1)
  for(const [x,y,z] of [
    [-2.45,2.43,.78],[2.45,2.43,.78],[-4.02,2.72,32.55],[4.02,2.72,32.55],
    [-5.45,3.1,-6],[5.45,3.1,-6],[-5.45,3.3,-16],[5.45,3.3,-16],
    [-6.81,5.04,-29.10],[6.81,5.04,-27.43],[-3.36,5.28,-34.99],[3.36,5.28,-34.99],
    [galleryX-3.82,landingHeight+3.49,-48.2],[galleryX+3.82,landingHeight+3.49,-48.2],
  ]){
    box(x,y-.44,z,.085,.74,.082,iron).rotation.z=.14
    mesh(new THREE.CylinderGeometry(.17,.075,.15,12),iron,x,y-.09,z)
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3
      const prong=box(x+.13*Math.cos(a),y-.025,z+.13*Math.sin(a),.033,.30,.033,iron)
      prong.rotation.z=.18*Math.cos(a)
    }
    const phase=x*1.2+z*.13
    const material=new THREE.ShaderMaterial({
      vertexShader:flameVertex,fragmentShader:flameFragment,transparent:true,depthWrite:false,
      blending:THREE.AdditiveBlending,uniforms:{time:{value:0},phase:{value:phase}},
    })
    const sprite=mesh(flamePlane,material,x,y+.25,z) as typeof flames[number]['sprite']
    const light=new THREE.PointLight(0xff903c,55,10,2)
    light.position.set(x,y+.17,z+.24)
    scene.add(light)
    flames.push({sprite,light,phase})
  }
  for(const parent of [scene,lab,gallery,experienceRoom,certRoom,postRoom]){
    instanceBatches.push(...batchStaticMeshes(parent))
  }
  const nightSky=new THREE.Color(0x142033)
  const daySky=new THREE.Color(0x93a5b2)
  let daylight=0
  let previousTime=0
  let certificatesRequested=false
  const pixelScales=[1,.86,.73,.63]
  let pixelLevel=0
  let basePixelRatio=1
  let slowTime=0
  let fastTime=0

  return {
    resize(width:number,height:number) {
      viewportWidth=width
      viewportHeight=height
      portrait=width<=480 && width<height
      frame.scale.set(portrait?.43:1,portrait?1.41:1,1)
      camera.aspect=width/height
      camera.fov=camera.aspect<.8 ? 62 : 53
      camera.updateProjectionMatrix()
      basePixelRatio=Math.min(window.devicePixelRatio,1.5,1500/Math.max(width,height))
      renderer.setPixelRatio(basePixelRatio*pixelScales[pixelLevel])
      renderer.setSize(width,height,false)
    },
    adjustRenderResolution(interval:number) {
      // Lower drawing resolution only after a sustained missed frame budget.
      // The room geometry, lighting, and independent HTML content keep their settings.
      if(interval<=0) return
      slowTime=interval>28 ? slowTime+Math.min(65,interval) : Math.max(0,slowTime-interval*3)
      fastTime=interval<20 ? fastTime+interval : 0
      if(slowTime>300 && pixelLevel<pixelScales.length-1) pixelLevel++
      else if(fastTime>3200 && pixelLevel>0) pixelLevel--
      else return
      slowTime=0
      fastTime=0
      renderer.setPixelRatio(basePixelRatio*pixelScales[pixelLevel])
    },
    draw(progress:number, light:boolean, seconds:number, still:boolean, panel:HTMLElement | null, activeCredential:number, mailRequest:number) {
      const dt=Math.min(.1,Math.max(0,seconds-previousTime))
      previousTime=seconds
      daylight=still ? Number(light) : THREE.MathUtils.damp(daylight,Number(light),7,dt)
      skyMaterial.uniforms.daylight.value=daylight
      sky.copy(nightSky).lerp(daySky,daylight)
      fog.color.copy(sky)
      renderer.setClearColor(sky,1)
      hemi.intensity=THREE.MathUtils.lerp(1.13,2.75,daylight)
      key.intensity=THREE.MathUtils.lerp(1.28,2.5,daylight)
      const walk=smooth(0,.39,progress)
      const enter=smooth(.49,.98,progress)
      const climb=smooth(1.053,1.213,progress)
      const tour=progress*.4
      if(tour>1.30&&!certificatesRequested){
        certificatesRequested=true
        const loader=new THREE.TextureLoader()
        for(const [index,path] of ['/images/aws.jpg','/images/sap.jpg','/images/java.jpg'].entries()){
          const artwork=loader.load(path)
          artwork.colorSpace=THREE.SRGBColorSpace
          textures.push(artwork)
          certificateMaterials[index].color.set(0xffffff)
          certificateMaterials[index].map=artwork
          certificateMaterials[index].needsUpdate=true
        }
      }
      const turn=smooth(.515,.568,tour)
      const roomEntry=smooth(.596,.622,tour)
      const roomExit=smooth(.694,.723,tour)
      const rightTurn=smooth(.735,.747,tour)
      const projects=smooth(.743,.760,tour)
      const galleryEntry=smooth(.779,.801,tour)
      const galleryExit=smooth(.937,.966,tour)
      const galleryTravel=galleryEntry-galleryExit
      const galleryLane=smooth(.27,1,galleryTravel)
      const experienceTurn=smooth(.985,1.010,tour)
      const crossLanding=smooth(1.008,1.102,tour)
      const enterExperience=smooth(1.135,1.165,tour)
      const exitExperience=smooth(1.235,1.270,tour)
      const experienceTravel=enterExperience-exitExperience
      const leftTurn=smooth(1.285,1.309,tour)
      const certApproach=smooth(1.303,1.352,tour)
      const certEntry=smooth(1.395,1.424,tour)
      const certExit=smooth(1.536,1.574,tour)
      const certTravel=certEntry-certExit
      const certLane=smooth(.32,1,certTravel)
      const centerAisle=smooth(1.605,1.653,tour)
      const contactWalk=smooth(1.650,1.793,tour)
      const postEntry=smooth(1.848,1.884,tour)
      const lookInside=smooth(.48,.85,progress)
      const projectsStopZ=skillsDoorZ-5.25
      const z=36.5-30.6*walk-18.8*enter-12.4*climb+(skillsDoorZ+25.3)*turn-5.25*projects
        -10.9*galleryTravel+(experienceDoorZ-projectsStopZ)*crossLanding
        -3.18*certApproach-8.99*certTravel-10.7*contactWalk-10.28*postEntry
      const routeX=-3.35*turn-8.25*(roomEntry-roomExit)-1.60*projects
        +(galleryX-projectsDoorX)*galleryLane+8.79*crossLanding+8.67*experienceTravel
        +1.11*certApproach+(certX-4.95)*certLane-4.95*centerAisle
      const cadence=(36.5-z-routeX)*4.95
      const moving=still?0:smooth(0,.035,progress)*(1-smooth(.34,.39,progress))
        +smooth(.49,.55,progress)*(1-smooth(.92,.98,progress))
        +smooth(1.053,1.088,progress)*(1-smooth(1.178,1.213,progress))
        +smooth(.515,.525,tour)*(1-smooth(.557,.568,tour))
        +smooth(.596,.602,tour)*(1-smooth(.615,.622,tour))
        +smooth(.694,.701,tour)*(1-smooth(.716,.723,tour))
        +smooth(.743,.748,tour)*(1-smooth(.754,.760,tour))
        +smooth(.779,.785,tour)*(1-smooth(.794,.801,tour))
        +smooth(.937,.944,tour)*(1-smooth(.959,.966,tour))
        +smooth(1.008,1.025,tour)*(1-smooth(1.089,1.102,tour))
        +smooth(1.135,1.144,tour)*(1-smooth(1.158,1.165,tour))
        +smooth(1.235,1.243,tour)*(1-smooth(1.261,1.270,tour))
        +smooth(1.303,1.312,tour)*(1-smooth(1.342,1.352,tour))
        +smooth(1.395,1.402,tour)*(1-smooth(1.418,1.424,tour))
        +smooth(1.536,1.542,tour)*(1-smooth(1.566,1.574,tour))
        +smooth(1.605,1.616,tour)*(1-smooth(1.641,1.653,tour))
        +smooth(1.650,1.668,tour)*(1-smooth(1.779,1.793,tour))
        +smooth(1.848,1.854,tour)*(1-smooth(1.877,1.884,tour))
      const x=-.07+moving*.046*Math.sin(cadence*.5)+routeX
      const ascent=THREE.MathUtils.clamp((stairStart-z)/(stairStart-stairEnd),0,1)
      const y=1.68+moving*.026*Math.sin(cadence)+.46*enter*(1-climb)+landingHeight*ascent
      camera.position.set(x,y,z)
      const exteriorAim=portrait?.82:.65
      const leaveFrame=smooth(1.055,1.131,progress)
      const corridorAim=THREE.MathUtils.lerp(.45,.08,climb)
      const aim=THREE.MathUtils.lerp((4.78-y)*7.5/Math.max(5,z-hallDepth),corridorAim,leaveFrame)
      const heading=Math.PI/2*(experienceTurn-turn+rightTurn-leftTurn)
      const doorAim=THREE.MathUtils.lerp(aim,1.96,turn-rightTurn)
      const classroomAim=THREE.MathUtils.lerp(doorAim,-.08,roomEntry-roomExit)
      const galleryAim=THREE.MathUtils.lerp(classroomAim,(2.77-1.68)*7.5/8.05,galleryLane)
      const experienceAim=THREE.MathUtils.lerp(galleryAim,
        THREE.MathUtils.lerp(2.02,.45,experienceTravel),experienceTurn*(1-leftTurn))
      const certAim=THREE.MathUtils.lerp(experienceAim,THREE.MathUtils.lerp(1.78,1.23,certTravel),certApproach*(1-centerAisle))
      const contactAim=THREE.MathUtils.lerp(certAim,1.38-.88*postEntry,contactWalk)
      camera.lookAt(x+7.5*Math.sin(heading),
        y+THREE.MathUtils.lerp(exteriorAim,contactAim,lookInside),z-7.5*Math.cos(heading))
      camera.updateMatrixWorld()
      skyDome.position.copy(camera.position)
      frameDissolve.value=leaveFrame
      frame.visible=leaveFrame<.999
      if(panel){
        panel.style.visibility=frame.visible?'visible':'hidden'
      }
      if(panel && frame.visible){
        const contentWidth=portrait ? viewportWidth-44 : 990
        const contentHeight=portrait ? Math.min(680,viewportHeight-84) : 510
        const width=panelWidth*frame.scale.x, height=panelHeight*frame.scale.y
        worldFromPanel.set(
          width/contentWidth,0,0,-width/2,
          0,-height/contentHeight,0,4.8+height/2,
          0,0,1,frame.position.z+.065,
          0,0,0,1,
        )
        screenFromClip.set(
          viewportWidth/2,0,0,viewportWidth/2,
          0,-viewportHeight/2,0,viewportHeight/2,
          0,0,1,0,
          0,0,0,1,
        )
        const matrix=screenFromPanel.copy(screenFromClip).multiply(camera.projectionMatrix)
          .multiply(camera.matrixWorldInverse).multiply(worldFromPanel).elements
        const divisor=matrix[15]
        panel.style.width=contentWidth+'px'
        panel.style.height=contentHeight+'px'
        panel.style.transform='matrix3d('+matrix.map(value=>value/divisor).join(',')+')'
      }
      const open=smooth(.398,.511,progress)
      for(const {hinge,side} of hinges) hinge.rotation.y=-side*open*1.39
      const skillsOpen=smooth(.570,.594,tour)*(1-smooth(.724,.737,tour))
      for(const {hinge,side} of skillsLeaves) hinge.rotation.y=-side*skillsOpen*1.46
      const projectsOpen=smooth(.760,.778,tour)*(1-smooth(.968,.983,tour))
      for(const {hinge,side} of projectLeaves) hinge.rotation.y=-side*projectsOpen*1.49
      const experienceOpen=smooth(1.109,1.134,tour)*(1-smooth(1.272,1.283,tour))
      for(const {hinge,side} of experienceLeaves) hinge.rotation.y=-side*experienceOpen*1.48
      const certificationOpen=smooth(1.356,1.395,tour)*(1-smooth(1.578,1.604,tour))
      for(const {hinge,side} of certLeaves) hinge.rotation.y=-side*certificationOpen*1.48
      const postOpen=smooth(1.812,1.848,tour)
      for(const {hinge,side} of contactLeaves) hinge.rotation.y=-side*postOpen*1.48
      lab.visible=tour>.514&&tour<.754
      gallery.visible=tour>.731&&tour<1.03
      experienceRoom.visible=tour>1.07&&tour<1.31
      certRoom.visible=tour>1.32&&tour<1.647
      postRoom.visible=tour>1.76
      if(experienceRoom.visible){
        inkwell.position.x=portrait?.72:2.16
        inkwell.position.y=2.86+.11*Math.sin(seconds*1.82)
        inkwell.rotation.y=seconds*.36
        quill.position.x=portrait?.55:1.76
        quill.position.y=2.91+.10*Math.sin(seconds*2.12+.4)
        quill.rotation.z=-.28+.20*Math.sin(seconds*1.78)
        quill.rotation.y=.16*Math.sin(seconds*1.91)
        inkDust.forEach((spark,index)=>{
          const age=(seconds*.93+index/inkDust.length)%1
          spark.position.set(quill.position.x+age*.48*Math.sin(index*2.2),quill.position.y+age*.51,-9.44+age*.31*Math.cos(index*2.8))
          spark.scale.setScalar(1-age*.91)
        })
      }
      for(let i=0;i<roomLanterns.length;i++){
        roomLanterns[i].intensity=46+4.5*Math.sin(seconds*12+i*3.4)+2.5*Math.cos(seconds*21+i)
      }
      const arrival=smooth(1.395,1.434,tour)
      const flyOut=smooth(1.515,1.549,tour)
      for(const {bird,index,wings,credential} of owls){
        bird.visible=tour>=1.395&&tour<1.549&&(!portrait||index===activeCredential)
        if(!bird.visible) continue
        const side=portrait?0:index-1
        const flap=seconds*9.4+index*1.8
        bird.position.set(side*2.64+side*(1-arrival)*1.20,
          3.14+(1-arrival)*2.72+flyOut*5.45+.07*Math.sin(flap*.25),
          -14.2+arrival*4.20+flyOut*.35)
        bird.rotation.y=-side*(1-arrival)*.66
        bird.rotation.x=-flyOut*.72+.07*Math.cos(flap)
        const cardScale=(1-smooth(1.425,1.434,tour))+.97*smooth(1.518,1.527,tour)
        credential.visible=cardScale>.008
        credential.scale.setScalar(Math.max(.008,cardScale))
        credential.rotation.z=.07*Math.sin(flap*.42)
        for(const wing of wings){
          wing.wing.rotation.z=wing.side*(.08+Math.sin(flap)*.58)
          wing.wing.rotation.y=wing.side*(.12+.19*Math.cos(flap))
        }
      }
      if(postRoom.visible){
        const inside=tour>=1.893
        if(inside && (!officeReached || lastMailRequest!==mailRequest)) mailStarted=seconds
        officeReached=inside
        lastMailRequest=mailRequest
        const flightAge=seconds-mailStarted
        const pickup=smooth(0,1.22,flightAge)
        const lift=smooth(1.20,3.38,flightAge)
        mailOwl.bird.visible=inside&&flightAge<3.38
        sealReady.visible=!inside||flightAge<1.22
        carriedLetter.visible=flightAge>=1.22
        const pickupX=portrait?.76:2.00
        sealReady.position.x=pickupX
        mailOwl.bird.position.set(THREE.MathUtils.lerp(portrait?1.32:3.62,pickupX,pickup)-lift*.62,
          THREE.MathUtils.lerp(4.8,1.72,pickup)+lift*5.39,-11.92+pickup*3.04+lift*1.64)
        mailOwl.bird.rotation.set(.13*(1-pickup)-.65*lift,.56*(1-pickup)-.22*lift,.17*(1-pickup))
        for(const {wing,side} of mailOwl.wings){
          wing.rotation.z=side*(.10+Math.sin(seconds*13.1)*.63)
          wing.rotation.y=side*Math.cos(seconds*13.1)*.17
        }
        driftingLetters.forEach((envelope,index)=>{
          const phase=index*2.27+seconds*.57
          const side=index%2===0?1:-1
          envelope.position.set(side*(2.63+.48*Math.sin(phase)),2.09+index*.38+.28*Math.cos(phase),
            -9.15-index*.45+.28*Math.sin(phase*.77))
          envelope.rotation.set(-.31+.19*Math.cos(phase),.36*Math.sin(phase),.17*Math.cos(phase*.68))
        })
      }else{
        officeReached=false
      }
      const castTarget=projectTaps.find(tap=>tour>=tap-.015&&tour<=tap+.007)
      const cast=castTarget===undefined ? -1 : (tour-castTarget+.015)/.015
      wand.visible=cast>=0
      bolt.visible=cast>=1
      castLight.intensity=0
      if(cast>=0){
        const spin=smooth(0,.91,cast)*Math.PI*2
        const lift=smooth(0,.22,cast)
        const dip=smooth(.91,1,cast)
        const retreatCast=smooth(1.08,1.47,cast)
        const wandZ=-8.7-.27*dip
        wand.position.set((portrait?.09:.40) + .19*Math.cos(spin)*lift,
          .86+.21*Math.sin(spin)*lift+.18*dip-.80*retreatCast,wandZ)
        wandDirection.set(-.51+.21*Math.cos(spin),.80+.13*Math.sin(spin)-.22*dip,-.67).normalize()
        wand.quaternion.setFromUnitVectors(vertical,wandDirection)
        wandTip.scale.setScalar(1+.87*dip)
        if(bolt.visible){
          const flash=(1-smooth(1,1.47,cast))*(.78+.22*Math.cos(seconds*91))
          castLight.intensity=275*flash
          boltMaterial.opacity=flash
          strikeStart.copy(wand.position).addScaledVector(wandDirection,wandLength)
          const seed=seconds*31
          for(let i=0;i<arcPath.length;i++){
            const p=i/(arcPath.length-1)
            arcPath[i].lerpVectors(strikeStart,strikeEnd,p)
            arcPath[i].x+=Math.sin(i*4.19+seed)*.38*Math.sin(Math.PI*p)
            arcPath[i].y+=Math.sin(i*3.49-seed)*.27*Math.sin(Math.PI*p)
          }
          let vertex=0
          for(let i=0;i<arcPath.length-1;i++){
            const a=arcPath[i],b=arcPath[i+1]
            boltPoints.set([a.x,a.y,a.z,b.x,b.y,b.z],vertex)
            vertex+=6
            if(i%2===1){
              boltPoints.set([a.x,a.y,a.z,a.x+.75*Math.sin(i*2.4),a.y+.31,a.z-.47],vertex)
              vertex+=6
            }
          }
          boltGeometry.setDrawRange(0,vertex/3)
          boltGeometry.attributes.position.needsUpdate=true
        }
      }
      const potionProgress=THREE.MathUtils.clamp((tour-.615)/.079*4,0,3)
      const potionIndex=Math.floor(potionProgress)
      const nextPotion=Math.min(3,potionIndex+1)
      const blend=smooth(.82,1,potionProgress-potionIndex)
      brew.color.copy(brewPalette[potionIndex]).lerp(brewPalette[nextPotion],blend)
      brew.emissive.copy(brew.color)
      vaporLight.color.copy(brew.color)
      vaporLight.intensity=13+2*Math.sin(seconds*4.5)
      mistMaterial.uniforms.time.value=seconds
      mistMaterial.uniforms.tint.value.copy(brew.color)
      mist.rotation.y=Math.sin(seconds*.73)*.28
      for(const {bubble,phase} of brewBubbles){
        const age=(seconds*.66+phase)%1
        const angle=phase*Math.PI*2
        bubble.position.set(.39*Math.cos(angle)*(1-age*.48),1.69+age*.48,-7.81+.38*Math.sin(angle)*(1-age*.48))
        bubble.scale.setScalar(.55+Math.sin(age*Math.PI)*.65)
      }
      roomReveal.visible=open>.07
      for(const {group,height,phase} of floatingCandles){
        group.position.y=height+.11*Math.sin(seconds*1.1+phase)
        group.rotation.z=.028*Math.cos(seconds*.84+phase)
      }

      glazing.emissiveIntensity=THREE.MathUtils.lerp(1.65,.29,daylight)
    for(const {sprite,light,phase} of flames){
        const t=still?0:seconds
        const pulse=.90+.075*Math.sin(t*14+phase)+.045*Math.sin(t*21.3+phase*2)
        sprite.quaternion.copy(camera.quaternion)
        sprite.scale.set(.54,.76*pulse,1)
        sprite.material.uniforms.time.value=t
        light.intensity=40*pulse*(1-daylight*.56)
      }
      renderer.render(scene,camera)
    },
    dispose() {
      instanceBatches.forEach(batch=>batch.dispose())
      geometries.forEach(geometry=>geometry.dispose())
      materials.forEach(material=>material.dispose())
      texture.dispose()
      textures.forEach(item=>item.dispose())
      renderer.dispose()
    },
  }
}
