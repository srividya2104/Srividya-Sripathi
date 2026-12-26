'use client'

import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { motion, useTransform, type MotionValue } from 'framer-motion'
type CastleScene = ReturnType<typeof import('./castle-scene').createCastleScene>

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
    if (!element || reduced) {
      setReady(false)
      onReady(false)
      return
    }

    let disposed = false
    let castle: CastleScene | undefined
    let frame: number | undefined
    let contextAvailable = true
    let width = 0
    let height = 0
    let previousFrame = 0
    function draw(seconds: number) {
      castle?.draw(progress.get(), theme.current, seconds, false, panel.current, activeCredential.get(), mailRequest.get())
    }
    function render(now: number) {
      frame = undefined
      if (!contextAvailable || document.hidden || disposed) return
      if(previousFrame) castle?.adjustRenderResolution(now-previousFrame)
      draw(now/1000)
      previousFrame=now
      frame = requestAnimationFrame(render)
    }
    function wake() {
      if (castle && contextAvailable && frame === undefined && !document.hidden && !disposed) {
        frame = requestAnimationFrame(render)
      }
    }
    function resize() {
      const { clientWidth, clientHeight } = element!
      if (!castle || !contextAvailable || !clientWidth || !clientHeight) return
      if (width===clientWidth && height===clientHeight) return
      width=clientWidth
      height=clientHeight
      castle.resize(width,height)
      wake()
    }
    function contextLost(event: Event) {
      event.preventDefault()
      contextAvailable = false
      previousFrame = 0
      if (frame !== undefined) cancelAnimationFrame(frame)
      frame = undefined
      setReady(false)
      onReady(false)
    }
    function contextRestored() {
      contextAvailable = true
      width=height=0
      resize()
      setReady(true)
      onReady(true)
      wake()
    }
    function visibilityChanged() {
      previousFrame=0
      if(document.hidden){
        if(frame!==undefined) cancelAnimationFrame(frame)
        frame=undefined
      }else wake()
    }

    const observer = new ResizeObserver(resize)
    observer.observe(element)
    element.addEventListener('webglcontextlost',contextLost)
    element.addEventListener('webglcontextrestored',contextRestored)
    document.addEventListener('visibilitychange',visibilityChanged)
    const unsubscribe = progress.on('change',wake)
    refresh.current = wake
    async function start() {
      try {
        const { createCastleScene } = await import('./castle-scene')
        if (disposed) return
        castle=createCastleScene(element!)
        resize()
        draw(performance.now()/1000)
        setReady(true)
        onReady(true)
      } catch {
        if (!disposed) {
          castle?.dispose()
          castle=undefined
          if(frame!==undefined) cancelAnimationFrame(frame)
          frame=undefined
          onReady(false)
        }
      }
    }
    start()
    return () => {
      disposed = true
      if (frame !== undefined) cancelAnimationFrame(frame)
      element.removeEventListener('webglcontextlost',contextLost)
      element.removeEventListener('webglcontextrestored',contextRestored)
      document.removeEventListener('visibilitychange',visibilityChanged)
      observer.disconnect()
      unsubscribe()
      refresh.current = null
      castle?.dispose()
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
