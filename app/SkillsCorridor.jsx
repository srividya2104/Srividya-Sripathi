import { motion, useMotionValueEvent, useTransform } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import PotionClassroom from './PotionClassroom'
import { brewPosition, ease } from './potion-timeline'
import './skills-corridor.css'

const landingArtwork = '/images/skills-landing-start.jpg'
const doorwayArtwork = '/images/skills-landing-door.jpg'
const walkStart = .483
const doorArrival = .652
const returnToLanding = .979
const walkDuration = 6.25

const isAtDoor = progress => progress >= doorArrival && progress < returnToLanding

function walkTime(progress) {
  if (progress >= returnToLanding) {
    return walkDuration * (1 - (progress - returnToLanding) / (1 - returnToLanding))
  }
  return walkDuration * Math.max(0, Math.min(1, (progress - walkStart) / (doorArrival - walkStart)))
}

function LandingWalk({ tour, reduced }) {
  const videoRef = useRef(null)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    let frame = 0
    const sync = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const target = walkTime(tour.get())
        if (video.readyState && !video.seeking && Math.abs(video.currentTime - target) > 1 / 48) {
          video.currentTime = target
        }
      })
    }
    const unsubscribe = tour.on('change', sync)
    video.addEventListener('loadedmetadata', sync)
    video.addEventListener('seeked', sync)
    sync()

    return () => {
      cancelAnimationFrame(frame)
      unsubscribe()
      video.removeEventListener('loadedmetadata', sync)
      video.removeEventListener('seeked', sync)
    }
  }, [tour, reduced])

  return <>
    <img src={landingArtwork} alt="Stone landing in the Upper Castle Corridor, with the Skills room on the left" />
    {!reduced && <video ref={videoRef} src="/images/skills-landing-walk.mp4" poster={landingArtwork}
      preload="auto" playsInline muted disablePictureInPicture aria-hidden="true" />}
  </>
}

// Match the carved wood in the final frame of the walk.
const leftCrown = 'M647 171 C590 187 532 232 526 292'
const rightCrown = 'M647 171 C702 187 759 232 766 292'
const leftLeaf = leftCrown + 'V583 H647Z'
const rightLeaf = rightCrown + 'V583 H647Z'
const archway = leftCrown + 'V583 H766 V292 C759 232 702 187 647 171Z'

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
  const portraitFraming = useTransform(tour, t => {
    const time = walkTime(t)
    const turn = ease(time, 2.2, 3.55) * (1 - ease(time, 3.55, 5.15))
    return (reduced ? 50 : 50 - 22 * turn) + '%'
  })
  const roomVisibility = useTransform(tour, t => isAtDoor(t) ? 'visible' : 'hidden')
  const gateDisplay = useTransform([tour, traverse], ([t, walk]) =>
    isAtDoor(t) && walk < (reduced ? .5 : .997) ? 'block' : 'none')
  const titleVisibility = useTransform(tour, t =>
    t < .547 || t > .993 ? 'visible' : 'hidden')
  const opening = useTransform(tour, t => {
    const open = ease(t, .665, .715) * (1 - ease(t, .965, returnToLanding))
    return reduced ? (open > .5 ? 82 : 0) : open * 82
  })
  const depth = useTransform([tour, traverse], ([t, walk]) => reduced ? 0 :
    32 * ease(t, .654, .681) * (1 - ease(t, .964, returnToLanding)) + 1336 * walk)
  const room = useTransform(traverse, t => reduced ? 'none' : `translateZ(${-135 + 135 * t}px)`)

  return <motion.div className="skills-corridor" style={{ display }}>
    <CauldronLight active={activePotion} />
    <div className="skills-perspective">
      <motion.div className="skills-classroom-view" style={{ transform: room, visibility: roomVisibility }}>
        <img className={activePotion ? 'cauldron-tinted' : undefined} src="/images/potions-classroom.jpg"
          alt="Candlelit Potions Classroom with a bronze cauldron" />
      </motion.div>
      <motion.div className="skills-hall-view" style={{ visibility: landingVisibility, '--portrait-framing': portraitFraming }}>
        <LandingWalk tour={tour} reduced={reduced} />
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
