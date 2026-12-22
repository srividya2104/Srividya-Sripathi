import { useEffect, useRef, useState } from 'react'
import { motion, useMotionValueEvent, useTransform } from 'framer-motion'
import { createSkillsSet } from './skills-set'
import './skills-corridor.css'

function ease(value, start, end) {
  const t = Math.min(1, Math.max(0, (value-start)/(end-start)))
  return t*t*(3-2*t)
}

export default function SkillsCorridor({ tour, reduced, light }) {
  const canvas = useRef(null)
  const scene = useRef(null)
  const [room, setRoom] = useState(0)
  const [canChoose, setCanChoose] = useState(false)
  const [ready, setReady] = useState(false)
  const options = useRef({ room, light, reduced })
  useEffect(()=>{ options.current = { room, light, reduced } },[room,light,reduced])
  const opacity = useTransform(tour,t=>ease(t,.47,.495))
  const visibility = useTransform(tour,t=>t<=.47?'hidden':'visible')
  const classroomTitle = useTransform(tour,t=>ease(t,.897,.967))
  useMotionValueEvent(tour,'change',t=>setCanChoose(t>=.495 && t<.615))

  useEffect(()=>{
    const node=canvas.current
    let frame
    function resize() {
      const viewport=node.parentElement
      scene.current?.resize(viewport.clientWidth,viewport.clientHeight)
    }
    function render(now) {
      frame=undefined
      const progress=tour.get()
      if(progress<=.465 || !scene.current) return
      const {room,light,reduced}=options.current
      scene.current.draw(progress,room,light,reduced,now)
      frame=requestAnimationFrame(render)
    }
    function wake() {
      if(tour.get()<=.465) return
      if(!scene.current) {
        scene.current=createSkillsSet(node)
        if(!scene.current) { unsubscribe(); return }
        resize()
        setReady(true)
      }
      if(frame===undefined) frame=requestAnimationFrame(render)
    }
    const unsubscribe=tour.on('change',wake)
    window.addEventListener('resize',resize)
    wake()
    return ()=>{
      unsubscribe()
      cancelAnimationFrame(frame)
      window.removeEventListener('resize',resize)
      scene.current?.dispose()
      scene.current=null
    }
  },[tour])

  return <motion.div className="skills-corridor" style={{opacity,visibility}} data-renderer={ready?'3d':'image'}>
    <img src="/images/upper-castle-corridor.jpg" alt="Upper Castle Corridor" hidden={ready} />
    <canvas ref={canvas} aria-label="3D walk through the Upper Castle Corridor" hidden={!ready} />
    {ready && room===0 && <motion.h2 className="classroom-title" style={{opacity:classroomTitle}}>
      The Potions Classroom
    </motion.h2>}
    {ready && canChoose && <nav className="corridor-destinations" aria-label="Choose a room">
      <button type="button" aria-pressed={room===0} onClick={()=>setRoom(0)}>I · Skills</button>
      <button type="button" aria-pressed={room===1} onClick={()=>setRoom(1)}>II · Projects</button>
    </nav>}
  </motion.div>
}
