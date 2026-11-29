import { Glyph } from './Icon'
import { motion } from 'motion/react'
import { Heading, Magnetic, Reveal, Stagger, StaggerItem } from '../lib/motion'
import Ground from './Ground'
import { LATEST, RELEASES, REPO } from '../lib/format'

const RELEASES_LIST = [
  { tag: 'v0.02a', label: 'Latest', date: '28 Nov 2026', href: `${REPO}/releases/tag/v0.02a`, latest: true },
  { tag: 'v0.01', label: 'Pre-release', date: '27 Nov 2026', href: `${REPO}/releases/tag/v0.01`, latest: false },
]

export default function DownloadSection() {
  return (
    <section id="download" className="screen overflow-hidden border-t border-line">
      <Ground pattern="grid" glow="center" focus="50% 100%" />
      <div className="wrap relative grid gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center">
        <Reveal>
          <Heading n="08" label="Download" className="text-[44px] leading-[0.98] font-extrabold tracking-[-0.045em] text-balance sm:text-6xl lg:text-7xl">
            Builds for Android 10 and up
          </Heading>
          <p className="mt-6 max-w-[44ch] text-[17px] leading-relaxed text-muted">
            Every release is tagged on GitHub. Install it on a phone or tablet running Android 10 (API 29) or newer; media
            comes in through the system Photo Picker, with no storage permission.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Magnetic className="w-full sm:w-auto">
              <a href={LATEST} className="btn btn-solid w-full">
                <Glyph name="download" className="size-[18px]" />
                Get the latest build
              </a>
            </Magnetic>
            <a href={RELEASES} className="btn btn-line">
              See every release
            </a>
          </div>
        </Reveal>

        <Stagger as="ul" gap={0.07} className="grid gap-3">
          {RELEASES_LIST.map((r) => (
            <StaggerItem as="li" key={r.tag}>
              <a
                href={r.href}
                className={`lift spot group flex min-h-[88px] items-center gap-4 rounded-[14px] border bg-surface px-5 py-4 ${r.latest ? 'border-accent/50' : 'border-line'}`}
              >
                <span className="font-mono text-2xl font-semibold tracking-tight">{r.tag}</span>
                <span className="flex flex-1 flex-col">
                  <span className={`text-sm font-semibold ${r.latest ? 'text-accent' : 'text-muted'}`}>{r.label}</span>
                  <span className="font-mono text-xs text-muted">{r.date}</span>
                </span>
                <Glyph name="arrow" className="size-5 text-muted transition-[transform,color] duration-200 ease-[var(--ease-out)] group-hover:translate-x-1 group-hover:text-ink" />
              </a>
            </StaggerItem>
          ))}
          <StaggerItem as="li" className="rounded-[14px] border border-line px-5 py-4">
            <dl className="grid grid-cols-2 gap-y-2 font-mono text-xs">
              <dt className="text-muted">Platform</dt>
              <dd className="text-right">Android 10+ · API 29</dd>
              <dt className="text-muted">Engine</dt>
              <dd className="text-right">AndroidX Media3 1.11.1</dd>
              <dt className="text-muted">UI</dt>
              <dd className="text-right">Flutter 3.47.9 · Material 3</dd>
              <dt className="text-muted">Package</dt>
              <dd className="text-right">com.hussainhacko.cleancut</dd>
            </dl>
          </StaggerItem>
        </Stagger>
      </div>

      {/* Type moment: the name, outlined, fills left to right with a clip-path wipe
          the first time it is seen (compositor-friendly, once). */}
      <div aria-hidden className="wrap relative mt-20 select-none sm:mt-28">
        <motion.div
          className="relative text-center text-[clamp(64px,18.5vw,264px)] leading-[0.82] font-extrabold tracking-[-0.06em] whitespace-nowrap"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.6 }}
        >
          <motion.span
            className="block text-transparent [-webkit-text-stroke:1px_var(--color-line)]"
            variants={{ hidden: { opacity: 1 }, show: { opacity: 0, transition: { duration: 0.6, delay: 1.3 } } }}
          >
            CleanCut
          </motion.span>
          <motion.span
            className="wordmark-fill absolute inset-0 block bg-gradient-to-b from-ink/90 via-accent/50 to-transparent bg-clip-text text-transparent"
            variants={{
              hidden: { clipPath: 'inset(0 100% 0 0)' },
              show: { clipPath: 'inset(0 0% 0 0)', transition: { duration: 1.6, ease: [0.77, 0, 0.175, 1] } },
            }}
          >
            CleanCut
          </motion.span>
        </motion.div>
      </div>
    </section>
  )
}
