import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { useMemo, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Heading, Reveal } from '../lib/motion'
import { EASE_OUT, SPRING_SNAP, staggerItem, staggerParent } from '../lib/motion-tokens'
import Ground from './Ground'
import { AppIcon } from './Icon'

/* A spec sheet, not a demo: the numbers and lists behind the tools above.
   Source: CleanCut README.md and docs/PLAN.md on main (phases 0–8A merged). */

type Spec = { icon: string; title: string; value: string; detail: string; items?: string[]; perf?: boolean }
type Group = { id: string; label: string; specs: Spec[] }

const GROUPS: Group[] = [
  {
    id: 'editing',
    label: 'Editing',
    specs: [
      { icon: 'cut', title: 'Clip operations', value: '5', detail: 'Trim with 48 dp handles, split at the playhead, duplicate, delete, long-press to reorder.' },
      { icon: 'speed', title: 'Constant speed', value: '0.1×–10×', detail: 'Geometric ruler with a Keep pitch toggle through Media3 SpeedParameters.' },
      { icon: 'speed', title: 'Speed curves', value: '64 steps', detail: 'Up to 10 points in log-speed space; Dart and Kotlin evaluate the same 64 constant-speed steps.', items: ['Montage', 'Hero', 'Bullet', 'Flash in', 'Flash out', 'Custom'], perf: true },
      { icon: 'transform', title: 'Keyframes', value: '6 props', detail: 'Position, scale, rotation, opacity, blur and mask parameters, with eased interpolation.' },
      { icon: 'redo', title: 'Undo and redo', value: 'every edit', detail: 'Immutable EditCommands; a slider drag or preview gesture coalesces into one step.' },
    ],
  },
  {
    id: 'look',
    label: 'Look',
    specs: [
      { icon: 'color', title: '3D LUT filters', value: '12', detail: 'Bundled .cube files in Cinematic, Film, Vivid and B&W packs, with live intensity.' },
      { icon: 'sliders', title: 'Adjustments', value: '10', detail: 'One custom OpenGL ES shader.', items: ['Exposure', 'Brightness', 'Contrast', 'Saturation', 'Warmth', 'Tint', 'Highlights', 'Shadows', 'Sharpen', 'Vignette'] },
      { icon: 'mask', title: 'SDF masks', value: '6', detail: 'Feather, invert and keyframes, with handles on the preview.', items: ['Linear', 'Mirror', 'Circle', 'Rectangle', 'Heart', 'Star'] },
      { icon: 'blur', title: 'Gaussian blur', value: 'separable', detail: 'Whole-clip blur that can be keyframed.' },
      { icon: 'transition', title: 'Transitions', value: '14', detail: 'Dissolve, fades, circle, four slides, four wipes, zoom in and out. Overlap 0.1 s to 3.0 s, Apply to all.' },
    ],
  },
  {
    id: 'layers',
    label: 'Layers and text',
    specs: [
      { icon: 'layers', title: 'Overlay lanes', value: 'multi-lane', detail: 'Photo and video picture-in-picture with straight-alpha GPU compositing; video overlays start muted.' },
      { icon: 'effects', title: 'Clip animations', value: 'In · Out · Combo', detail: 'Fade, zoom, slide, spin, Ken Burns, pan and drift, layered over keyframes.' },
      { icon: 'text', title: 'Fonts', value: '24', detail: '13 Latin and 11 Arabic + Latin families, all SIL OFL, licences listed in the app.' },
      { icon: 'text', title: 'Arabic and RTL', value: 'FIRSTSTRONG_LTR', detail: 'StaticLayout shaping, cursive-safe letter spacing, direction that follows the first strong letter.' },
      { icon: 'edit', title: 'Text style', value: '8A', detail: 'Font filters, colour with keyframed opacity, bold, italic, underline, alignment, size and spacing.' },
    ],
  },
  {
    id: 'formats',
    label: 'Formats',
    specs: [
      { icon: 'folder_open', title: 'Input', value: 'video + photo', detail: 'Through the Android Photo Picker; media is referenced by content URI, not copied.' },
      { icon: 'aspect_ratio', title: 'Canvas ratios', value: '7', detail: 'Fill modes Fit, Fill and Stretch.', items: ['Original', '9:16', '16:9', '1:1', '4:5', '3:4', '4:3'] },
      { icon: 'crop', title: 'Crop presets', value: '8', detail: 'Plus mirror, flip, 90° turns and a −180° to 180° fine ruler.', items: ['Free', '1:1', '9:16', '16:9', '3:4', '4:3', '2:1', '4:5'] },
      { icon: 'film', title: 'Project file', value: 'JSON v8', detail: 'Atomic, versioned saves with forward migrations from every schema since v1.' },
      { icon: 'info', title: 'Export targets', value: 'phase 10', detail: '720p, 1080p and 4K at 24, 30 or 60 fps, checked against MediaCodecList. Not in builds yet.' },
    ],
  },
  {
    id: 'engine',
    label: 'Performance',
    specs: [
      { icon: 'settings', title: 'One pixel pipeline', value: 'Media3', detail: 'Preview and export read the same native composition, so the preview never approximates.', perf: true },
      { icon: 'effects', title: 'Live look swaps', value: '0 rebuilds', detail: 'Style, transform, filter, mask, transition type and text edits swap GPU state in place.', perf: true },
      { icon: 'film', title: 'Native caches', value: 'disk', detail: 'Thumbnail strips and waveforms are extracted in Kotlin and cached on disk.', perf: true },
      { icon: 'info', title: 'Exact time', value: 'int µs', detail: 'Whole-microsecond times in the model, so trims, splits and ramps never drift.', perf: true },
      { icon: 'settings', title: 'Tests', value: '582', detail: 'Dart unit and widget tests, plus JUnit tests for engine planning; analyzer at 0 issues.', perf: true },
    ],
  },
]

export default function SpecsSection() {
  const [tab, setTab] = useState(GROUPS[0].id)
  const [query, setQuery] = useState('')
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const idx = GROUPS.findIndex((g) => g.id === tab)

  const q = query.trim().toLowerCase()
  const shown = useMemo(() => {
    if (!q) return GROUPS[idx].specs
    return GROUPS.flatMap((g) => g.specs).filter((s) => [s.title, s.value, s.detail, ...(s.items ?? [])].join(' ').toLowerCase().includes(q))
  }, [q, idx])

  const onKey = (e: ReactKeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!d) return
    e.preventDefault()
    const n = (idx + d + GROUPS.length) % GROUPS.length
    setTab(GROUPS[n].id)
    refs.current[n]?.focus()
  }

  return (
    <section id="specs" className="screen border-t border-line bg-surface">
      <Ground pattern="grid" glow="left" focus="30% 0%" />
      <div className="wrap relative">
        <Reveal className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
          <Heading n="05" label="Specs">The spec sheet, by the numbers</Heading>
          <p className="max-w-[48ch] text-[17px] leading-relaxed text-muted lg:justify-self-end">
            Every count here comes from the code on main. Pick a group, or search across all of them for a format, preset or shape.
          </p>
        </Reveal>

        <Reveal delay={0.06} className="mt-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <LayoutGroup id="spec-tabs">
            <div role="tablist" aria-label="Spec groups" onKeyDown={onKey} className="-mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:px-0">
              {GROUPS.map((g, k) => {
                const active = !q && g.id === tab
                return (
                  <button
                    key={g.id}
                    ref={(el) => { refs.current[k] = el }}
                    type="button"
                    role="tab"
                    aria-selected={g.id === tab}
                    aria-controls="spec-panel"
                    tabIndex={g.id === tab ? 0 : -1}
                    onClick={() => { setTab(g.id); setQuery('') }}
                    className={`press relative min-h-[44px] shrink-0 rounded-full px-4 text-sm font-semibold transition-colors duration-200 ${active ? 'text-accent-ink' : 'text-muted hover:text-ink'}`}
                  >
                    {active && <motion.span layoutId="spec-pill" className="absolute inset-0 rounded-full bg-accent" transition={SPRING_SNAP} />}
                    <span className="relative">{g.label}</span>
                  </button>
                )
              })}
            </div>
          </LayoutGroup>
          <label className="relative block lg:w-[300px]">
            <span className="sr-only">Search the spec sheet</span>
            <svg viewBox="0 0 24 24" aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth={2}>
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search: 9:16, Heart, LUT…"
              className="min-h-[44px] w-full rounded-full border border-line bg-raised pr-4 pl-11 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none"
            />
          </label>
        </Reveal>

        <div id="spec-panel" role="tabpanel" aria-label={q ? `Results for ${query}` : GROUPS[idx].label} className="mt-8 min-h-[420px]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.ul
              key={q ? `q:${q}` : tab}
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
              variants={staggerParent(0.045, 0)}
              initial="hidden"
              animate="show"
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
            >
              {shown.map((s, k) => (
                <motion.li key={s.title} variants={staggerItem} className={`flex ${!q && k === 0 ? 'lg:col-span-2' : ''}`}>
                  <div className="lift spot flex w-full flex-col rounded-[14px] border border-line bg-bg p-5">
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-raised">
                      <AppIcon name={s.icon} className="size-[22px]" />
                    </span>
                    {s.perf && <span className="rounded-full border border-mint/40 px-2 py-0.5 font-mono text-[10px] text-mint">perf</span>}
                  </div>
                  <p className="mt-4 font-mono text-2xl font-semibold tracking-tight text-accent">{s.value}</p>
                  <h3 className="mt-1 text-[16px] font-bold tracking-[-0.02em]">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{s.detail}</p>
                  {s.items && (
                    <ul className="mt-auto flex flex-wrap gap-1.5 pt-4">
                      {s.items.map((it) => (
                        <li key={it} className={`rounded-md border px-2 py-0.5 font-mono text-[11px] ${q && it.toLowerCase().includes(q) ? 'border-accent text-ink' : 'border-line text-muted'}`}>
                          {it}
                        </li>
                      ))}
                    </ul>
                  )}
                  </div>
                </motion.li>
              ))}
              {!shown.length && (
                <motion.li variants={staggerItem} className="col-span-full rounded-[14px] border border-dashed border-line p-8 text-center text-sm text-muted">
                  Nothing on the sheet matches “{query}”. Try a ratio, a shape or a filter pack.
                </motion.li>
              )}
            </motion.ul>
          </AnimatePresence>
        </div>
        <motion.p className="mt-6 font-mono text-[11px] text-muted" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.4, ease: EASE_OUT }}>
          Stack: Flutter 3.47.9 · Riverpod 3 · Pigeon · Kotlin · AndroidX Media3 1.11.1 · OpenGL ES 2.0/3.0
        </motion.p>
      </div>
    </section>
  )
}
