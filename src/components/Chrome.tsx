import { AnimatePresence, LayoutGroup, motion, useScroll, useSpring } from 'motion/react'
import { useEffect, useState } from 'react'
import { Magnetic } from '../lib/motion'
import { EASE_OUT, SPRING_SNAP } from '../lib/motion-tokens'
import { Glyph } from './Icon'
import { LATEST, RELEASES, REPO } from '../lib/format'

const LINKS = [
  { href: '#pipeline', label: 'Pipeline' },
  { href: '#flow', label: 'Speed ramps' },
  { href: '#tools', label: 'Tools' },
  { href: '#specs', label: 'Specs' },
  { href: '#roadmap', label: 'Roadmap' },
  { href: '#changelog', label: 'Changelog' },
]

function Wordmark() {
  return (
    <a href="#top" className="flex min-h-[44px] items-center gap-2.5 font-extrabold tracking-[-0.03em]" aria-label="CleanCut home">
      <img src="/icons/app_logo.svg" alt="" className="size-8" />
      <span className="text-[17px]">CleanCut</span>
    </a>
  )
}

/** Which nav section is under the middle band of the viewport. */
function useActiveSection() {
  const [active, setActive] = useState('')
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>('main > section[id]')].filter((el) => el.id !== 'top')
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id)
      },
      { rootMargin: '-45% 0px -54% 0px' },
    )
    els.forEach((el) => io.observe(el))
    // Above the first section (hero, numbers band) nothing is active.
    const first = document.getElementById(LINKS[0].href.slice(1))
    const onTop = () => window.scrollY < (first?.offsetTop ?? 0) - window.innerHeight * 0.45 && setActive('')
    window.addEventListener('scroll', onTop, { passive: true })
    return () => {
      io.disconnect()
      window.removeEventListener('scroll', onTop)
    }
  }, [])
  return active
}

export function Nav() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const active = useActiveSection()
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 260, damping: 40, restDelta: 0.001 })
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  useEffect(() => {
    document.body.classList.toggle('menu-open', open)
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  return (
    <header className="fixed inset-x-0 top-0 z-50 h-[var(--nav-h)]">
      {/* glass ground: always mounted, only opacity animates */}
      <div
        aria-hidden
        data-on={scrolled || open}
        className="nav-glass absolute inset-0 border-b border-line bg-bg/85 backdrop-blur-xl"
      />
      <motion.div aria-hidden className="nav-progress absolute inset-x-0 bottom-0 h-px bg-accent" style={{ scaleX: progress }} />
      <div className="wrap relative flex h-full items-center justify-between gap-6">
        <Wordmark />
        <LayoutGroup id="nav">
          <nav aria-label="Sections" className="hidden items-center gap-1 text-sm font-semibold lg:flex">
            {LINKS.map((l) => {
              const on = active === l.href.slice(1)
              return (
                <a
                  key={l.href}
                  href={l.href}
                  aria-current={on ? 'true' : undefined}
                  className={`relative rounded-full px-3 py-2 transition-colors duration-200 ${on ? 'text-ink' : 'text-muted hover:text-ink'}`}
                >
                  {on && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full border border-line bg-raised" transition={SPRING_SNAP} />}
                  <span className="relative">{l.label}</span>
                </a>
              )
            })}
          </nav>
        </LayoutGroup>
        <div className="flex items-center gap-2">
          <Magnetic className="hidden sm:inline-flex" strength={0.2}>
            <a href={LATEST} className="btn btn-solid !min-h-[40px] !px-4 text-sm">
              Get the latest build
            </a>
          </Magnetic>
          <button
            type="button"
            className="press grid size-11 place-items-center rounded-full lg:hidden"
            aria-expanded={open}
            aria-controls="menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((o) => !o)}
          >
            <span className="relative size-5">
              <span className={`xfade absolute inset-0 ${open ? 'opacity-0' : 'opacity-100'}`}>
                <Glyph name="more" className="size-5" />
              </span>
              <span className={`xfade absolute inset-0 ${open ? 'opacity-100' : 'opacity-0'}`}>
                <Glyph name="close" className="size-5" />
              </span>
            </span>
          </button>
        </div>
      </div>
      {/* Drawer: enter 280ms with a link stagger, exit 160ms all at once (asymmetric, emil). */}
      <AnimatePresence>
        {open && (
          <motion.nav
            id="menu"
            aria-label="Menu"
            key="menu"
            className="fixed inset-x-0 top-[var(--nav-h)] bottom-0 origin-top overflow-y-auto bg-bg px-4 pt-6 lg:hidden"
            variants={{
              hidden: { opacity: 0, y: -8 },
              show: { opacity: 1, y: 0, transition: { duration: 0.28, ease: EASE_OUT, staggerChildren: 0.035, delayChildren: 0.04 } },
            }}
            initial="hidden"
            animate="show"
            exit={{ opacity: 0, y: -6, transition: { duration: 0.16, ease: EASE_OUT } }}
          >
            <ul className="space-y-1">
              {LINKS.map((l) => (
                <motion.li key={l.href} variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: 0.26, ease: EASE_OUT } } }}>
                  <a href={l.href} onClick={() => setOpen(false)} className="flex min-h-[56px] items-center border-b border-line text-2xl font-bold tracking-[-0.03em]">
                    {l.label}
                  </a>
                </motion.li>
              ))}
            </ul>
            <a href={LATEST} className="btn btn-solid mt-8 w-full">
              Get the latest build
            </a>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <Wordmark />
          <p className="mt-3 max-w-[34ch] text-sm leading-relaxed text-muted">
            A touch-first video editor for Android phones and tablets, built with Flutter and a native Media3 engine.
          </p>
        </div>
        <ul className="space-y-1 text-sm">
          <li><a className="link-draw inline-flex min-h-[44px] items-center text-muted" href={REPO}>Source on GitHub</a></li>
          <li><a className="link-draw inline-flex min-h-[44px] items-center text-muted" href={RELEASES}>Releases</a></li>
          <li><a className="link-draw inline-flex min-h-[44px] items-center text-muted" href={`${REPO}/blob/main/docs/PLAN.md`}>Implementation plan</a></li>
        </ul>
        <ul className="space-y-1 text-sm">
          <li><a className="link-draw inline-flex min-h-[44px] items-center text-muted" href={`${REPO}/blob/main/docs/DESIGN.md`}>Design spec</a></li>
          <li><a className="link-draw inline-flex min-h-[44px] items-center text-muted" href={`${REPO}/issues`}>Report an issue</a></li>
        </ul>
      </div>
      <div className="wrap flex flex-col gap-2 border-t border-line py-6 font-mono text-[11px] text-muted sm:flex-row sm:justify-between">
        <span>© 2026 CleanCut</span>
        <span>Fonts: Manrope, JetBrains Mono, Cairo, Anton (SIL OFL). Demo footage is drawn in code.</span>
      </div>
    </footer>
  )
}
