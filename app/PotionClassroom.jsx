import { motion, useTransform } from 'framer-motion'
import { BREW_START, BREW_END, ease, brewPosition, brewStop } from './potion-timeline'

const brews = [
  {name:'Cloud & DevOps', tint:'111 210 255', skills:['AWS','VPC','EC2','Lambda','S3','IAM','SageMaker','Lex','Textract','Comprehend','Render','Netlify']},
  {name:'Machine Learning & AI', tint:'211 155 255', skills:['Machine Learning','Python','NumPy','Pandas','NLP','Data Analytics']},
  {name:'Web & Databases', tint:'118 237 176', skills:['React','Next.js','Node.js','Express.js','Flask','MySQL','MongoDB','Redis']},
  {name:'Programming Languages', tint:'255 198 103', skills:['C','C++','Java','JavaScript','SQL','Python']},
]

const orbits = [
  [50,10],[30,19],[70,19],[10,49],[36,50],[64,50],
  [90,49],[9,85],[29,86],[50,86],[71,86],[91,85],
]

function Potion({brew,index,tour,reduced}) {
  const opacity=useTransform(tour,t=>{
    const position=brewPosition(t)
    return (index===0?1:ease(position,index-.17,index+.13))
      *(index===brews.length-1?1:1-ease(position,index+.79,index+1.07))
  })
  const transform=useTransform(tour,t=>{
    if(reduced) return 'none'
    const position=brewPosition(t)-index
    const emerge=ease(position,-.17,.13)
    const leave=ease(position,.70,1.08)
    return `translate3d(${leave*-58}px,${(1-emerge)*92-leave*51}px,0)
      rotate(${(-1+emerge)*7+leave*-7}deg) scale(${.73+emerge*.27-leave*.12})`
  })
  const visibility=useTransform(opacity,x=>x>.04?'visible':'hidden')
  return <motion.div className="potion" style={{opacity,visibility,transform,'--potion':brew.tint}}>
    <ul className="potion-bubbles" aria-label={brew.name}>
      {brew.skills.map((skill,position)=>{
        const [x,y]=orbits[position]
        const spaced=brew.skills.length<8?(y-16)*1.28+24:y
        return <li className="potion-bubble" key={skill} style={{
          left:x+'%',top:spaced+'%','--float-time':(3.1+(position%5)*.39)+'s',
          '--float-delay':(-position*.47)+'s','--float-x':(position%2?-1:1)*(4+position%4)+'px',
        }}><span>{skill}</span></li>
      })}
    </ul>
    <div className="potion-vapor" aria-hidden="true">
      <span className="potion-swirl"/>
      {Array.from({length:15},(_,n)=><i key={n} style={{'--spark':n,'--sweep':((n%2?1:-1)*(10+n*7))+'px','--delay':(-n*.27)+'s'}}/>)}
    </div>
    <div className="potion-label">
      <h3>{brew.name}</h3>
      <span>Potion {index+1} of {brews.length}</span>
    </div>
  </motion.div>
}

export default function PotionClassroom({tour,reduced,active,goTo,headingId='potion-title'}) {
  const opacity=useTransform(tour,t=>ease(t,BREW_START-.014,BREW_START)*(1-ease(t,BREW_END,BREW_END+.018)))
  const visibility=useTransform(opacity,x=>x>.005?'visible':'hidden')
  return <motion.section className="potion-classroom" aria-labelledby={headingId} style={{opacity,visibility}}>
    <header className="classroom-heading">
      <h2 id={headingId} className="classroom-title">The Potions Classroom</h2>
      <p className="classroom-subtitle">Brewing My Technical Expertise</p>
    </header>
    {brews.map((brew,index)=><Potion key={brew.name} {...{brew,index,tour,reduced}}/>)}
    <nav className="potion-pagination" aria-label="Choose a potion">
      <button type="button" disabled={active===0} aria-label="Previous potion" onClick={()=>goTo(brewStop(active-1))}>←</button>
      {brews.map((brew,index)=><button key={brew.name} type="button"
        aria-current={active===index?'step':undefined}
        aria-label={`Potion ${index+1} · ${brew.name}`}
        onClick={()=>goTo(brewStop(index))}>{index+1}</button>)}
      <button type="button" disabled={active===brews.length-1} aria-label="Next potion" onClick={()=>goTo(brewStop(active+1))}>→</button>
    </nav>
  </motion.section>
}

