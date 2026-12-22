'use client'

import { useState } from 'react'
import LibraryTour from './LibraryTour'
import OuterArch from './OuterArch'
import { motion, useScroll, useTransform, useSpring, useReducedMotion, useMotionValueEvent } from 'framer-motion'

function Artwork({ name }) {
  return ['dark', 'light'].map(mode => (
    <img key={mode} className={mode} src={`/${name}-${mode}.jpg`}
      alt="" draggable="false" fetchPriority={name === 'castle-hero' && mode === 'dark' ? 'high' : 'auto'} />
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

const projects = [
  ['AWS FinOps Accelerator', 'Cloud cost analysis across 10K+ billing records.'],
  ['Medical Research Paper Summarizer Bot', 'A bot that turns medical research papers into short summaries.'],
  ['Multilingual Police Assistance Tool', 'AI-powered police assistance in 12+ Indian languages.'],
  ['Full-Stack Lost & Found Community Portal', 'A community web application for reporting lost and found items.']
]

function goTo(fraction, reduced) {
  window.scrollTo({top:(document.documentElement.scrollHeight-innerHeight)*fraction,behavior:reduced?"instant":"smooth"})
}

function About({ active, opacity }) {
  const [deeper, setDeeper] = useState(false)
  const reduced = useReducedMotion()
  function changeView(event, next) {
    const frame = event.currentTarget.closest('section')
    frame.scrollTop = 0
    frame.focus({ preventScroll:true })
    setDeeper(next)
  }
  return <motion.section style={{opacity}} className="about" tabIndex={-1} aria-labelledby="chapter" inert={!active}>
    {deeper ? <div className="projects">
      <span className="eyebrow">Portfolio</span>
      <h2 id="chapter">Selected Projects</h2>
      <ol>{projects.map(([name, description]) =>
        <li key={name}><h3>{name}</h3><p>{description}</p></li>
      )}</ol>
      <button onClick={e=>changeView(e,false)}>Back to About Me</button>
    </div> : <div className="columns">
      <article>
        <span className="eyebrow">About Me</span>
        <h2 id="chapter">The Mind Behind the Magic</h2>
        <h3>Jnana Nagavalli Siva Srividya Sripathi</h3>
        <p>I'm a final-year Computer Science and Engineering student specializing in <strong>Cloud Computing at SRM University AP</strong>, with a strong interest in Cloud Technologies, Machine Learning, and Full-Stack Development. I enjoy building applications, exploring new technologies, and finding practical solutions to real-world problems.</p>
        <p>Through my projects, internships, and research, I've gained experience in cloud-based applications, backend development, multilingual NLP, and AI/ML solutions. I'm always eager to learn, experiment, and grow as an engineer while building <strong>intelligent, scalable, and impactful solutions.</strong></p>
        <h4 className="eyebrow">Technologies I work with</h4>
        <ul className="flex flex-wrap gap-1.5">
          {['Cloud & DevOps','Machine Learning','Python','Java','C++','JavaScript','React','Node.js','AWS','MySQL','MongoDB','Data Analytics'].map(tech=><li key={tech}>{tech}</li>)}
        </ul>
        <nav>
          <a href="/resume.pdf" download>Download Resume <svg width="15" height="15" viewBox="0 0 20 20"><path d="M10 2v11m-5-5 5 5 5-5M3 13v4h14v-4"/></svg></a>
          <button onClick={()=>window.scrollTo({top:0,behavior:reduced?'instant':'smooth'})}>Back to the entrance</button>
          <button onClick={e=>changeView(e,true)}>Selected projects</button>
          <button onClick={()=>goTo(.565,reduced)}>Continue deeper</button>
        </nav>
      </article>
      <div className="portrait-slot"><div className="portrait"><img src="/sri.jpeg" alt="Srividya Sripathi"/></div></div>
      <ul className="stats grid grid-cols-2" aria-label="Highlights">
        {highlights.map(([value,label,detail])=>
          <li key={label} className="border border-amber-400/25">
            <strong>{value}</strong><h4>{label}</h4><span>{detail}</span>
          </li>
        )}
      </ul>
    </div>}
  </motion.section>
}

function range(t, a, b) {
  const f = Math.min(1, Math.max(0, (t-a)/(b-a)))
  return f*f*(3-2*f)
}

export default function Portfolio() {
  const [light, toggle] = useState(false)
  const [active, setActive] = useState(false)
  const [enter, setEnter] = useState(true)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll()
  const smooth = useSpring(scrollYProgress, { stiffness: 105, damping: 21, mass: 1, restDelta: .00005 })
  const tour = reduced ? scrollYProgress : smooth
  const progress = useTransform(tour,[0,.40],[0,1])
  const move = reduced ? 0 : 1
  useMotionValueEvent(tour, 'change', t => {
    setActive(t >= .39 && t < .46)
    setEnter(t < .036)
  })

  // Each half-cycle shifts weight to the other foot. Stop when scroll stops.
  const camera = useTransform(progress, t => {
    const approach = range(t,.12,.17) * (1-range(t,.33,.39))
    const climb = range(t,.54,.60) * (1-range(t,.82,.875))
    const weight = move * (approach + climb)
    const phase = (t-.14)*Math.PI*19
    const sway = Math.sin(phase)*weight
    const bob = Math.cos(phase*2)*weight
    return 'translate3d('+sway*5+'px,'+bob*4+'px,0) rotateZ('+sway*.42+'deg) scale('+(1+weight*.035)+')'
  })
  const flight = useTransform(progress, t => {
    const descent = range(t,0,.18)*move
    return 'translate3d(0,'+(-20*descent)+'%, '+(860*descent)+'px) rotateX('+(-5*descent*(1-descent)*4)+'deg) scale('+(1+.18*descent)+')'
  })
  const castle = useTransform(progress,t=>1-range(t,.10,.18))
  const hint = useTransform(progress,t=>1-range(t,0,.09))
  const arch = useTransform(progress,t=>'translateZ('+(move*range(t,.205,.37)*990)+'px)')
  const archOpacity = useTransform(progress,t=>1-range(t,.325,.37))
  // Stop at the threshold while the leaves swing. Travel resumes after they open.
  const angle = useTransform(progress,t=>move*range(t,.405,.54)*79+'deg')
  const shade = useTransform(progress,t=>move*range(t,.405,.54)*.58)
  const walk = useTransform(progress,t=>move*(.16*range(t,.205,.39)+.77*range(t,.55,.69)))
  const doors = useTransform(progress,t=>1-(reduced ? range(t,.405,.54) : range(t,.67,.69)))
  // At .72 the image spans the viewport. Pause here after clearing the jambs.
  const stairs = useTransform(progress,t=>range(t,.715,.875))
  const hallCamera = useTransform(progress,t=>{
    const climb = range(t,.715,.875)
    const tilt = move*3.5*Math.sin(Math.PI*climb)
    return 'translateY('+(3.68*climb)+'%) rotateX('+tilt+'deg) scale('+(.72+.20*climb)+')'
  })
  const reveal = useTransform(tour,t=>range(t,.352,.392)*(1-range(t,.46,.483)))

  return <main className={light ? 'day' : ''}>
    <motion.div className="camera absolute inset-0" style={{transform:camera}}>
      <motion.div className="hall" style={{transform:hallCamera,'--climb':stairs}}>
        <img className="frame" src="/about-frame-bg.jpg" alt="" />
        <About active={active} opacity={reveal}/>
        {[18,22,78,82].map((left,index)=>
          <span aria-hidden="true" className="candle" key={left}
            style={{left:left+'%',top:[39,32,34,41][index]+'%',animationDelay:-index*1.3+'s'}}/>
        )}
        {Array.from({length:40}, (_,i) => <i key={i} style={{
          left: (i*37%101)+'%', top: (i*57%97)+'%',
          animationDelay: -i*.73+'s', animationDuration: 5+i%6+'s'
        }}/>)}
      </motion.div>
      <motion.div className="absolute inset-0 pointer-events-none" style={{'--walk':walk,'--angle':angle,'--shade':shade,'--doors':doors}}>
        <Doorway/>
      </motion.div>
      <motion.div className="outer-arch absolute inset-0 pointer-events-none" style={{transform:arch,opacity:archOpacity}}>
        <OuterArch/>
      </motion.div>
    </motion.div>
    <motion.div className="castle" role="img" aria-label="Jnana Nagavalli Siva Srividya Sripathi" style={{opacity:castle,transform:flight}}>
      <div className="castle-art"><Artwork name="castle-hero"/></div>
    </motion.div>
    <motion.button style={{opacity:hint}} inert={!enter} className="hint" onClick={()=>goTo(.415,reduced)}>
      Scroll to Enter
      <svg width="20" height="24" viewBox="0 0 20 24"><path d="M10 2v19m-6-6 6 6 6-6"/></svg>
    </motion.button>
    <LibraryTour tour={tour} reduced={reduced}/>
    <button className='theme' aria-label={light?'Switch to dark mode':'Switch to light mode'} onClick={()=>toggle(!light)}>
      <svg width="21" height="21" viewBox="0 0 24 24">{light ?
        <path d="M21 14A9.5 9.5 0 0 1 10 3 9.5 9.5 0 1 0 21 14Z"/> :
        <><circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></>}</svg>
    </button>
  </main>
}







