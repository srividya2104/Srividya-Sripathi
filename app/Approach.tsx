'use client'

import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { motion, useTransform, type MotionValue } from 'framer-motion'
import { createCastleScene } from './castle-scene'

type ApproachProps = {
  progress: MotionValue<number>
  reduced: boolean | null
  light: boolean
  children: ReactNode
  classroom: ReactNode
  activeCredential: MotionValue<number>
  mailRequest: MotionValue<number>
  onReady: (ready: boolean) => void
}

export default function Approach({ progress, reduced, light, children, classroom, activeCredential, mailRequest, onReady }: ApproachProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const theme = useRef(light)
  const refresh = useRef<(() => void) | null>(null)
  const [ready, setReady] = useState(false)
  const titleOpacity = useTransform(progress,[.015,.15],[1,0])
  const upperTitle = useTransform(progress,[1.175,1.20,1.30,1.37],[0,1,1,0])
  const fallbackOpacity = useTransform(progress,[.306,.389],[1,0])

  useEffect(() => {
    theme.current = light
    refresh.current?.()
  }, [light])

  useEffect(() => {
    const element = canvas.current
    if (!element || reduced) return

    let castle: ReturnType<typeof createCastleScene>
    try {
      castle = createCastleScene(element)
    } catch {
      // The entrance still works on devices with WebGL disabled.
      return
    }

    let frame: number | undefined
    let contextAvailable = true
    function draw(seconds: number) {
      const position = progress.get()
      castle.draw(position, theme.current, seconds, false, panel.current, activeCredential.get(), mailRequest.get())
    }
    function render(now: number) {
      frame = undefined
      draw(now / 1000)
      if (!reduced && !document.hidden) frame = requestAnimationFrame(render)
    }
    function wake() {
      if (contextAvailable && frame === undefined && !document.hidden) {
        frame = requestAnimationFrame(render)
      }
    }
    function resize() {
      const { clientWidth, clientHeight } = element!
      if (!contextAvailable || !clientWidth || !clientHeight) return
      castle.resize(clientWidth,clientHeight)
      draw(performance.now() / 1000)
    }
    function contextLost(event: Event) {
      event.preventDefault()
      contextAvailable = false
      if (frame !== undefined) cancelAnimationFrame(frame)
      frame = undefined
      setReady(false)
      onReady(false)
    }
    function contextRestored() {
      contextAvailable = true
      resize()
      setReady(true)
      onReady(true)
      wake()
    }

    const observer = new ResizeObserver(resize)
    observer.observe(element)
    element.addEventListener('webglcontextlost',contextLost)
    element.addEventListener('webglcontextrestored',contextRestored)
    document.addEventListener('visibilitychange',wake)
    const unsubscribe = progress.on('change',wake)
    refresh.current = wake
    resize()
    setReady(true)
    onReady(true)
    wake()
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame)
      element.removeEventListener('webglcontextlost',contextLost)
      element.removeEventListener('webglcontextrestored',contextRestored)
      document.removeEventListener('visibilitychange',wake)
      observer.disconnect()
      unsubscribe()
      refresh.current = null
      castle.dispose()
      setReady(false)
      onReady(false)
    }
  }, [progress,reduced,activeCredential,mailRequest,onReady])

  return <div className={`approach absolute inset-0 overflow-hidden pointer-events-none${ready ? ' projected' : ''}`}>
    {!ready && <motion.div className="absolute inset-0" style={{opacity:fallbackOpacity}}>
      <img fetchPriority="high" src="/images/hero-bg.png" alt="Stone bridge leading to the castle entrance"/>
      <img className="light" src="/images/hero-day.jpg" alt=""/>
    </motion.div>}
    <div>
      {ready && <div className="castle-about-panel" ref={panel}>{children}</div>}
      <canvas ref={canvas} style={{opacity:ready ? 1 : 0}} aria-hidden="true"/>
      {ready && <motion.h2 className="skills-corridor-title" style={{opacity:upperTitle}}>The Upper Castle Corridor</motion.h2>}
      {ready && <div className="castle-potions">{classroom}</div>}
    </div>
    <motion.h1 className="castle-name" style={{opacity:titleOpacity}}>
      <span>Jnana Nagavalli Siva</span>
      <span>Srividya</span>
      <span>Sripathi</span>
    </motion.h1>
  </div>
}
