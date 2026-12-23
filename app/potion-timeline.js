export const BREW_START = .759
export const BREW_END = .924
export const BREW_COUNT = 4

export function ease(value, start, end) {
  const t = Math.min(1, Math.max(0, (value-start)/(end-start)))
  return t*t*(3-2*t)
}

export function brewPosition(progress) {
  return Math.max(0,Math.min(BREW_COUNT-.001,(progress-BREW_START)/(BREW_END-BREW_START)*BREW_COUNT))
}

export function brewStop(index) {
  return BREW_START+(index+.5)*(BREW_END-BREW_START)/BREW_COUNT
}
