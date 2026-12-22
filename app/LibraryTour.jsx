import { motion, useTransform } from 'framer-motion'
import './library.css'

const skills = [
  ['Languages','C · C++ · Python · Java · JavaScript · SQL'],
  ['Cloud & DevOps','AWS (VPC, EC2, Lambda, S3, SageMaker, Lex, Textract, Comprehend, IAM) · Render · Netlify'],
  ['Web & Databases','React · Next.js · Node.js · Express.js · Flask · MySQL · MongoDB · Redis'],
  ['AI/ML & Data','Machine Learning · NumPy · Pandas · NLP · Data Analytics']
]

function ease(t,a,b) {
  const x = Math.min(1,Math.max(0,(t-a)/(b-a)))
  return x*x*(3-2*x)
}

function Leaf({tour,index,reduced}) {
  const lift = useTransform(tour,t=>ease(t,.743+index*.006,.79+index*.006))
  const tuck = useTransform(tour,t=>ease(t,.864+index*.004,.902+index*.004))
  const opacity = useTransform([lift,tuck],([rise,exit])=>rise*(1-exit))
  const transform = useTransform([lift,tuck],([rise,exit])=>{
    if (reduced) return 'none'
    const d = 1-rise
    const side = index%2 ? -1 : 1
    return `translate3d(${side*(52*d-95*exit)}%,${(index<2?170:61)*d}%,${-240*(d+exit)}px)
      rotateY(${side*65*exit}deg) rotateX(${68*d}deg) rotateZ(${side*14*d}deg) scale(${1-.8*(d+exit)})`
  })
  return <motion.div style={{opacity,transform}}>
    <article style={{animationDelay:-index*1.4+'s'}}>
      <h3>{skills[index][0]}</h3><p>{skills[index][1]}</p>
    </article>
  </motion.div>
}

function LibraryDoor() {
  // Coordinates traced in the 836 x 470 reference, normalized to the whole wall.
  const crown = 'M292 436V205 C292 140 354 87 418 87 C482 87 543 140 543 205 V436H418Z'
  const paths = {
    surround:'M0 0H836V470H0Z '+crown,
    leafL:'M292 436V205 C292 140 354 87 418 87 V436Z',
    leafR:'M418 87 C482 87 543 140 543 205 V436H418Z'
  }
  return <div className="gateway" role="img" aria-label="The Library, brass-inlaid mahogany doors">
    <svg width="0" height="0"><defs>
      {Object.entries(paths).map(([id,d])=><clipPath key={id} id={id} clipPathUnits="objectBoundingBox">
        <path transform={'scale('+1/836+' '+1/470+')'} clipRule="evenodd" d={d}/>
      </clipPath>)}
    </defs></svg>
    <div className="doors">
      {['panel','panel right','wall'].map(cls=><div key={cls} className={cls}>
        <img className="absolute inset-0 w-full h-full" src="/book-door.png" alt=""/>
      </div>)}
    </div>
  </div>
}

function Spellbook() {
  return <div className="spellbook" aria-hidden="true">
    <div className="binding">
      <img src="/grimoire.png" alt=""/>
      {[0,1,2].map(n=><div key={n} className="folio" style={{animationDelay:(n*.37-1)+'s'}}/>)}
    </div>
    <svg className="streams" viewBox="0 0 300 200">
      {[0,1,2].map(n=><path key={n} style={{animationDelay:-n*1.3+'s'}} d={'M150 190 C'+(50+n*62)+' 142 '+(269-n*52)+' 132 150 90 S'+(30+n*110)+' 36 '+(20+n*130)+' 0'}/>)}
    </svg>
    {Array.from('✧☽✦☉✧☾✶').map((r,n)=><b key={n} style={{animationDelay:-n*.71+'s'}}>{r}</b>)}
    {Array.from({length:46},(_,n)=><i key={n} style={{left:42+n*29%16+'%',animationDelay:-n*.37+'s','--drift':(n*71%360-180)+'px'}}/>)}
  </div>
}
export default function LibraryTour({tour,reduced}) {
  const move = reduced ? 0 : 1
  const opacity = useTransform(tour,t=>ease(t,.47,.495))
  const visibility = useTransform(tour,t=>t<=.47?'hidden':'visible')
  const stairs = useTransform(tour,t=>1-ease(t,.525,.56))
  const climb = useTransform(tour,t=>{
    const x = move*ease(t,.47,.565)
    return 'translateY('+x*12+'%) rotateX('+x*5+'deg) scale('+(1+x*.96)+')'
  })
  const stride = useTransform(tour,t=>{
    const weight = move*(ease(t,.47,.49)*(1-ease(t,.72,.755))+ease(t,.91,.93)*(1-ease(t,.984,1)))
    const phase = (t-.47)*Math.PI*49
    const sway = weight*Math.sin(phase)
    return 'translate3d('+sway*6+'px,'+weight*4*Math.cos(phase*2)+'px,0) rotateZ('+sway*.42+'deg) scale('+(1+weight*.04)+')'
  })
  // Overlap the two views during yaw; feather the passing stone jamb.
  const turn = useTransform(tour,t=>reduced ? ease(t,.61,.64)*(1-ease(t,.95,.98)) :
    .78*ease(t,.555,.615)+.22*ease(t,.625,.678)-ease(t,.95,.997))
  const front = useTransform(turn,x=>`translateX(${x*move*26}%) rotateY(${-x*move*24}deg) scale(${1+x*move*.42})`)
  const side = useTransform(turn,x=>`translateX(${(x-1)*move*100}%) rotateY(${(1-x)*move*32}deg) scale(${1+(1-x)*move*.15})`)
  const blend = useTransform(turn,x=>ease(x,0,.22))
  const edge = useTransform(turn,x=>72+30*ease(x,.76,1)+'%')
  const opening = useTransform(tour,t=>ease(t,.672,.71)*(1-ease(t,.938,.961)))
  const angle = useTransform(opening,x=>x*80+'deg')
  const shade = useTransform(opening,x=>x*.6)
  const walk = useTransform(tour,t=>move*.92*ease(t,.697,.751)*(1-ease(t,.91,.949)))
  const doors = useTransform(tour,t=>1-ease(t,.731,.75)*(1-ease(t,.909,.924)))

  const interior = useTransform(tour,t=>'scale('+(1+move*.19*ease(t,.71,.79)*(1-ease(t,.89,.945)))+')')
  const magic = useTransform(tour,t=>ease(t,.728,.762)*(1-ease(t,.905,.921)))
  const readable = useTransform(tour,t=>t>.74 && t<.918?'visible':'hidden')
  return <motion.div className="tour absolute inset-0 overflow-hidden" style={{opacity,visibility}}>
    <motion.div className="rig absolute inset-0" style={{transform:stride}}>
      <div className="junction absolute inset-0">
        <motion.div className="passage front" style={{transform:front}}><img src="/gallery.png" alt="Upper corridor lined with wooden doors"/></motion.div>
        <motion.div className="passage west" style={{'--walk':walk,'--angle':angle,'--shade':shade,'--doors':doors,transform:side,opacity:blend,'--edge':edge}}>
          <motion.img src="/library.png" alt="The Library" style={{transform:interior}}/>
          <LibraryDoor/>
        </motion.div>
      </div>
      <motion.img className="stairway" src="/stairs.png" alt="Grand staircase" style={{opacity:stairs,transform:climb}}/>
    </motion.div>
    <motion.section className="enchantment" style={{opacity:magic,visibility:readable}}>
      <h2>The Library of Skills</h2>
      <div className="leaves grid grid-cols-2">
        {skills.map(([name],index)=><Leaf key={name} index={index} tour={tour} reduced={reduced}/>)}
      </div>
      <Spellbook/>
      {[8,15,85,92].map((left,n)=><span key={left} className="candle" style={{left:left+'%',top:16+n*23%60+'%',animationDelay:-n*1.5+'s'}}/>)}
    </motion.section>
  </motion.div>
}



