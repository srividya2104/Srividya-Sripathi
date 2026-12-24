import { useState } from 'react'
import { motion, useMotionValueEvent, useTransform } from 'framer-motion'
import { ease } from './potion-timeline'
import { CERTIFICATIONS_START } from './project-timeline'
import ScrollFilm from './ScrollFilm'
import TourDoor from './TourDoor'
import './owl-tour.css'

const owl = '/images/messenger-owl.webp'
const certDoor = '/images/certifications-approach.jpg'
const contactDoor = '/images/owl-post-door.jpg'
const email = 'srividhya.s2gsecb@gmail.com'

const cert = { start:CERTIFICATIONS_START, open:1.356, openEnd:1.395, inside:1.424, retreat:1.536, outside:1.574, close:1.604 }
const post = { start:1.744, open:1.750, openEnd:1.780, inside:1.814 }

const certShape = {
  opening:'M520 211 C457 250 419 332 414 418 L413 916 628 916 628 418 C621 329 582 250 520 211Z',
  left:'M520 211 C457 250 419 332 414 418 L413 916 520 916Z',
  right:'M520 211 C582 250 621 329 628 418 L628 916 520 916Z',
  hinges:[41.35,62.8],
}
const postShape = {
  opening:'M497 152 C409 216 344 319 338 430 L337 866 655 866 655 430 C651 319 585 214 497 152Z',
  left:'M497 152 C409 216 344 319 338 430 L337 866 497 867Z',
  right:'M497 152 C585 214 651 319 655 430 L655 866 497 867Z',
  hinges:[33.75,65.5],
}

const credentials = [
  {title:'AWS Certified Cloud Practitioner', caption:'Amazon Web Services · April 2026', image:'/images/aws.jpg', owl:'/images/snowy-owl.webp'},
  {title:'SAP Certified – SAP Generative AI Developer', caption:'SAP · May 2026', image:'/images/sap.jpg', owl},
  {title:'Oracle Certified Professional: Java SE 17 Developer', caption:'Oracle University · March 2026', image:'/images/java.jpg', owl:'/images/eagle-owl.webp'},
]

function OwlPortal({ tour, stage, image, door, shape, id, label, reduced, children }) {
  const visibility = useTransform(tour, t => t >= stage.start && t < (stage.close ?? Infinity) ? 'visible' : 'hidden')
  const walk = useTransform(tour, t => {
    const entry = ease(t, stage.openEnd, stage.inside)
    return stage.retreat ? entry * (1 - ease(t, stage.retreat, stage.outside)) : entry
  })
  const gate = useTransform([visibility, walk], ([visible,value]) =>
    visible === 'visible' && value < (reduced ? .5 : .997) ? 'block' : 'none')
  const angle = useTransform(tour, t => {
    const opening = ease(t, stage.open, stage.openEnd)
    const closing = stage.close ? 1 - ease(t, stage.outside + .004, stage.close - .001) : 1
    const swing = opening * closing
    return reduced ? (swing > .5 ? 82 : 0) : swing * 82
  })
  const depth = useTransform(walk, value => reduced ? 0 : value * 1360)
  const interior = useTransform(walk, value => reduced ? 'none' : `translateZ(${(value - 1) * 95}px)`)

  return <motion.div className="owl-portal" style={{ visibility }}>
    <motion.div className="owl-interior" style={{ transform:interior }}>
      <img src={image} alt="" />
    </motion.div>
    {children}
    <motion.div className="owl-gate" style={{ display:gate }}>
      <TourDoor id={id} image={door} label={label} shape={shape} angle={angle} depth={depth} />
    </motion.div>
  </motion.div>
}

function Credential({ item, index, tour, active, reduced, ready }) {
  const transform = useTransform(tour, t => {
    if (reduced) return 'none'
    const inFlight = 1 - ease(t, 1.363, 1.434)
    const up = ease(t, 1.515, 1.548)
    const direction = index - 1
    return `translate3d(${direction * inFlight * 44}vw,${-11 * inFlight - 115 * up}svh,${-640 * inFlight}px) rotateY(${direction * -45 * inFlight}deg)`
  })
  return <motion.article className={`credential-flight credential-${index}`} style={{ transform }}
    data-active={active} inert={!ready}>
    <div className="credential-hover">
      <img className="credential-owl" src={item.owl} alt="" />
      <figure>
        <a href={item.image} target="_blank" rel="noreferrer" aria-label={`Open full-size certificate for ${item.title}`}>
          <img src={item.image} alt={item.title} />
        </a>
        <figcaption><h3>{item.title}</h3><p>{item.caption}</p></figcaption>
      </figure>
    </div>
  </motion.article>
}

function Credentials({ tour, reduced, goTo, ready }) {
  const [active, setActive] = useState(0)
  const heading = useTransform(tour, t => t >= 1.408 && t < 1.531 ? 'visible' : 'hidden')
  return <section className="credentials-room" aria-labelledby="credentials-heading">
    <motion.header style={{ visibility:heading }}>
      <h2 id="credentials-heading">Certifications</h2>
      <p>Delivered by Owl Post</p>
    </motion.header>
    <div className="credentials-row">
      {credentials.map((item,index) => <Credential key={item.title} {...{item,index,tour,reduced,ready}} active={active === index} />)}
    </div>
    {ready && <div className="credentials-controls">
      <nav aria-label="Browse certifications">
        <button type="button" aria-label="Previous certification" onClick={() => setActive((active + 2) % 3)}>←</button>
        <span aria-live="polite">{active + 1} / 3</span>
        <button type="button" aria-label="Next certification" onClick={() => setActive((active + 1) % 3)}>→</button>
      </nav>
      <button className="owl-continue" type="button" onClick={() => goTo(post.inside + .003, 6)}>Continue to The Owl Post ↓</button>
    </div>}
  </section>
}

function Envelope({ className = '' }) {
  return <span className={`owl-envelope ${className}`} aria-hidden="true"><b /></span>
}

function MailOwl({ flight, reduced }) {
  if (reduced) return null
  return <div className="mail-owl-stage" aria-hidden="true">
    <Envelope className={flight ? 'mail-letter-waiting is-collected' : 'mail-letter-waiting'} />
    {flight > 0 && <motion.div className="mail-owl-delivery" key={flight}
      initial={{ x:'40vw', y:'-38svh', scale:.46, rotate:-18 }}
      animate={{ x:['40vw','0vw','-2vw','3vw'], y:['-38svh','0svh','-27svh','-105svh'],
        scale:[.46,1,.92,.78], rotate:[-18,4,-7,-13] }}
      transition={{ duration:3.0, times:[0,.39,.64,1], ease:'easeInOut' }}>
      <img src={owl} alt="" />
      <Envelope className="mail-letter-carried" />
    </motion.div>}
  </div>
}

function OwlPost({ tour, reduced }) {
  const [flight, setFlight] = useState(0)
  const [draft, setDraft] = useState('')
  useMotionValueEvent(tour, 'change', value => {
    if (value >= post.inside + .009) setFlight(number => number || 1)
  })
  function prepareLetter(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name')).trim()
    const sender = String(form.get('email')).trim()
    const subject = String(form.get('subject')).trim()
    const message = String(form.get('message')).trim()
    const url = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${message}\n\nFrom ${name}\n${sender}`)}`
    setDraft(url)
    setFlight(number => number + 1)
    window.location.href = url
  }
  return <section className="owl-post" aria-labelledby="owl-post-heading">
    <header><h2 id="owl-post-heading">The Owl Post</h2></header>
    <div className="post-decorations" aria-hidden="true">
      <Envelope className="post-note-one" /><Envelope className="post-note-two" /><Envelope className="post-note-three" />
    </div>
    <div className="post-letter">
      <form onSubmit={prepareLetter} aria-label="Contact Srividya">
        <label>Your name<input name="name" autoComplete="name" maxLength={90} required /></label>
        <label>Your email<input name="email" type="email" autoComplete="email" maxLength={150} required /></label>
        <label>Subject<input name="subject" maxLength={120} required /></label>
        <label>Message<textarea name="message" rows={4} maxLength={1600} required /></label>
        <button type="submit">Seal and open email draft <span aria-hidden="true">✉</span></button>
        {draft && <p role="status">Send your letter from your email app. <a href={draft}>Open the draft again</a></p>}
      </form>
      <MailOwl flight={flight} reduced={reduced} />
    </div>
    <nav className="owl-post-links" aria-label="Contact links">
      <a href="https://www.linkedin.com/in/srividya-sripathi-b00703288/" target="_blank" rel="noreferrer">LinkedIn</a>
      <a href="https://github.com/srividya2104" target="_blank" rel="noreferrer">GitHub</a>
      <a href={`mailto:${email}`}>Email</a>
      <a href="/resume.pdf" download>Download Resume</a>
    </nav>
  </section>
}

export default function OwlTour({ tour, reduced, goTo }) {
  const [showCredentials, setShowCredentials] = useState(false)
  const [ready, setReady] = useState(false)
  const [showPost, setShowPost] = useState(false)
  useMotionValueEvent(tour, 'change', t => {
    setShowCredentials(t >= 1.363 && t < (reduced ? 1.515 : 1.549))
    setReady(t >= 1.434 && t < 1.515)
    setShowPost(t >= post.inside)
  })

  const visibility = useTransform(tour, t => t >= CERTIFICATIONS_START ? 'block' : 'none')
  const passage = useTransform(tour, t => t >= cert.close && t < post.start ? 'visible' : 'hidden')
  const walkTime = useTransform(tour, [cert.close, post.start], [0, 8.75])

  return <motion.div className="owl-tour" style={{ display:visibility }}>
    <OwlPortal tour={tour} reduced={reduced} stage={cert} door={certDoor} image="/images/certifications-gallery.jpg"
      id="certifications" shape={certShape} label="IV · Certifications doorway">
      {showCredentials && <Credentials {...{tour,reduced,goTo,ready}} />}
    </OwlPortal>
    <motion.div className="owl-passage" style={{ visibility:passage }}>
      <ScrollFilm time={walkTime} source="/images/certifications-to-contact.mp4" poster={certDoor}
        alt="Backing away from Certifications, then ascending the Main Staircase and walking toward Contact" reduced={reduced} />
    </motion.div>
    <OwlPortal tour={tour} reduced={reduced} stage={post} door={contactDoor} image="/images/owl-post-office.jpg"
      id="owl-post" shape={postShape} label="V · Contact doorway">
      {showPost && <OwlPost tour={tour} reduced={reduced} />}
    </OwlPortal>
  </motion.div>
}
