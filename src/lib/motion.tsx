/* Shared motion layer (motion/react).
   Rules (emil-design-eng): transform + opacity only, ease-out or springs,
   UI motion at or under ~300ms, reveals play once. <MotionConfig reducedMotion="user">
   in App drops every transform under prefers-reduced-motion and keeps opacity. */
import { AnimatePresence, animate, motion, useInView, useMotionValue, useReducedMotion, useSpring } from 'motion/react'
import type { HTMLMotionProps } from 'motion/react'
import { EASE_OUT, staggerItem, staggerParent } from './motion-tokens'
import { useEffect, useRef } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'

const VIEW = { once: true, amount: 0.25, margin: '0px 0px -8% 0px' } as const

/** A block that rises into place the first time it scrolls into view. */
export function Reveal({ children, delay = 0, y = 18, className, ...rest }: { children: ReactNode; delay?: number; y?: number } & HTMLMotionProps<'div'>) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEW}
      transition={{ duration: 0.5, ease: EASE_OUT, delay }}
      {...rest}
    >
      {children}
    </motion.div>
  )
}

export function Stagger({ children, className, gap, delay, as = 'div' }: { children: ReactNode; className?: string; gap?: number; delay?: number; as?: 'div' | 'ul' | 'ol' | 'dl' }) {
  const M = motion[as] as typeof motion.div
  return (
    <M className={className} variants={staggerParent(gap, delay)} initial="hidden" whileInView="show" viewport={VIEW}>
      {children}
    </M>
  )
}

export function StaggerItem({ children, className, as = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'li' }) {
  const M = motion[as] as typeof motion.div
  return (
    <M className={className} variants={staggerItem}>
      {children}
    </M>
  )
}

/** Magnetic pull for primary CTAs: the element leans toward a fine pointer and springs back.
    Off for touch and reduced motion. The inner .btn keeps its own CSS press scale. */
export function Magnetic({ children, strength = 0.28, className = '' }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 300, damping: 20, mass: 0.5 })
  const sy = useSpring(y, { stiffness: 300, damping: 20, mass: 0.5 })

  const onMove = (e: ReactPointerEvent) => {
    if (reduce || e.pointerType !== 'mouse' || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    x.set((e.clientX - (r.left + r.width / 2)) * strength)
    y.set((e.clientY - (r.top + r.height / 2)) * strength * 1.2)
  }
  const reset = () => {
    x.set(0)
    y.set(0)
  }
  return (
    <motion.span ref={ref} className={`inline-flex ${className}`} style={{ x: sx, y: sy }} onPointerMove={onMove} onPointerLeave={reset}>
      {children}
    </motion.span>
  )
}

/** Height + opacity disclosure. The content keeps its own layout; only the clip box animates. */
export function Collapse({ open, id, children }: { open: boolean; id: string; children: ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          id={id}
          key="c"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1, transition: { height: { duration: 0.3, ease: EASE_OUT }, opacity: { duration: 0.22, delay: 0.05 } } }}
          exit={{ height: 0, opacity: 0, transition: { height: { duration: 0.22, ease: EASE_OUT }, opacity: { duration: 0.12 } } }}
          className="overflow-hidden"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* ---------- Section heading ----------
   A numbered eyebrow whose rule draws in, then the h2 words rise out of a
   mask one after another (transform only, so text never reflows). Under
   reduced motion MotionConfig drops the transforms and the words just sit. */
const H2 = 'text-4xl leading-[1.02] font-extrabold tracking-[-0.04em] text-balance sm:text-5xl'
const wordParent = { hidden: {}, show: { transition: { staggerChildren: 0.045, delayChildren: 0.08 } } }
const word = { hidden: { y: '108%' }, show: { y: '0%', transition: { duration: 0.72, ease: EASE_OUT } } }

export function Heading({ n, label, children, className = H2 }: { n: string; label: string; children: string; className?: string }) {
  return (
    <div>
      <motion.p
        className="mb-5 flex items-center gap-3 font-mono text-[11px] tracking-[0.08em] text-muted uppercase"
        initial="hidden"
        whileInView="show"
        viewport={VIEW}
      >
        <span className="text-accent">{n}</span>
        <motion.span
          aria-hidden
          className="h-px w-10 origin-left bg-accent/60"
          variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 0.6, ease: EASE_OUT } } }}
        />
        <span>{label}</span>
      </motion.p>
      <motion.h2 className={className} variants={wordParent} initial="hidden" whileInView="show" viewport={VIEW}>
        {children.split(' ').map((w, i, a) => (
          <span key={i}>
            <span className="-mb-[0.14em] inline-block overflow-hidden pb-[0.14em] align-top">
              <motion.span className="inline-block will-change-transform" variants={word}>
                {w}
              </motion.span>
            </span>
            {i < a.length - 1 ? ' ' : ''}
          </span>
        ))}
      </motion.h2>
    </div>
  )
}

/** A number that counts up once when it scrolls into view. Screen readers get the
    final value; the ticking digits are decorative. */
export function CountUp({ to, className }: { to: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.6 })
  const reduce = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    if (!inView || !el) return
    if (reduce) {
      el.textContent = String(to)
      return
    }
    const c = animate(0, to, { duration: 1.4, ease: EASE_OUT, onUpdate: (v) => (el.textContent = String(Math.round(v))) })
    return () => c.stop()
  }, [inView, reduce, to])
  return (
    <span className={className}>
      <span className="sr-only">{to}</span>
      <span ref={ref} aria-hidden className="tnum">
        {reduce ? to : 0}
      </span>
    </span>
  )
}
