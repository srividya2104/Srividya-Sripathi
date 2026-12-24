import { useState } from 'react'
import { motion, useMotionValueEvent, useTransform } from 'framer-motion'
import { ease } from './potion-timeline'
import { EXPERIENCE_START, TOUR_LENGTH } from './project-timeline'
import ScrollFilm from './ScrollFilm'
import TourDoor from './TourDoor'
import './experience-room.css'

const corridor = '/images/castle-landing-wide.jpg'
const doorway = '/images/experience-door.jpg'
const room = '/images/experience-scriptorium.jpg'
const certifications = '/images/certifications-approach.jpg'

const arrive = 1.116
const stepInside = 1.137
const roomStop = 1.165
const leave = 1.235
const close = 1.270
const turn = 1.285

// The stained-glass fanlight stays in the arch above the moving wooden leaves.
const doorwayShape = {
  opening: 'M407 433 L700 433 701 963 405 963Z',
  left: 'M407 433 L555 433 555 962 405 962Z',
  right: 'M555 433 L700 433 701 963 555 962Z',
  hinges: [40.6, 70],
}

const roles = [
  {
    title: 'Full-Stack Web Development Intern',
    organization: 'Edunet Foundation / IBM SkillsBuild',
    date: '23 June – 4 August 2025',
    highlights: [
      'Built the backend for the Lost & Found Community Portal, supporting 500+ active users.',
      'Developed 5+ REST APIs using Node.js, Express.js, and MongoDB.',
      'Integrated location APIs and image uploads, cutting report processing time by 30%.',
    ],
  },
  {
    title: 'AI Research Assistant',
    organization: 'BHASHINI Multilingual Police Assistance Tool',
    date: 'June – July 2025',
    highlights: [
      'Explored BHASHINI APIs for communication across 12+ Indian languages.',
      'Documented speech-to-text and language-processing workflows in 5+ presentations and reports.',
      'Evaluated three NLP models and reported 95% translation accuracy in the project evaluation.',
    ],
  },
]

function Quill() {
  return <svg className="experience-quill" viewBox="0 0 228 205" aria-hidden="true">
    <defs>
      <linearGradient id="quill-feather" x1="0" y1="1" x2="1" y2="0" gradientUnits="objectBoundingBox">
        <stop stopColor="#965626" /><stop offset=".47" stopColor="#f3c878" />
        <stop offset=".72" stopColor="#fff0be" /><stop offset="1" stopColor="#ba7839" />
      </linearGradient>
      <linearGradient id="quill-glass">
        <stop stopColor="#7fb8bc" stopOpacity=".47" /><stop offset=".5" stopColor="#19293e" />
        <stop offset="1" stopColor="#9ad0cb" stopOpacity=".7" />
      </linearGradient>
    </defs>
    <g className="experience-feather">
      <path d="M59 148 C65 132 69 112 76 100 C69 100 71 83 85 66 L91 70
        C87 65 95 50 107 43 L112 47 C111 41 128 26 156 20
        C151 38 141 54 133 60 L123 61 L130 64 C124 75 117 83 105 89
        L94 90 L100 94 C92 107 83 110 76 111 Q69 129 63 149Z"
        fill="url(#quill-feather)" stroke="#fbdfa4" />
      <path d="M58 151 Q82 94 147 27 M76 108L78 92M85 94L87 75M97 80L102 57M109 66L118 43M76 109L92 104M85 95L103 90M99 80L116 76M112 65L130 60"
        stroke="#583119" strokeWidth="1.4" opacity=".75" fill="none" strokeLinecap="round" />
      <circle cx="58" cy="151" r="2.5" fill="#ffeab1" />
    </g>
    <g className="experience-inkwell">
      <path d="M142 135v10l-16 12q-5 14 1 22 22 12 49 3 9-7 5-24l-16-13v-10z"
        fill="url(#quill-glass)" stroke="#a5d4d4" strokeWidth="1.4" />
      <path d="M128 163q25 7 51-2v13q-21 13-50 3z" fill="#17253d" />
      <path d="M142 140h23m-33 18-3 13m43-13 4 9" stroke="#dcf0df" opacity=".7" fill="none" strokeLinecap="round" />
      <ellipse cx="153.5" cy="135" rx="13.5" ry="4" fill="#22273c" stroke="#d2efde" />
      <ellipse cx="153.5" cy="138" rx="9" ry="2.5" fill="#e8bc66" opacity=".7" />
    </g>
    {[0,1,2,3,4,5,6,7,8].map((spark) => <circle className="experience-ink-spark" key={spark}
      style={{ '--spark-x': `${(spark % 5 - 2) * 13}px`, animationDelay: `${spark * -.31}s` }}
      cx={60 + (spark % 4) * 4} cy={154 - (spark % 3) * 4} r={spark % 3 === 0 ? 2.25 : 1.35}
      fill={spark % 2 ? '#ffd57e' : '#fff5c8'} />)}
  </svg>
}

function Parchment({ goTo }) {
  return <section className="experience-content" aria-labelledby="experience-heading">
    <h2 id="experience-heading">Experience</h2>
    <Quill />
    <div className="experience-parchment">
      {roles.map(role => <article key={role.title}>
        <header>
          <h3>{role.title}</h3>
          <p className="experience-organization">{role.organization}</p>
          <p className="experience-date">{role.date}</p>
        </header>
        <ul>{role.highlights.map(highlight => <li key={highlight}>{highlight}</li>)}</ul>
      </article>)}
    </div>
    <button type="button" onClick={() => goTo(TOUR_LENGTH, 4.5)}>Continue to Certifications <span aria-hidden="true">↓</span></button>
  </section>
}

export default function ExperienceRoom({ tour, reduced, goTo }) {
  const [reading, setReading] = useState(() => tour.get() >= roomStop && tour.get() < leave)
  useMotionValueEvent(tour, 'change', value => setReading(value >= roomStop && value < leave))

  const visible = useTransform(tour, t => t >= EXPERIENCE_START ? 'block' : 'none')
  const approach = useTransform(tour, t => t < arrive ? 'visible' : 'hidden')
  const approachTime = useTransform(tour, [EXPERIENCE_START + .004, arrive], [0, 6.25])
  const portraitCoverage = useTransform(approachTime, t => ease(t, 0, 1.8))
  const returnView = useTransform(tour, t => t >= turn ? 'visible' : 'hidden')
  const returnTime = useTransform(tour, [turn, TOUR_LENGTH], [0, 6.25])
  const certificationLabel = useTransform(returnTime, t => t > 5.8 ? 'visible' : 'hidden')
  const inside = useTransform(tour, t => t >= arrive && t < turn ? 'visible' : 'hidden')
  const crossing = useTransform(tour, t => ease(t, stepInside, roomStop) * (1 - ease(t, leave, close)))
  const gate = useTransform([tour, crossing], ([t, walk]) =>
    t >= arrive && t < turn && walk < (reduced ? .5 : .997) ? 'block' : 'none')
  const angle = useTransform(tour, t => {
    const amount = ease(t, arrive + .004, stepInside) * (1 - ease(t, close + .002, turn - .001))
    return reduced ? (amount > .5 ? 81 : 0) : amount * 81
  })
  const depth = useTransform(crossing, walk => reduced ? 0 : 1370 * walk)
  const roomDepth = useTransform(crossing, walk => reduced ? 'none' : `translateZ(${-105 + 105 * walk}px)`)

  return <motion.div className="experience-tour" style={{ display: visible }}>
    <motion.div className="experience-shot experience-approach" style={{
      visibility: approach, '--approach-coverage': portraitCoverage,
    }}>
      <div className="experience-approach-film">
        <ScrollFilm time={approachTime} source="/images/experience-approach.mp4" poster={corridor}
          alt="From the Upper Castle Corridor, turn right toward Experience" reduced={reduced} />
      </div>
    </motion.div>
    <motion.div className="experience-shot" style={{ visibility: returnView }}>
      {reduced ? <img src={certifications} alt="IV · Certifications doorway" /> :
        <ScrollFilm time={returnTime} source="/images/experience-to-certifications.mp4" poster={doorway}
          alt="Turn left from Experience toward the Certifications doors" />}
    </motion.div>
    <motion.div className="experience-interior" style={{ visibility: inside, transform: roomDepth }}>
      <img src={room} alt="Candlelit scriptorium and writing desk" />
    </motion.div>
    <motion.div className="experience-gate" style={{ display: gate }}>
      <TourDoor id="experience" image={doorway} label="III · Experience doorway"
        shape={doorwayShape} angle={angle} depth={depth} />
    </motion.div>
    {reading && <Parchment goTo={goTo} />}
    <motion.h2 className="skills-corridor-title" style={{ visibility: certificationLabel }}>IV · Certifications</motion.h2>
  </motion.div>
}
