import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'
import { useRef } from 'react'
import EditorSim from './EditorSim'
import { Magnetic } from '../lib/motion'
import { Glyph } from './Icon'
import { LATEST, REPO } from '../lib/format'

export default function Hero() {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  // Scroll-scrubbed depth: as the hero leaves, the editor sinks back and the
  // ground drifts slower than the page. Transform + opacity only; text never moves.
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const p = useSpring(scrollYProgress, { stiffness: 220, damping: 34, mass: 0.4 })
  const simY = useTransform(p, [0, 1], [0, 140])
  const simScale = useTransform(p, [0, 1], [1, 0.92])
  const simOpacity = useTransform(p, [0, 0.85], [1, 0.35])
  const bloomY = useTransform(p, [0, 1], [0, 220])
  const gridY = useTransform(p, [0, 1], [0, 70])
  return (
    <section ref={ref} id="top" className="screen-hero flex items-center overflow-hidden" data-enter>
      {/* lit ground: a faint cyan bloom and a timeline grid, tech pages only */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <motion.div style={reduce ? undefined : { y: bloomY }} className="absolute -top-40 right-[-10%] h-[620px] w-[820px] rounded-full bg-accent/10 blur-[120px]" />
        <motion.div
          className="absolute inset-0 opacity-[0.35] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,.035) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
            ...(reduce ? {} : { y: gridY }),
          }}
        />
      </div>

      <div className="wrap relative grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:gap-12">
        <div>
          <a
            href={LATEST}
            className="enter press inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line bg-surface/80 px-3.5 font-mono text-xs text-muted hover:text-ink"
            style={{ '--d': '0ms' } as React.CSSProperties}
          >
            <span className="size-1.5 rounded-full bg-mint" />
            v0.02a · Android 10 and up
          </a>
          <h1
            className="enter mt-6 text-[44px] leading-[0.98] font-extrabold tracking-[-0.045em] text-balance sm:text-[56px] lg:text-[60px]"
            style={{ '--d': '40ms' } as React.CSSProperties}
          >
            Video editor for Android phones and tablets
          </h1>
          <p className="enter mt-6 max-w-[38ch] text-[17px] leading-relaxed text-muted" style={{ '--d': '80ms' } as React.CSSProperties}>
            Trim, split, speed-ramp, grade and title clips with your fingers. The preview plays from the native Media3
            composition that export will render, so what you scrub is what you get.
          </p>
          <div className="enter mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap" style={{ '--d': '120ms' } as React.CSSProperties}>
            <Magnetic className="w-full sm:w-auto">
              <a href={LATEST} className="btn btn-solid w-full">
                <Glyph name="download" className="size-[18px]" />
                Get the latest build
              </a>
            </Magnetic>
            <Magnetic className="w-full sm:w-auto" strength={0.18}>
              <a href={REPO} className="btn btn-line w-full">
                <Glyph name="github" className="size-[18px]" />
                Read the source
              </a>
            </Magnetic>
          </div>
          <p className="enter mt-6 hidden font-mono text-[11px] leading-relaxed text-muted/80 lg:block" style={{ '--d': '200ms' } as React.CSSProperties}>
            The editor on the right runs in your browser: drag to scrub, tap a clip, press S to split.
          </p>
        </div>

        <div className="enter" style={{ '--d': '160ms' } as React.CSSProperties}>
          <motion.div style={reduce ? undefined : { y: simY, scale: simScale, opacity: simOpacity }} className="origin-top will-change-transform">
            <EditorSim />
          </motion.div>
        </div>
      </div>
    </section>
  )
}
