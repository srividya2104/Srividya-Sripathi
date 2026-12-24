'use client'

import { useEffect, useRef } from 'react'
import { motion, useTransform } from 'framer-motion'

const ENTER_HALL = .625

// Reproject the bridge from the photograph. The threshold is the contact
// between the vertical facade and the receding ground plane.
const vertex = `
attribute vec2 point;
varying vec2 screen;
void main(){
  screen = vec2(point.x,-point.y)*.5+.5;
  gl_Position = vec4(point,0.,1.);
}`
const fragment = `
precision highp float;
uniform sampler2D photo, daylight;
uniform float aspect, travel, phase, swing, crossing, seconds, day;
varying vec2 screen;
vec4 sceneColor(vec2 uv) {
  float doorway = (1.-smoothstep(.042,.071,abs(uv.x-.5))) *
    smoothstep(.64,.705,uv.y)*(1.-smoothstep(.897,.93,uv.y));
  vec2 dayUV = uv+vec2(0.,-.012*doorway*(1.-smoothstep(.706,.897,uv.y)));
  return mix(texture2D(photo,uv),texture2D(daylight,dayUV),day);
}
void main(){
  if (crossing >= 1.) discard;
  float stride = sin(phase) * sin(travel*3.14159);
  float distanceLeft = mix(1.,.302,travel)*(1.-crossing);
  // Aim toward the center of the tall doorway before crossing its plane.
  // As the opening passes around the lens, the threshold drops out below.
  float sightline = mix(.5,.784,travel);
  float portraitLift = (1.-smoothstep(.6,1.,aspect))*.065*(1.-travel);
  vec2 p = screen - vec2(.5,.5+(.9-sightline)/max(distanceLeft,.001)+portraitLift);
  p.x *= min(1.,aspect/1.77683);
  p.y += (screen.y-.5)*(min(1.,1.77683/aspect)-1.);
  p.y += .003*stride;
  vec2 wall = p*distanceLeft;
  // Inverse perspective projection. The ground and parapets move faster
  // near the lens. Keep the rail posts vertical, including during sway.
  float floorDepth = max(0.,p.y/.068);
  float railDepth = max(0.,abs(p.x)/1.38-.15*distanceLeft);
  float side = smoothstep(.055,.11,abs(wall.x)-max(0.,wall.y)*3.8);
  float base = max(0.,abs(wall.x)-.08)*.19;
  float rail = side*smoothstep(base-.045,base-.02,wall.y)*smoothstep(.093,.2,abs(wall.x));
  float depth = mix(floorDepth,railDepth*.55,rail);
  float nearFactor = 1./(1.+.82*travel*depth);
  vec2 uv = wall*nearFactor;
  uv.x += stride*.011*(1.-nearFactor);
  uv += vec2(.5,.9);

  // Trace the pointed crown in source pixels, then intersect the viewing
  // ray with each hinged leaf. Rays through the opening expose the hall.
  float halfWidth = 69./1672.;
  float x = abs(wall.x);
  float crown = .706 + .069*(1.-sqrt(max(0.,1.-pow(x/halfWidth,1.5))));
  if (swing>0. && x<halfWidth && uv.y>crown && uv.y<.897) {
    float along = (halfWidth-x)/(cos(swing)+abs(p.x)*sin(swing));
    float z = distanceLeft+along*sin(swing);
    float leafX = halfWidth-along;
    float leafY = .9+p.y*z;
    float top = .706+.069*(1.-sqrt(max(0.,1.-pow(max(0.,leafX)/halfWidth,1.5))));
    if (leafX<0. || leafY<top || leafY>.897) discard;
    uv = vec2(.5+sign(p.x)*leafX,leafY);
    gl_FragColor = sceneColor(uv)*vec4(vec3(1.-.48*sin(swing)),1.);
  } else {
    float torch = uv.x<.5 ? .425 : .575;
    float flameHeight = (.776-uv.y)/.026;
    float flicker = sin(seconds*11.+flameHeight*5.+torch*21.);
    float flame = (1.-smoothstep(.002,.012,abs(uv.x-torch))) *
      smoothstep(.04,.21,flameHeight)*(1.-smoothstep(.63,1.,flameHeight));
    vec2 moving = uv+vec2(flame*flicker*.004,flame*sin(seconds*14.+torch*15.)*.005);
    vec3 color = sceneColor(mix(moving,uv,day)).rgb;
    color += flame*vec3(.15,.052,.009)*(.6+.4*flicker)*(1.-day);
    gl_FragColor = vec4(color,1.);
  }
}`

function createBridge(canvas, image, dayImage) {
  const gl = canvas.getContext('webgl',{alpha:true,antialias:false})
  if (!gl) return
  const program = gl.createProgram()
  for (const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(kind)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return
  }
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
  const point = gl.getAttribLocation(program,'point')
  gl.enableVertexAttribArray(point)
  gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0)
  function setTexture(unit,sampler) {
    const texture = gl.createTexture()
    gl.activeTexture(unit)
    gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
    gl.uniform1i(gl.getUniformLocation(program,sampler),unit-gl.TEXTURE0)
    return texture
  }
  const texture = setTexture(gl.TEXTURE0,'photo')
  const dayTexture = setTexture(gl.TEXTURE1,'daylight')
  const uniforms = ['aspect','travel','phase','swing','crossing','seconds','day'].map(name=>gl.getUniformLocation(program,name))
  let dayLoaded = false
  let dayAmount = 0
  let lastFrame = performance.now()
  return {
    draw(t,light) {
      if(t>=ENTER_HALL) return
      gl.uniform1f(uniforms[0],canvas.width/canvas.height)
      const ease = (a,b) => {
        const f = Math.min(1,Math.max(0,(t-a)/(b-a)))
        return f*f*(3-2*f)
      }
      gl.uniform1f(uniforms[1],ease(0,.35))
      gl.uniform1f(uniforms[2],t*Math.PI*22)
      gl.uniform1f(uniforms[3],ease(.356,.486)*1.38)
      gl.uniform1f(uniforms[4],ease(.49,ENTER_HALL))
      const now = performance.now()
      if (!dayLoaded && dayImage.naturalWidth) {
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,dayImage)
        dayLoaded = true
      }
      dayAmount += ((light && dayLoaded ? 1 : 0)-dayAmount)*(1-Math.exp(-(now-lastFrame)/155))
      lastFrame = now
      gl.uniform1f(uniforms[5],now*.001)
      gl.uniform1f(uniforms[6],dayAmount)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLES,0,3)
    },
    dispose() {
      gl.deleteTexture(texture)
      gl.deleteTexture(dayTexture)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    }
  }
}

export default function Approach({progress,reduced,light}) {
  const canvas = useRef(null)
  const photo = useRef(null)
  const daylight = useRef(null)
  const selectedTheme = useRef(light)
  useEffect(()=>{ selectedTheme.current = light },[light])
  const titleOpacity = useTransform(progress,[.015,.15],[1,0])
  const canvasVisibility = useTransform(progress,t=>t<ENTER_HALL?'visible':'hidden')
  const fallback = useTransform(progress,[.306,.389],[1,0])
  useEffect(()=>{
    if(reduced) return
    const node = canvas.current
    const image = photo.current
    let bridge
    let frame
    function render() {
      frame = undefined
      if (!bridge || progress.get()>=ENTER_HALL) return
      bridge.draw(progress.get(),selectedTheme.current)
      frame = requestAnimationFrame(render)
    }
    function wake() {
      if (frame === undefined && bridge && progress.get()<ENTER_HALL) frame = requestAnimationFrame(render)
    }
    function resize(){
      const density = Math.min(devicePixelRatio,1.75,2000/node.clientWidth)
      node.width = Math.round(node.clientWidth*density)
      node.height = Math.round(node.clientHeight*density)
      node.getContext('webgl')?.viewport(0,0,node.width,node.height)
      bridge?.draw(progress.get(),selectedTheme.current)
    }
    function start(){
      bridge = createBridge(node,image,daylight.current)
      if(bridge) {
        resize()
        node.style.opacity = '1'
        node.parentElement.classList.add('projected')
        wake()
      }
    }
    if(image.naturalWidth) start()
    else image.addEventListener('load',start)
    const unsubscribe = progress.on('change',wake)
    window.addEventListener('resize',resize)
    return ()=>{
      unsubscribe()
      cancelAnimationFrame(frame)
      window.removeEventListener('resize',resize)
      image.removeEventListener('load',start)
      node.style.opacity = '0'
      node.parentElement.classList.remove('projected')
      bridge?.dispose()
    }
  },[progress,reduced])
  return <div className="approach absolute inset-0 overflow-hidden pointer-events-none">
    <motion.div className="absolute inset-0" style={{opacity:fallback}}>
      <img ref={photo} fetchPriority="high" src="/images/hero-bg.png" alt="Front entrance of the castle across a stone bridge"/>
      <img ref={daylight} className="light" src="/images/hero-day.jpg" alt=""/>
    </motion.div>
    <motion.canvas ref={canvas} style={{visibility:canvasVisibility}} aria-hidden="true"/>
    <motion.h1 className="castle-name" style={{opacity:titleOpacity}}>
      <span>Jnana Nagavalli Siva</span>
      <span>Srividya</span>
      <span>Sripathi</span>
    </motion.h1>
  </div>
}
