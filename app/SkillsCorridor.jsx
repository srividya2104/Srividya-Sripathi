import { motion, useMotionValueEvent, useTransform } from 'framer-motion'
import { useState } from 'react'
import PotionClassroom from './PotionClassroom'
import ScrollFilm from './ScrollFilm'
import { brewPosition, ease } from './potion-timeline'
import './skills-corridor.css'

const wideLandingArtwork = '/images/castle-landing-wide.jpg'
const doorwayArtwork = '/images/skills-landing-door.jpg'
const walkStart = .483
const movieStart = .513
const doorArrival = .667
const returnToLanding = .979
const walkDuration = 6.25

const isAtDoor = progress => progress >= doorArrival

function walkTime(progress) {
  return walkDuration * Math.max(0, Math.min(1, (progress - movieStart) / (doorArrival - movieStart)))
}

// Trace the wood in the final camera frame, including the angled stone sill.
const leftCrown = 'M633 167 C560 189 482 251 469 315'
const rightCrown = 'M633 167 C712 184 801 237 814 302'
const leftLeaf = leftCrown + 'L464 630 633 637Z'
const rightLeaf = rightCrown + 'L821 644 633 637Z'
const archway = leftCrown + 'L464 630 821 644 814 302 C801 237 712 184 633 167Z'

function SkillsDoor({ angle, depth }) {
  const cutout = useTransform(angle, value => value > 0 ? 'url(#skills-wall)' : 'none')
  const leafVisibility = useTransform(angle, value => value > 0 ? 'visible' : 'hidden')
  const wallVisibility = useTransform(depth, value => value >= 1200 ? 'hidden' : 'visible')

  return <>
    <svg className="skills-masks" width="0" height="0" aria-hidden="true">
      <defs>
        {[
          ['skills-wall', 'M0 0H1280V720H0Z ' + archway],
          ['skills-leaf-left', leftLeaf],
          ['skills-leaf-right', rightLeaf],
        ].map(([id, path]) => <clipPath key={id} id={id} clipPathUnits="objectBoundingBox">
          <path d={path} clipRule="evenodd" transform="scale(0.00078125 0.001388889)" />
        </clipPath>)}
      </defs>
    </svg>
    <motion.div className="skills-door-sheet" style={{ z: depth }}>
      {['left', 'right'].map(side => <motion.img key={side} className={`skills-leaf skills-leaf-${side}`}
        src={doorwayArtwork} alt="" draggable="false"
        style={{ '--hinge-angle': angle, visibility: leafVisibility }} />)}
      <motion.img className="skills-wall-art" src={doorwayArtwork} alt="I · Skills, Gothic doorway"
        style={{ clipPath: cutout, visibility: wallVisibility }} />
    </motion.div>
  </>
}

// Isolate the blue highlights so the stone and furniture retain their color.
function CauldronLight({ active }) {
  return <svg className="skills-masks" width="0" height="0" aria-hidden="true">
    <filter id="cauldron-tint" colorInterpolationFilters="sRGB">
      <feColorMatrix in="SourceGraphic" result="blueLight"
        values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -3.5 -1 4.5 0 -.08"/>
      <feColorMatrix in="SourceGraphic" type="hueRotate" values={[0,66,-89,182][active]} result="tint"/>
      <feComposite in="tint" in2="blueLight" operator="in" result="coloredLight"/>
      <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="coloredLight"/></feMerge>
    </filter>
  </svg>
}

export default function SkillsCorridor({ tour, reduced, goTo }) {
  const [activePotion, setActivePotion] = useState(() => Math.floor(brewPosition(tour.get())))
  useMotionValueEvent(tour, 'change', t => setActivePotion(Math.floor(brewPosition(t))))
  const display = useTransform(tour, t => t < walkStart ? 'none' : 'block')
  const traverse = useTransform(tour, t => ease(t, .715, .760) * (1 - ease(t, .930, .965)))
  const landingVisibility = useTransform(tour, t => isAtDoor(t) ? 'hidden' : 'visible')
  const filmTime = useTransform(tour, walkTime)
  const portraitCoverage = useTransform(filmTime, time => ease(time, 0, 2.1))
  const portraitFraming = useTransform(filmTime, time => {
    const runner = 13 * ease(time, 0, 1.25) * (1 - ease(time, 2.25, 3.05))
    const turn = 40 * ease(time, 2.7, 3.7) * (1 - ease(time, 3.7, 4.65))
    return (50 + runner - turn) + '%'
  })
  const roomVisibility = useTransform(tour, t => isAtDoor(t) ? 'visible' : 'hidden')
  const gateDisplay = useTransform([tour, traverse], ([t, walk]) =>
    isAtDoor(t) && walk < (reduced ? .5 : .997) ? 'block' : 'none')
  const titleVisibility = useTransform(filmTime, time => time < 2.45 ? 'visible' : 'hidden')
  const opening = useTransform(tour, t => {
    const open = ease(t, .678, .715) * (1 - ease(t, .965, returnToLanding))
    return reduced ? (open > .5 ? 82 : 0) : open * 82
  })
  const depth = useTransform(traverse, walk => reduced ? 0 : 1368 * walk)
  const room = useTransform(traverse, t => reduced ? 'none' : `translateZ(${-135 + 135 * t}px)`)

  return <motion.div className="skills-corridor" style={{ display }}>
    <CauldronLight active={activePotion} />
    <div className="skills-perspective">
      <motion.div className="skills-classroom-view" style={{ transform: room, visibility: roomVisibility }}>
        <img className={activePotion ? 'cauldron-tinted' : undefined} src="/images/potions-classroom.jpg"
          alt="Candlelit Potions Classroom with a bronze cauldron" />
      </motion.div>
      <motion.div className="skills-hall-view" style={{
        visibility: landingVisibility, '--portrait-framing': portraitFraming, '--portrait-coverage': portraitCoverage,
      }}>
        {reduced ? <picture className="skills-landing-picture">
          <source media="(max-width:480px) and (orientation:portrait)" srcSet="/images/landing-portrait.jpg" />
          <img className="skills-wide-landing" src={wideLandingArtwork}
            alt="The Upper Castle Corridor" />
        </picture> :
          <div className="skills-walk-detail">
            <ScrollFilm time={filmTime} source="/images/skills-landing-walk.mp4" poster={wideLandingArtwork}
              alt="Walking up the Upper Castle Corridor landing and turning left toward Skills" reduced={reduced} />
          </div>}
      </motion.div>
      <motion.div className="skills-gateway-view" style={{ display: gateDisplay }}>
        <SkillsDoor angle={opening} depth={depth} />
      </motion.div>
    </div>
    <motion.h2 className="skills-corridor-title" style={{ visibility: titleVisibility }}>
      The Upper Castle Corridor
    </motion.h2>
    <PotionClassroom tour={tour} reduced={reduced} active={activePotion} goTo={goTo} />
  </motion.div>
}
