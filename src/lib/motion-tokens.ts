import type { Transition, Variants } from 'motion/react'

export const EASE_OUT = [0.23, 1, 0.32, 1] as const

/** Snappy spring for indicators and tabs: settles in ~300ms, no visible wobble. */
export const SPRING_SNAP: Transition = { type: 'spring', stiffness: 520, damping: 40, mass: 0.8 }
/** Softer spring for content that travels further. */
export const SPRING_SOFT: Transition = { type: 'spring', duration: 0.5, bounce: 0.12 }

/* Stagger choreography: the container owns the timing, items only say how they move.
   Delays shrink as the list grows (non-uniform), so long grids never feel slow. */
export const staggerParent = (gap = 0.06, delay = 0.05): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: delay } },
})
export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 20, scale: 0.985 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.48, ease: EASE_OUT } },
}

