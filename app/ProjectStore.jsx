import { motion, useMotionValueEvent, useTransform } from 'framer-motion'
import { useState } from 'react'
import { ease } from './potion-timeline'
import { CORRIDOR_RETURN, EXPERIENCE_START, PROJECTS_START, PROJECT_STORE, PROJECT_EXIT, projectTaps, projects } from './project-timeline'
import ScrollFilm from './ScrollFilm'
import TourDoor from './TourDoor'
import './project-store.css'

const corridor = '/images/castle-landing-wide.jpg'
const doorway = '/images/project-store-door.jpg'
const store = '/images/project-store.jpg'

const doorAppear = .760
const openFinish = .779
const crossFinish = .797
const retreat = .937

const doorwayShape = {
  opening: 'M489 251 C428 286 355 351 340 429 L336 904 642 918 633 431 C620 351 551 281 489 251Z',
  left: 'M489 251 C428 286 355 351 340 429 L336 904 492 910Z',
  right: 'M489 251 C551 281 620 351 633 431 L642 918 492 910Z',
  hinges: [33.8, 63.8],
}

const returnDoorway = '/images/projects-return-start.jpg'
const returnDoorwayShape = {
  opening: 'M489 197 C430 218 380 290 362 397 L361 913 610 914 607 397 C596 298 546 223 489 197Z',
  left: 'M489 197 C430 218 380 290 362 397 L361 913 489 914Z',
  right: 'M489 197 C546 223 596 298 607 397 L610 914 489 914Z',
  hinges: [36.1, 60.9],
}

function activeProject(progress) {
  return projectTaps.findLastIndex(tap => progress >= tap)
}

function castProgress(progress) {
  const target = projectTaps.find(tap => progress >= tap - .015 && progress <= tap + .005)
  return target ? (progress - target + .015) / .015 : 0
}

const branches = [
  'M190 59 L173 26 L192 8 L152 -21 L141 -53 L104 -66 L110 -99 L76 -134',
  'M152 -21 L120 -19 L101 -36 L54 -37 L32 -61 L-12 -57 L-42 -80',
  'M104 -66 L61 -84 L46 -111 L8 -125 L-17 -151',
  'M190 59 L214 29 L208 6 L251 -8 L273 -43 L316 -49 L328 -82 L373 -107',
  'M251 -8 L288 -2 L311 -23 L347 -14 L373 -32 L423 -26',
  'M316 -49 L350 -56 L363 -76 L408 -78 L425 -104 L471 -111',
  'M190 59 L149 62 L133 89 L98 82 L76 115 L33 111 L-5 142',
  'M133 89 L111 121 L118 151 L92 171',
  'M190 59 L232 69 L247 101 L296 91 L318 121 L354 122 L380 152',
]

function Wand({ tour, reduced }) {
  const cast = useTransform(tour, castProgress)
  const loop = useTransform(cast, t => Math.min(1, t / .78))
  const shown = useTransform(cast, t => t ? 1 - ease(t, 1.04, 1.26) : 0)
  const glow = useTransform(cast, t => ease(t, .95, 1) * (1 - ease(t, 1.08, 1.31)))
  const strike = useTransform(cast, t => ease(t, .94, 1.045))
  const trail = useTransform(loop, t => reduced ? 0 : t)
  const x = useTransform(cast, t => reduced ? 0 : 66 * Math.sin(Math.PI * 2 * Math.min(1, t / .78)))
  const y = useTransform(cast, t => {
    if (reduced) return 0
    const circle = 49 * (1 - Math.cos(Math.PI * 2 * Math.min(1, t / .78)))
    return circle + 24 * Math.sin(Math.PI * ease(t, .78, 1.16))
  })
  const rotation = useTransform(loop, t => reduced ? 0 : 18 * Math.sin(t * Math.PI * 2))
  return <motion.svg className="project-wand" aria-hidden="true" viewBox="0 0 420 275" style={{ opacity: shown }}>
    <defs>
      <linearGradient id="project-wand-grain" x2="1" y2="1">
        <stop stopColor="#2a130c" />
        <stop offset=".42" stopColor="#966742" />
        <stop offset=".64" stopColor="#4f2614" />
        <stop offset="1" stopColor="#211009" />
      </linearGradient>
      <radialGradient id="project-tap-light">
        <stop stopColor="#fff9db" />
        <stop offset=".25" stopColor="#ffda72" stopOpacity=".9" />
        <stop offset="1" stopColor="#e88718" stopOpacity="0" />
      </radialGradient>
    </defs>
    <motion.path className="project-wand-trail" d="M190 36 A66 49 0 1 1 189.9 36" style={{ pathLength: trail }} />
    <motion.g className="project-wand-body" style={{ x, y, rotate: rotation, originX: '190px', originY: '36px' }}>
      <path d="M189 36 Q248 86 324 170 L388 245 Q388 254 375 260 L312 187 Q250 104 189 36Z" fill="url(#project-wand-grain)" stroke="#311508" strokeWidth="2"/>
      <path d="M195 42 Q283 143 369 233 M308 166L325 166 M318 183L337 179 M332 201L349 193 M346 219L363 210 M360 237L377 226 M370 249L384 240"
        fill="none" stroke="#cd9d62" strokeOpacity=".64" strokeWidth="2"/>
      <circle cx="190" cy="36" r="5" fill="#fff1a4" />
    </motion.g>
    <motion.g className="project-thunder" style={{ opacity: glow }}>
      <circle cx="190" cy="58" r="88" fill="url(#project-tap-light)" />
      {branches.map((d, index) => <motion.path key={d} d={d} fill="none" stroke="#fff5c9"
        strokeWidth={index === 0 || index === 3 ? 3 : 1.6} style={{ pathLength: strike }} />)}
    </motion.g>
  </motion.svg>
}

function ProjectCard({ project, index, reduced }) {
  return <motion.article className={`project-card${project.image ? '' : ' project-card-text'}`}
    aria-label={`Project ${index + 1} of ${projects.length}`}
    initial={reduced ? false : { rotateY:-23, x:32, z:-50 }}
    animate={{ rotateY:0, x:0, z:0 }}
    transition={{ type:'spring', stiffness:160, damping:23 }}>
    {project.image && <div className="project-preview"><img src={project.image} alt={`${project.title} preview`} /></div>}
    <div className="project-copy">
      <h3>{project.title}</h3>
      <p>{project.description}</p>
      <h4>Engineering Highlights</h4>
      <ul className="project-highlights">{project.highlights.map(highlight => <li key={highlight}>{highlight}</li>)}</ul>
      <ul className="project-tags" aria-label="Tech Stack">{project.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>
      <div className="project-links">
        {project.demo && <a className="project-demo" href={project.demo} target="_blank" rel="noreferrer">Live Demo ↗</a>}
        <a href={project.repo} target="_blank" rel="noreferrer">View GitHub repository ↗</a>
      </div>
    </div>
  </motion.article>
}

function ProjectCarousel({ index, tour, reduced }) {
  const sweep = useTransform(tour, t => {
    if (reduced) return 'none'
    const cast = castProgress(t)
    const wind = ease(cast, .28, 1) * (1 - ease(cast, 1, 1.25))
    return `rotateY(${-13 * wind}deg)`
  })
  return <div className="project-display">
    <motion.div className="project-carousel" style={{ transform: sweep }}>
      {['left','right'].map((side, offset) => {
        const upcoming = index < 0 ? undefined : projects[index + (offset ? 1 : 2)]
        if (!upcoming) return null
        return <div className={`project-wing project-wing-${side}`} key={side} aria-hidden="true">
          {upcoming.image && <img src={upcoming.image} alt="" />}
          <span>{upcoming.title}</span>
        </div>
      })}
      <div className="project-center" aria-live="polite" aria-atomic="true">
        {index < 0 ? <p className="project-empty">Cast the first spell to reveal a project</p> :
          <ProjectCard key={projects[index].title} project={projects[index]} index={index} reduced={reduced} />}
      </div>
    </motion.div>
  </div>
}

export default function ProjectStore({ tour, reduced, goTo, legacy }) {
  const [index, setIndex] = useState(() => activeProject(tour.get()))
  const [inside, setInside] = useState(false)
  const [returning, setReturning] = useState(() => tour.get() >= retreat)
  useMotionValueEvent(tour, 'change', t => {
    setIndex(activeProject(t))
    setInside(t >= PROJECT_STORE && t < retreat)
    setReturning(t >= retreat)
  })
  const display = useTransform(tour, t => t >= PROJECTS_START && t < EXPERIENCE_START ? 'block' : 'none')
  const threshold = useTransform(tour, t => t >= doorAppear && t < PROJECT_EXIT)
  const roomVisibility = useTransform(threshold, x => x ? 'visible' : 'hidden')
  const approachDisplay = useTransform(tour, t => t < doorAppear ? 'block' : 'none')
  const approachTime = useTransform(tour, t => 6.25 * Math.min(1, Math.max(0, (t - PROJECTS_START) / (doorAppear - PROJECTS_START))))
  const landing = useTransform(tour, t => t >= PROJECT_EXIT ? 'visible' : 'hidden')
  const returnTime = useTransform(tour, [PROJECT_EXIT, CORRIDOR_RETURN], [0, 6.25])
  const returnCoverage = useTransform(returnTime, time => 1 - ease(time, 5.1, 6.25))
  const crossing = useTransform(tour, t => ease(t, .779, crossFinish) * (1 - ease(t, retreat, .958)))
  const gate = useTransform([threshold, crossing], ([visible, t]) => visible && t < (reduced ? .5 : .997) ? 'block' : 'none')
  const angle = useTransform(tour, t => {
    const amount = ease(t, .764, openFinish) * (1 - ease(t, .958, .967))
    return reduced ? (amount > .5 ? 82 : 0) : amount * 82
  })
  const depth = useTransform(crossing, walk => reduced ? 0 : 1335 * walk)
  const roomDepth = useTransform(crossing, t => reduced ? 'none' : `translateZ(${-118 + 118 * t}px)`)
  const next = index + 1
  return <motion.div className="project-tour" style={{ display }}>
    {legacy && <>
    <motion.div className="project-approach" style={{ display: approachDisplay }}>
      <ScrollFilm time={approachTime} source="/images/skills-to-projects.mp4"
        poster="/images/skills-landing-door.jpg" alt="Turning right from Skills to the adjacent Projects door" reduced={reduced} />
    </motion.div>
    <motion.div className="project-landing" style={{ visibility: landing, '--return-coverage': returnCoverage }}>
      {reduced ? <img src={corridor} alt="Wide view of the Upper Castle Corridor" /> :
        <div className="project-return-shot">
          <ScrollFilm time={returnTime} source="/images/projects-corridor-return.mp4"
            poster={returnDoorway} alt="Backing away from Projects and turning toward the Upper Castle Corridor" />
        </div>}
    </motion.div>
    <motion.div className="project-interior" style={{ visibility: roomVisibility, transform: roomDepth }}>
      <img src={store} alt="Candlelit Gothic project showroom" />
    </motion.div>
    <motion.div className="project-threshold" style={{ display: gate }}>
      <TourDoor id="projects" image={returning ? returnDoorway : doorway} label="II · Projects doorway"
        shape={returning ? returnDoorwayShape : doorwayShape} angle={angle} depth={depth} />
    </motion.div>
    </>}
    {inside && <section className="project-store" aria-labelledby="project-store-heading">
      <header><h2 id="project-store-heading">The Room of Requirement</h2><p>Featured Projects</p></header>
      <div className="project-candles" aria-hidden="true">
        {[12,20,29,71,80,88].map((left, i) => <i key={left} style={{
          left:left+'%', top:(i%3*7+13)+'%', animationDelay:(-i*.73)+'s',
        }} />)}
      </div>
      <ProjectCarousel index={index} tour={tour} reduced={reduced} />
      <Wand tour={tour} reduced={reduced} />
      <nav className="project-controls" aria-label="Project tour">
        <span>{index < 0 ? 'Ready to cast' : `Project ${index + 1} of ${projects.length}`}</span>
        <button type="button" onClick={() => next < projects.length ? goTo(projectTaps[next] + .002) : goTo(CORRIDOR_RETURN + .002, 4.2)}>
          {index < 0 ? 'Cast the first spell' : next < projects.length ? 'Reveal next project' : 'Exit to the corridor'}
        </button>
      </nav>
    </section>}
  </motion.div>
}
