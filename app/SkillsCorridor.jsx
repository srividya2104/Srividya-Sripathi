import { motion, useTransform } from 'framer-motion'
import { useState } from 'react'
import { useMotionValueEvent } from 'framer-motion'
import PotionClassroom from './PotionClassroom'
import { brewPosition, ease } from './potion-timeline'
import './skills-corridor.css'

const doorwayArtwork = '/images/skills-doorway.png'

// The masks follow the seam, Gothic crown, jambs and sill of the supplied art.
const leftLeaf = 'M662 159 C600 178 531 233 523 302 V655 H662Z'
const rightLeaf = 'M662 159 C724 178 793 233 801 302 V655 H662Z'
const doorway = 'M662 159 C600 178 531 233 523 302 V655 H801 V302 C793 233 724 178 662 159Z'

function SkillsDoor({ angle }) {
  return <>
    <svg className="skills-masks" width="0" height="0" aria-hidden="true">
      <defs>
        {Object.entries({
          'skills-wall':'M0 0H1324V740H0Z '+doorway,
          'skills-leaf-l':leftLeaf,
          'skills-leaf-r':rightLeaf,
        }).map(([id,path])=><clipPath key={id} id={id} clipPathUnits="objectBoundingBox">
          <path d={path} clipRule="evenodd" transform="scale(0.000755287 0.001351351)"/>
        </clipPath>)}
      </defs>
    </svg>
    <img className="skills-wall-art" src={doorwayArtwork} alt="I · Skills, Gothic doorway" />
    {['left','right'].map((side,i)=><motion.div key={side} className={'skills-leaf skills-leaf-'+side} style={{
      '--hinge-angle': angle,
      '--direction':i?-1:1,
    }}>
      <img src={doorwayArtwork} alt="" draggable="false"/>
    </motion.div>)}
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
  const [activePotion,setActivePotion] = useState(()=>Math.floor(brewPosition(tour.get())))
  useMotionValueEvent(tour,'change',t=>setActivePotion(Math.floor(brewPosition(t))))
  const opacity = useTransform(tour,t=>ease(t,.47,.495))
  const visibility = useTransform(tour,t=>t<=.47?'hidden':'visible')
  const yaw = useTransform(tour,t=>ease(t,.574,.651)*(1-ease(t,.974,1)))
  const advance = useTransform(tour,t=>ease(t,.495,.565)*(1-ease(t,.974,1)))
  const approachDoor = useTransform(tour,t=>ease(t,.654,.700)*(1-ease(t,.968,.983)))
  const traverse = useTransform(tour,t=>ease(t,.719,.760)*(1-ease(t,.929,.979)))
  const corridor = useTransform([yaw,advance],([turn,walk])=>reduced?'none':
    `translate3d(${turn*48}%,0,${walk*29}px) rotateY(${-turn*44}deg)`)
  const corridorVisibility = useTransform(yaw,t=>t<(reduced ? .5 : 1)?'visible':'hidden')
  const titleOpacity = useTransform(yaw,t=>1-ease(t,.01,.18))
  const gateTransform = useTransform([yaw,traverse,approachDoor],([turn,walk,door])=>reduced?'none':
    `translate3d(${(turn-1)*100}%,0,${door*49+walk*1006}px) rotateY(${(1-turn)*40}deg)`)
  // Soften only the moving edge. Remove the mask before the leaves hinge.
  const gateClip = useTransform(yaw,t=>t<1?'inset(-18% 0)':'none')
  const turnDepth = useTransform(yaw,t=>reduced?0:Math.sin(t*Math.PI))
  const gateMask = useTransform(turnDepth,t=>t>.001
    ?`linear-gradient(90deg,#000 calc(100% - ${t*11}vw),transparent)`:'none')
  const turnBlur = useTransform(turnDepth,t=>t>.001?`blur(${t*3.25}px)`:'none')
  const gateVisibility = useTransform(yaw,t=>t>(reduced?.5:0)?'visible':'hidden')
  const gateOpacity = useTransform(traverse,t=>1-ease(t,.84,.975))
  const opening = useTransform(tour,t=>`${82*ease(t,.667,.716)*(1-ease(t,.973,.997))}deg`)
  const room = useTransform(traverse,t=>reduced?'none':`translateZ(${-135+135*t}px)`)
  const roomOpacity = useTransform(yaw,t=>t>=(reduced?.5:.98)?1:0)
  const stride = useTransform(tour,t=>{
    if(reduced) return 'none'
    const weight=ease(t,.495,.525)*(1-ease(t,.55,.57))
      +ease(t,.657,.68)*(1-ease(t,.69,.705))
      +ease(t,.719,.735)*(1-ease(t,.745,.76))
      +ease(t,.929,.950)*(1-ease(t,.97,.99))
    const step=Math.sin((t-.495)*Math.PI*60)
    return `translate3d(${step*4*weight}px,${(1-step*step)*3*weight}px,0) rotateZ(${step*.22*weight}deg)`
  })

  return <motion.div className="skills-corridor" style={{opacity,visibility}}>
    <CauldronLight active={activePotion}/>
    <motion.div className="skills-perspective" style={{transform:stride}}>
      <motion.div className="skills-classroom-view" style={{transform:room,opacity:roomOpacity}}>
        <img className={activePotion?'cauldron-tinted':undefined} src="/images/potions-classroom.jpg" alt="Candlelit Potions Classroom with a bronze cauldron"/>
      </motion.div>
      <motion.div className="skills-hall-view" style={{transform:corridor,visibility:corridorVisibility,filter:turnBlur}}>
        <img src="/images/upper-castle-corridor.jpg" alt="Upper Castle Corridor, with the Skills room on the left"/>
      </motion.div>
      <motion.div className="skills-gateway-view" style={{transform:gateTransform,opacity:gateOpacity,
        clipPath:reduced?'none':gateClip,maskImage:gateMask,filter:turnBlur,
        visibility:gateVisibility,'--door-travel':traverse}}>
        <div className="skills-door-sheet">
          <SkillsDoor angle={opening}/>
        </div>
      </motion.div>
    </motion.div>
    <motion.div className="skills-turn-vignette" style={{opacity:turnDepth}} aria-hidden="true"/>
    <motion.h2 className="mobile-corridor-title" style={{opacity:titleOpacity}}>
      The Upper Castle Corridor
    </motion.h2>
    <PotionClassroom tour={tour} reduced={reduced} active={activePotion} goTo={goTo}/>
  </motion.div>
}
