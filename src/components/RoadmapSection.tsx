import { motion } from 'motion/react'
import { useState } from 'react'
import { Collapse, Heading, Reveal, Stagger, StaggerItem } from '../lib/motion'
import Ground from './Ground'
import { EASE_OUT } from '../lib/motion-tokens'

type Status = 'done' | 'next' | 'planned'
const PHASES: { id: string; name: string; status: Status; scope: string }[] = [
  { id: '0', name: 'Foundation', status: 'done', scope: 'Android-only Flutter setup on FVM, very_good_analysis, GitHub Actions CI.' },
  { id: '1', name: 'App shell and model', status: 'done', scope: 'Immutable project model, EditCommand undo/redo, JSON autosave, Home screen.' },
  { id: '2', name: 'Native engine', status: 'done', scope: 'Pigeon bridge, Media3 CompositionPlayer into a Flutter Texture, thumbnail and waveform caches.' },
  { id: '3', name: 'Editor and timeline', status: 'done', scope: 'Phone and tablet layouts, ruler, pinch zoom, magnetic snapping, contextual dock.' },
  { id: '4', name: 'Editing and Flow', status: 'done', scope: 'Trim, split, duplicate, delete, reorder, 0.1× to 10× speed and 64-step speed curves.' },
  { id: '5', name: 'Transform and style', status: 'done', scope: 'Aspect ratios, crop, transform gizmo, fit modes, backgrounds, borders, opacity, keyframes.' },
  { id: '6', name: 'Filters and effects', status: 'done', scope: '12 LUTs, 10 colour adjustments, Gaussian blur, six SDF masks, 14 transitions.' },
  { id: '7', name: 'Photos and layers', status: 'done', scope: 'Multi-lane picture-in-picture overlays and In, Out and Combo clip animations.' },
  { id: '8A', name: 'Text and fonts', status: 'done', scope: 'Text tracks, Arabic and RTL editing, 24 SIL OFL fonts, basic styles.' },
  { id: '8B', name: 'Advanced text style', status: 'next', scope: 'Gradient fill, stroke, shadow, background box with corner radius, saved style presets.' },
  { id: '8C', name: 'Text motion', status: 'planned', scope: 'Fade, typewriter, slide, pop, bounce, wave and blur-in, with Arabic-safe ligatures.' },
  { id: '9', name: 'Audio', status: 'planned', scope: 'Audio import, extract audio from video, volume keyframes, fades, voiceover.' },
  { id: '10', name: 'Export', status: 'planned', scope: '720p, 1080p and 4K at 24, 30 or 60 fps, foreground service, MediaStore save and share.' },
  { id: '11', name: 'Polish and release', status: 'planned', scope: '4K proxy media, TalkBack pass, onboarding, R8 and release signing.' },
]

const DOT: Record<Status, string> = { done: 'bg-mint', next: 'bg-signal', planned: 'bg-line' }
const WORD: Record<Status, string> = { done: 'Merged', next: 'Next', planned: 'Planned' }

export default function RoadmapSection() {
  const [open, setOpen] = useState('8B')
  const done = PHASES.filter((p) => p.status === 'done').length
  return (
    <section id="roadmap" className="screen border-t border-line">
      <Ground pattern="dots" glow="left" focus="15% 30%" tone="mint" />
      <div className="wrap relative grid gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <Reveal>
          <Heading n="06" label="Roadmap">Roadmap, phase by phase</Heading>
          <p className="mt-5 max-w-[42ch] text-[17px] leading-relaxed text-muted">
            CleanCut is built in public, one merged pull request per phase. Export arrives in phase 10; builds today edit,
            preview and autosave projects.
          </p>
          <div className="mt-8 max-w-sm">
            <div className="flex items-baseline justify-between font-mono text-sm">
              <span className="text-ink">
                {done} of {PHASES.length} phases merged
              </span>
              <span className="text-muted">{Math.round((done / PHASES.length) * 100)}%</span>
            </div>
            {/* segments fill left to right once, in phase order */}
            <motion.div className="mt-3 flex gap-1" initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.6 }} variants={{ show: { transition: { staggerChildren: 0.035, delayChildren: 0.2 } } }}>
              {PHASES.map((p) => (
                <motion.span
                  key={p.id}
                  variants={{ hidden: { scaleX: 0, opacity: 0 }, show: { scaleX: 1, opacity: 1, transition: { duration: 0.3, ease: EASE_OUT } } }}
                  className={`h-2 flex-1 origin-left rounded-full ${DOT[p.status]}`}
                />
              ))}
            </motion.div>
          </div>
        </Reveal>

        <Stagger as="ol" gap={0.03} className="divide-y divide-line border-y border-line">
          {PHASES.map((p) => {
            const isOpen = open === p.id
            return (
              <StaggerItem as="li" key={p.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`phase-${p.id}`}
                  onClick={() => setOpen(isOpen ? '' : p.id)}
                  className="group flex min-h-[48px] w-full items-center gap-4 py-2.5 text-left"
                >
                  <span className="w-8 font-mono text-xs text-muted">{p.id}</span>
                  <span className={`size-2 shrink-0 rounded-full ${DOT[p.status]} ${p.status === 'planned' ? 'ring-1 ring-muted/50' : ''}`} />
                  <span className={`flex-1 text-[15px] font-semibold transition-colors duration-200 ease-[ease] ${p.status === 'planned' ? 'text-muted group-hover:text-ink' : ''}`}>
                    {p.name}
                  </span>
                  <span className="font-mono text-[11px] text-muted">{WORD[p.status]}</span>
                  <motion.span className="text-muted" aria-hidden animate={{ rotate: isOpen ? 45 : 0 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }}>
                    +
                  </motion.span>
                </button>
                <Collapse open={isOpen} id={`phase-${p.id}`}>
                  <p className="pr-8 pb-3 pl-12 text-sm leading-relaxed text-muted">{p.scope}</p>
                </Collapse>
              </StaggerItem>
            )
          })}
        </Stagger>
      </div>
    </section>
  )
}
