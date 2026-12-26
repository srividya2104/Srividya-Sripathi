'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import SkillsCorridor from './SkillsCorridor'
import ProjectStore from './ProjectStore'
import ExperienceRoom from './ExperienceRoom'
import OwlTour from './OwlTour'
import Approach from './Approach'
import PotionClassroom from './PotionClassroom'
import { brewPosition } from './potion-timeline'
import { readTourPosition, saveTourPosition } from './tour-refresh'
import { fromSkillsProgress, PROJECTS_START, PROJECT_STORE, SKILLS_START, TOUR_LENGTH } from './project-timeline'
import { animate, motion, useScroll, useTransform, useSpring, useReducedMotion, useMotionValue, useMotionValueEvent } from 'framer-motion'

function Artwork({ name }) {
  return ['dark', 'light'].map(mode => (
    <img key={mode} className={mode} src={`/${name}-${mode}.jpg`}
      alt="" draggable="false" fetchPriority={mode === 'dark' ? 'high' : 'auto'} />
  ))
}

// The two photographs share a 1672 x 941 canvas. Trace the pointed crown
// and jambs once so the wall and both leaves meet along the same curve.
function Doorway() {
  const left = 'M836 183 Q765 201 696 236 Q640 265 639 310 V782 H836'
  const right = 'M836 183 Q907 201 976 236 Q1032 265 1033 310 V782 H836'
  const opening = left + ' L1033 782 V310 Q1032 265 976 236 Q907 201 836 183 Z'
  return <div className="gateway" aria-hidden="true">
    <svg width="0" height="0" style={{position:'absolute'}}>
      <defs>
        {Object.entries({ west:left, east:right, masonry:'M0 0H1672V941H0Z ' + opening }).map(([id,d]) =>
          <clipPath key={id} id={id} clipPathUnits="objectBoundingBox">
            <path transform={`scale(${1/1672} ${1/941})`} clipRule="evenodd" d={d}/>
          </clipPath>
        )}
      </defs>
    </svg>
    <div className="doors">
      <div className="panel"><Artwork name="doors"/></div>
      <div className="panel right"><Artwork name="doors"/></div>
      <div className="wall"><Artwork name="doors"/></div>

    </div>
  </div>
}

const highlights = [
  ['8.47', 'B.Tech CGPA', 'SRM University AP'],
  ['2', 'Global Certifications', 'AWS Cloud Practitioner · SAP AI'],
  ['12+', 'Languages Supported', 'Multilingual Police Assistance Tool'],
  ['5+', 'REST APIs Developed', 'Lost & Found Community Portal (Node.js · Express.js)']
]

const ABOUT_STOP = .41
const POTION_SPACING = [.745,.942].map(fromSkillsProgress)

function mobileStops({ start, height, extra }) {
  const base = start/ABOUT_STOP
  return {
    pixels:[0,start,start+height,base*POTION_SPACING[0]+height,base*POTION_SPACING[1]+height+extra,base*TOUR_LENGTH+height+extra],
    timeline:[0,ABOUT_STOP,ABOUT_STOP,...POTION_SPACING,TOUR_LENGTH],
  }
}

function interpolate(value, from, to) {
  for(let i=1;i<from.length;i++) {
    if(value<=from[i]) {
      const fraction=(value-from[i-1])/(from[i]-from[i-1])
      return to[i-1]+fraction*(to[i]-to[i-1])
    }
  }
  return to.at(-1)
}

function tourAtScroll(top, maximum, mobileLayout) {
  if (!mobileLayout) return maximum ? top/maximum*TOUR_LENGTH : 0
  const {pixels,timeline}=mobileStops(mobileLayout)
  return interpolate(top,pixels,timeline)
}

function scrollAtTour(tour, maximum, mobileLayout) {
  if (!mobileLayout) return maximum*tour/TOUR_LENGTH
  const {pixels,timeline}=mobileStops(mobileLayout)
  return interpolate(tour,timeline,pixels)
}

function About({ active, opacity, mobile = false, projected = false, goTo }) {
  const reduced = useReducedMotion()
  const chapter = projected?'castle-about-title':mobile?'chapter-mobile':'chapter'
  const portrait = <div className="portrait-slot"><div className="portrait"><img src="/sri.jpeg" alt="Srividya Sripathi"/></div></div>
  return <motion.section style={{opacity}} className={mobile?'about about-mobile':'about'} tabIndex={-1} aria-labelledby={chapter} inert={!active}>
    <div className="columns">
      <article>
        <header className="about-heading">
          <div>
            <span className="eyebrow">About Me</span>
            <h2 id={chapter}>The Mind Behind the Magic</h2>
            <h3>Jnana Nagavalli Siva Srividya Sripathi</h3>
          </div>
          {mobile && portrait}
        </header>
        {mobile ? <>
          <p>I’m a final-year Computer Science and Engineering student specializing in <strong>Cloud Computing at SRM University AP</strong>. I build cloud, machine learning, and full-stack applications that solve practical problems.</p>
          <p>My projects, internships, and research span backend development, multilingual NLP, and AI/ML. I’m interested in building intelligent, scalable tools.</p>
        </> : <>
        <p>I'm a final-year Computer Science and Engineering student specializing in <strong>Cloud Computing at SRM University AP</strong>, with a strong interest in Cloud Technologies, Machine Learning, and Full-Stack Development. I enjoy building applications, exploring new technologies, and finding practical solutions to real-world problems.</p>
        <p>Through my projects, internships, and research, I've gained experience in cloud-based applications, backend development, multilingual NLP, and AI/ML solutions. I'm always eager to learn, experiment, and grow as an engineer while building <strong>intelligent, scalable, and impactful solutions.</strong></p>
        </>}
        <h4 className="eyebrow">Technologies I work with</h4>
        <ul className="flex flex-wrap gap-1.5">
          {['Cloud & DevOps','Machine Learning','Python','Java','C++','JavaScript','React','Node.js','AWS','MySQL','MongoDB','Data Analytics'].map(tech=><li key={tech}>{tech}</li>)}
        </ul>
        <nav>
          <a href="/resume.pdf" download>Download Resume <svg width="15" height="15" viewBox="0 0 20 20"><path d="M10 2v11m-5-5 5 5 5-5M3 13v4h14v-4"/></svg></a>
          <button onClick={()=>window.scrollTo({top:0,behavior:reduced?'instant':'smooth'})}>Back to the entrance</button>
          <button onClick={()=>goTo(PROJECT_STORE + .001)}>Selected projects</button>
          <button onClick={()=>goTo(fromSkillsProgress(.499))}>Continue deeper</button>
        </nav>
      </article>
      {!mobile && portrait}
      <ul className="stats grid grid-cols-2" aria-label="Highlights">
        {highlights.map(([value,label,detail])=>
          <li key={label} className="border border-amber-400/25">
            <strong>{value}</strong><h4>{label}</h4><span>{detail}</span>
          </li>
        )}
      </ul>
    </div>
  </motion.section>
}

function range(t, a, b) {
  const f = Math.min(1, Math.max(0, (t-a)/(b-a)))
  return f*f*(3-2*f)
}

export default function Portfolio() {
  const [light, toggle] = useState(false)
  const [active, setActive] = useState(false)
  const [mobileAboutActive, setMobileAboutActive] = useState(false)
  const [enter, setEnter] = useState(true)
  const reduced = useReducedMotion()
  const { scrollY, scrollYProgress } = useScroll()
  const mobileTrack = useRef(null)
  const scrollGuide = useRef(null)
  const layout = useMotionValue(null)
  const [mobile, setMobile] = useState(false)
  useLayoutEffect(()=>{
    const track=mobileTrack.current
    function measure() {
      const start=track.firstElementChild.offsetHeight
      setMobile(start>0)
      if(!start) { layout.set(null); return }
      const height=track.children[1].offsetHeight
      const base=start/ABOUT_STOP
      layout.set({start,height,extra:Math.max(0,document.documentElement.scrollHeight-innerHeight-base*TOUR_LENGTH-height)})
    }
    const observer=new ResizeObserver(measure)
    observer.observe(track)
    window.addEventListener('resize',measure)
    measure()
    return ()=>{ observer.disconnect(); window.removeEventListener('resize',measure) }
  },[layout])
  const mapped = useTransform([scrollY,scrollYProgress,layout],([y,p,mobileLayout])=>{
    if(!mobileLayout) return p * TOUR_LENGTH
    const {pixels,timeline}=mobileStops(mobileLayout)
    return interpolate(y,pixels,timeline)
  })
  useEffect(() => {
    const stop = () => scrollGuide.current?.stop()
    window.addEventListener('wheel', stop, { passive:true })
    window.addEventListener('touchstart', stop, { passive:true })
    return () => {
      stop()
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchstart', stop)
    }
  }, [])
  function goTo(fraction, duration) {
    scrollGuide.current?.stop()
    const top=scrollAtTour(fraction,document.documentElement.scrollHeight-innerHeight,layout.get())
    if (duration && !reduced) {
      scrollGuide.current = animate(window.scrollY, top, {
        duration, ease:'easeInOut',
        onUpdate: position => window.scrollTo({ top:position, behavior:'instant' }),
      })
    } else {
      window.scrollTo({top,behavior:reduced?'instant':'smooth'})
    }
  }
  const smooth = useSpring(mapped, { stiffness: 78, damping: 18, mass: 1, restDelta: .00001, restSpeed: .0001 })
  const tour = reduced ? mapped : smooth
  const skillsTour = useTransform(tour, [0, SKILLS_START, PROJECTS_START], [0, SKILLS_START, 1])
  const skillsDisplay = useTransform(tour, t => t < PROJECTS_START ? 'block' : 'none')
  const [castleBrew,setCastleBrew]=useState(0)
  useMotionValueEvent(skillsTour,'change',t=>setCastleBrew(Math.floor(brewPosition(t))))
  const progress = useTransform(tour,[0,.40],[0,1])
  const castleProgress = useTransform(tour, t => t/.40)
  const activeCredential = useMotionValue(0)
  const mailRequest = useMotionValue(0)
  const [castleReady,setCastleReady]=useState(null)
  const legacy=castleReady===false
  const move = reduced ? 0 : 1
  useMotionValueEvent(tour, 'change', t => {
    setActive(t >= .262 && t < .46)
    setMobileAboutActive(t >= .262 && t < .46)
    setEnter(t < .036)
  })
  const restored = useRef(false)
  useLayoutEffect(()=>{
    if(restored.current) return
    restored.current=true
    const saved=readTourPosition()
    if(!saved) return
    const maximum=document.documentElement.scrollHeight-innerHeight
    const mobileLayout=layout.get()
    const top=Math.abs(maximum-saved.maximum)<2 ? saved.top : scrollAtTour(saved.tour,maximum,mobileLayout)
    window.scrollTo({top,behavior:'instant'})
    const actual=window.scrollY
    const position=tourAtScroll(actual,maximum,mobileLayout)
    scrollY.jump(actual)
    scrollYProgress.jump(maximum ? actual/maximum : 0)
    mapped.jump(position)
    smooth.jump(position)
  },[layout,mapped,scrollY,scrollYProgress,smooth])
  useEffect(()=>{
    function remember() {
      const maximum=document.documentElement.scrollHeight-innerHeight
      const top=Math.max(0,Math.min(maximum,window.scrollY))
      saveTourPosition(tourAtScroll(top,maximum,layout.get()),top,maximum)
    }
    function rememberWhenHidden() {
      if(document.hidden) remember()
    }
    window.addEventListener('pagehide',remember)
    document.addEventListener('visibilitychange',rememberWhenHidden)
    return ()=>{
      window.removeEventListener('pagehide',remember)
      document.removeEventListener('visibilitychange',rememberWhenHidden)
    }
  },[layout])
  useEffect(()=>{
    if(castleReady===null) return
    const frame=requestAnimationFrame(()=>{
      delete document.documentElement.dataset.tourRestoring
    })
    return ()=>cancelAnimationFrame(frame)
  },[castleReady])

  // Each half-cycle shifts weight to the other foot. Stop when scroll stops.
  const camera = useTransform(progress, t => {
    const approach = range(t,0,.045) * (1-range(t,.31,.35))
    const crossing = range(t,.49,.53) * (1-range(t,.59,.625))
    const climb = range(t,.635,.675) * (1-range(t,.83,.875))
    const weight = move * (approach + crossing + (mobile ? 0 : climb))
    const phase = t*Math.PI*22
    const sway = Math.sin(phase)*weight
    const bob = (Math.cos(phase*2-.4)+.13*Math.sin(phase*4))*weight
    return 'translate3d('+sway*5+'px,'+bob*4+'px,0) rotateZ('+sway*.28+'deg) scale('+(1+weight*.025)+')'
  })
  const hint = useTransform(progress,t=>1-range(t,0,.09))
  // Stop at the threshold while the leaves swing. Travel resumes after they open.
  const angle = useTransform(progress,t=>move*range(t,.405,.54)*79+'deg')
  const shade = useTransform(progress,t=>move*range(t,.405,.54)*.58)
  const walk = useTransform(progress,t=>move*(.045*range(t,.305,.405)+.885*range(t,.55,.69)))
  const doors = useTransform(progress,t=>1-(reduced ? range(t,.405,.54) : range(t,.67,.69)))
  // Hold the wide hall view until the camera clears the entrance.
  const stairs = useTransform(progress,t=>range(t,.635,.875))
  const hallCamera = useTransform(progress,t=>{
    const climb = range(t,.635,.875)
    const tilt = move*3.5*Math.sin(Math.PI*climb)
    return 'translate3d(0,'+(3.68*climb)+'%,'+(-333*(1-climb))+'px) rotateX('+tilt+'deg) scale(.92)'
  })
  // The doors occlude the populated frame until their leaves swing open.
  const aboutOpacity = useTransform(tour,t=>1-range(t,.46,.483))
  const mobileAboutOpacity = useTransform(tour,t=>range(t,.178,.202)*(1-range(t,.46,.483)))

  return <div className={light ? 'day' : ''}>
  <main>
    {legacy && <motion.div className="camera absolute inset-0" style={{transform:camera}}>
      <motion.div className="hall" style={{transform:mobile?'translateY(3.68%) scale(.92)':hallCamera,'--climb':mobile?1:stairs}}>
        <img className="frame" src="/about-frame-bg.jpg" alt="" />
        {!mobile && <About active={active} opacity={aboutOpacity} goTo={goTo}/>}
        {[18,22,78,82].map((left,index)=>
          <span aria-hidden="true" className="candle" key={left}
            style={{left:left+'%',top:[39,32,34,41][index]+'%',animationDelay:-index*1.3+'s'}}/>
        )}
        {Array.from({length:40}, (_,i) => <i key={i} style={{
          left: (i*37%101)+'%', top: (i*57%97)+'%',
          animationDelay: -i*.73+'s', animationDuration: 5+i%6+'s'
        }}/>)}
      </motion.div>
      <motion.div className="entry-fallback absolute inset-0 pointer-events-none" style={{'--walk':walk,'--angle':angle,'--shade':shade,'--doors':doors}}>
        <Doorway/>
      </motion.div>
    </motion.div>}
    {legacy && mobile && <div className="mobile-about-fallback"><About active={mobileAboutActive} opacity={mobileAboutOpacity} mobile goTo={goTo}/></div>}
    <Approach progress={castleProgress} reduced={reduced} light={light} activeCredential={activeCredential}
      mailRequest={mailRequest} onReady={setCastleReady}
      classroom={<PotionClassroom tour={skillsTour} reduced={reduced} active={castleBrew}
        goTo={t=>goTo(fromSkillsProgress(t))} headingId="castle-potions-title"/>}>
      <About active={active} opacity={aboutOpacity} mobile={mobile} projected goTo={goTo}/>
    </Approach>
    <motion.button style={{opacity:hint}} inert={!enter} className="hint" onClick={()=>goTo(mobile?ABOUT_STOP:.415)}>
      Scroll to Enter
      <svg width="20" height="24" viewBox="0 0 20 24"><path d="M10 2v19m-6-6 6 6 6-6"/></svg>
    </motion.button>
    {legacy && <motion.div className="absolute inset-0" style={{ display: skillsDisplay }}>
      <SkillsCorridor tour={skillsTour} reduced={reduced} goTo={t => goTo(fromSkillsProgress(t))}/>
    </motion.div>}
    <ProjectStore tour={tour} reduced={reduced} goTo={goTo} legacy={legacy}/>
    <ExperienceRoom tour={tour} reduced={reduced} goTo={goTo} legacy={legacy}/>
    <OwlTour tour={tour} reduced={reduced} goTo={goTo} activeCredential={activeCredential}
      castleReady={castleReady} mailRequest={mailRequest}/>
  </main>
    <div ref={mobileTrack} className="mobile-tour-track">
      <div className="mobile-tour-lead" aria-hidden="true"/>
      <div className="mobile-about-pause" aria-hidden="true"/>
      <div className="mobile-tour-tail" aria-hidden="true"/>
    </div>
    <button className='theme' aria-label={light?'Switch to dark mode':'Switch to light mode'} onClick={()=>toggle(!light)}>
      <svg width="21" height="21" viewBox="0 0 24 24">{light ?
        <path d="M21 14A9.5 9.5 0 0 1 10 3 9.5 9.5 0 1 0 21 14Z"/> :
        <><circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></>}</svg>
    </button>
  </div>
}











