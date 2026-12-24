import { motion, useTransform } from 'framer-motion'
import './tour-door.css'

export default function TourDoor({ id, image, label, shape, angle, depth }) {
  const cut = useTransform(angle, value => value > 0 ? `url(#${id}-wall)` : 'none')
  const leaves = useTransform(angle, value => value > 0 ? 'block' : 'none')
  const wall = useTransform(depth, value => value < 1200 ? 'block' : 'none')
  const masks = [
    ['wall', 'M0 0H1000V1000H0Z ' + shape.opening],
    ['left', shape.left],
    ['right', shape.right],
  ]
  return <>
    <svg className="tour-door-defs" width="0" height="0" aria-hidden="true">
      {masks.map(([side, path]) => <clipPath key={side} id={`${id}-${side}`} clipPathUnits="objectBoundingBox">
        <path d={path} transform="scale(.001)" clipRule="evenodd" />
      </clipPath>)}
    </svg>
    <motion.div className="tour-door-sheet" style={{ z: depth, '--hinge': angle }}>
      {['left', 'right'].map((side, index) => <motion.img key={side} src={image} alt=""
        className={`tour-door-leaf tour-door-${side}`} style={{
          display: leaves, clipPath: `url(#${id}-${side})`, transformOrigin: `${shape.hinges[index]}% center`,
        }} />)}
      <motion.img src={image} alt={label} style={{ display: wall, clipPath: cut }} />
    </motion.div>
  </>
}
