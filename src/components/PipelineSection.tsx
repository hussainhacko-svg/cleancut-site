import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { useMemo, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react'
import { LUTS, thumb } from '../lib/scenes'
import type { SceneId } from '../lib/scenes'
import { Heading, Reveal, Stagger, StaggerItem } from '../lib/motion'
import Ground from './Ground'
import { EASE_OUT, SPRING_SNAP } from '../lib/motion-tokens'
import { Glyph } from './Icon'

/* How a clip travels from the Photo Picker to the screen, step by step.
   Every label and number below is taken from the CleanCut repo (README, PLAN.md, the Kotlin engine). */

type Step = { id: string; n: string; title: string; layer: string; body: string; facts: string[] }
const STEPS: Step[] = [
  {
    id: 'import',
    n: '01',
    title: 'Pick media',
    layer: 'Kotlin · Photo Picker',
    body: 'Videos and photos come in through the Android system Photo Picker. The project keeps each content URI; the file itself is never copied.',
    facts: ['No storage permission', 'MediaStore content URIs', 'MIME type resolved per URI'],
  },
  {
    id: 'edit',
    n: '02',
    title: 'Edit the model',
    layer: 'Dart · pure domain',
    body: 'Every change is an immutable EditCommand on a pure-Dart project. Times are whole microseconds, and the project autosaves atomically as JSON.',
    facts: ['int µs, no float drift', 'Undo/redo with gesture coalescing', 'Schema v8, migrates from v1'],
  },
  {
    id: 'bridge',
    n: '03',
    title: 'Cross the bridge',
    layer: 'Pigeon · typed calls',
    body: 'composition_mapper turns the project into a CompositionSpec and sends it over a generated Pigeon API. A look change skips the rebuild and swaps GPU state in place.',
    facts: ['pigeons/engine.dart', 'No MethodChannel strings', 'Live look swaps'],
  },
  {
    id: 'plan',
    n: '04',
    title: 'Plan sequences',
    layer: 'Kotlin · CompositionPlan',
    body: 'A pure-Kotlin planner validates the timeline and lays it out as one sequence, or several when overlays and transitions need A/B-roll compositing.',
    facts: ['JVM unit-tested', 'Single or multi-sequence', 'Equal-power audio crossfades'],
  },
  {
    id: 'render',
    n: '05',
    title: 'Render on the GPU',
    layer: 'OpenGL ES · Media3 effects',
    body: 'Media3Composer builds the composition. ClipRenderEffect applies LUT, adjust, blur, mask, border and transition as one effect per clip; TextRenderEffect draws text from cached textures.',
    facts: ['12 .cube 3D LUTs', '10 adjustments in one shader', 'StaticLayout BiDi text'],
  },
  {
    id: 'output',
    n: '06',
    title: 'Preview, then export',
    layer: 'CompositionPlayer · Transformer',
    body: 'The preview plays that composition into a Flutter Texture today. Export will hand the same composition to Media3 Transformer in phase 10.',
    facts: ['SurfaceProducer → Texture', 'Export: phase 10', 'Same pixels both ways'],
  },
]

/* ---------- Live previews, one per step ---------- */

const Pane = ({ children, label }: { children: ReactNode; label: string }) => (
  <div className="flex h-full flex-col">
    <span className="font-mono text-[11px] text-muted">{label}</span>
    <div className="mt-3 flex flex-1 flex-col">{children}</div>
  </div>
)

const MEDIA: { scene: SceneId; kind: 'video' | 'image'; mime: string; id: number }[] = [
  { scene: 'coast', kind: 'video', mime: 'video/mp4', id: 1000041 },
  { scene: 'city', kind: 'video', mime: 'video/mp4', id: 1000057 },
  { scene: 'dunes', kind: 'image', mime: 'image/jpeg', id: 1000063 },
]

function ImportPreview() {
  const [picked, setPicked] = useState<number[]>([1000041, 1000063])
  const thumbs = useMemo(() => Object.fromEntries(MEDIA.map((m) => [m.scene, thumb(m.scene, 2, 240, 135)])), [])
  const toggle = (id: number) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
  return (
    <Pane label="Photo Picker · tap to pick">
      <div className="grid grid-cols-3 gap-2">
        {MEDIA.map((m) => {
          const on = picked.includes(m.id)
          return (
            <button
              key={m.id}
              type="button"
              aria-pressed={on}
              aria-label={`${on ? 'Unpick' : 'Pick'} ${m.scene} ${m.kind}`}
              onClick={() => toggle(m.id)}
              className="press relative aspect-video overflow-hidden rounded-[10px] bg-black"
            >
              <img src={thumbs[m.scene]} alt="" className={`xfade h-full w-full object-cover ${on ? 'opacity-100' : 'opacity-45'}`} />
              <motion.span
                className="absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full bg-accent text-accent-ink"
                initial={false}
                animate={{ scale: on ? 1 : 0.6, opacity: on ? 1 : 0 }}
                transition={SPRING_SNAP}
              >
                <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth={3} aria-hidden>
                  <path d="M5 12l5 5 9-10" />
                </svg>
              </motion.span>
              <span className="absolute bottom-1 left-1.5 font-mono text-[10px] text-white/85">{m.kind}</span>
            </button>
          )
        })}
      </div>
      <ul className="mt-4 space-y-1.5 font-mono text-[11.5px]">
        <AnimatePresence initial={false}>
          {MEDIA.filter((m) => picked.includes(m.id)).map((m) => (
            <motion.li
              key={m.id}
              layout="position"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8, transition: { duration: 0.14 } }}
              transition={{ duration: 0.24, ease: EASE_OUT }}
              className="flex items-center justify-between gap-3 rounded-lg border border-line bg-raised px-3 py-2"
            >
              <span className="truncate text-ink">content://media/picker/0/…/{m.id}</span>
              <span className="shrink-0 text-muted">{m.mime}</span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <p className="mt-auto pt-4 font-mono text-[11px] text-mint">
        {picked.length} referenced · 0 bytes copied
      </p>
    </Pane>
  )
}

const US = 1_000_000
function EditPreview() {
  // clip boundaries in integer microseconds, like the domain model
  const [cuts, setCuts] = useState<number[]>([0, 6 * US])
  const [history, setHistory] = useState<number[][]>([])
  const [head, setHead] = useState(2_400_000)
  const total = 6 * US
  const canSplit = cuts.every((c) => Math.abs(c - head) > 200_000)
  const split = () => {
    if (!canSplit) return
    setHistory((h) => [...h, cuts])
    setCuts((c) => [...c, head].sort((a, b) => a - b))
  }
  const undo = () => {
    const prev = history.at(-1)
    if (!prev) return
    setCuts(prev)
    setHistory((h) => h.slice(0, -1))
  }
  const clips = cuts.slice(0, -1).map((s, i) => ({ s, e: cuts[i + 1] }))
  return (
    <Pane label="Project model · drag the playhead, then split">
      <div className="relative h-12 rounded-[10px] bg-black/40">
        <div className="absolute inset-y-1.5 inset-x-0 flex gap-[3px] px-1">
          <AnimatePresence initial={false}>
            {clips.map((c) => (
              <motion.div
                key={c.s}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={SPRING_SNAP}
                className="h-full rounded-md border border-lane-video/60 bg-lane-video/25"
                style={{ flexGrow: c.e - c.s, flexBasis: 0 }}
              />
            ))}
          </AnimatePresence>
        </div>
        <div className="pointer-events-none absolute inset-y-0 w-[2px] bg-ink" style={{ left: `${(head / total) * 100}%` }} />
      </div>
      <label className="mt-3 flex items-center gap-3 font-mono text-[11px] text-muted">
        <span className="sr-only">Playhead</span>
        <input type="range" min={0} max={total} step={33_333} value={head} onChange={(e) => setHead(Number(e.target.value))} className="flex-1" />
        <span className="tnum w-24 text-right text-ink">{head.toLocaleString('en-US')} µs</span>
      </label>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={split} disabled={!canSplit} className="chip press disabled:opacity-40">
          <Glyph name="plus" className="size-3.5" /> Split at playhead
        </button>
        <button type="button" onClick={undo} disabled={!history.length} className="chip press disabled:opacity-40">
          <Glyph name="undo" className="size-3.5" /> Undo
        </button>
      </div>
      <pre className="mt-4 overflow-x-auto rounded-lg border border-line bg-raised p-3 font-mono text-[11px] leading-relaxed text-muted">
        <span className="text-signal">"schemaVersion"</span>: 8,{'\n'}
        <span className="text-signal">"clips"</span>: [{'\n'}
        {clips.map((c, i) => (
          <span key={c.s}>
            {'  '}{'{ '}<span className="text-ink">"startUs"</span>: <span className="tnum text-accent">{c.s}</span>,{' '}
            <span className="text-ink">"endUs"</span>: <span className="tnum text-accent">{c.e}</span>{' }'}
            {i < clips.length - 1 ? ',' : ''}
            {'\n'}
          </span>
        ))}
        ]
      </pre>
      <p className="mt-auto pt-3 font-mono text-[11px] text-muted">
        {history.length} command{history.length === 1 ? '' : 's'} on the undo stack
      </p>
    </Pane>
  )
}

function BridgePreview() {
  const [log, setLog] = useState<{ id: number; kind: 'look' | 'plan' }[]>([])
  const [rebuilds, setRebuilds] = useState(1)
  const n = useRef(0)
  const send = (kind: 'look' | 'plan') => {
    n.current += 1
    setLog((l) => [{ id: n.current, kind }, ...l].slice(0, 3))
    if (kind === 'plan') setRebuilds((r) => r + 1)
  }
  const last = log[0]
  return (
    <Pane label="Dart → Kotlin over Pigeon">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
        <div className="rounded-[10px] border border-line bg-raised px-2 py-3">
          <span className="font-mono text-[10px] text-muted">Dart</span>
          <p className="text-[13px] font-bold">CompositionSpec</p>
        </div>
        <div className="relative h-[2px] w-12 overflow-hidden rounded-full bg-line sm:w-20">
          <AnimatePresence>
            {last && (
              <motion.span
                key={last.id}
                className={`absolute inset-y-0 left-0 w-4 rounded-full ${last.kind === 'look' ? 'bg-mint' : 'bg-accent'}`}
                initial={{ x: -16 }}
                animate={{ x: 96 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5, ease: EASE_OUT }}
              />
            )}
          </AnimatePresence>
        </div>
        <div className="rounded-[10px] border border-accent/50 bg-raised px-2 py-3">
          <span className="font-mono text-[10px] text-muted">Kotlin</span>
          <p className="text-[13px] font-bold">EngineHost</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => send('look')} className="chip press">Change the filter</button>
        <button type="button" onClick={() => send('plan')} className="chip press">Move a clip</button>
      </div>
      <ul className="mt-4 min-h-[118px] space-y-1.5 font-mono text-[11.5px]">
        <AnimatePresence initial={false} mode="popLayout">
          {log.map((e) => (
            <motion.li
              key={e.id}
              layout
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="flex justify-between gap-3 rounded-lg border border-line bg-raised px-3 py-2"
            >
              <span className="text-ink">{e.kind === 'look' ? 'look swap · GPU state' : 'new CompositionPlan'}</span>
              <span className={e.kind === 'look' ? 'text-mint' : 'text-accent'}>{e.kind === 'look' ? 'player kept' : 'player rebuilt'}</span>
            </motion.li>
          ))}
        </AnimatePresence>
        {!log.length && <li className="px-3 py-2 text-muted">Send a change to see which path it takes.</li>}
      </ul>
      <p className="mt-auto pt-3 font-mono text-[11px] text-muted">
        player builds: <span className="tnum text-ink">{rebuilds}</span>
      </p>
    </Pane>
  )
}

function Lane({ name, tone, show, children }: { name: string; tone: string; show: boolean; children: ReactNode }) {
  return (
  <AnimatePresence initial={false}>
    {show && (
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        exit={{ opacity: 0, height: 0 }}
        transition={{ duration: 0.26, ease: EASE_OUT }}
        className="overflow-hidden"
      >
        <div className="flex items-center gap-3 pb-1.5">
          <span className={`w-16 shrink-0 font-mono text-[10px] ${tone}`}>{name}</span>
          <div className="relative h-6 flex-1">{children}</div>
        </div>
      </motion.div>
    )}
    </AnimatePresence>
  )
}

function PlanPreview() {
  const [overlay, setOverlay] = useState(false)
  const [transition, setTransition] = useState(false)
  const [text, setText] = useState(true)
  const seqs = 1 + (overlay ? 1 : 0) + (transition ? 1 : 0)
  return (
    <Pane label="CompositionPlan · toggle layers">
      <div className="rounded-[10px] bg-black/40 p-3">
        <Lane name="text" tone="text-lane-text" show={text}>
          <div className="absolute inset-y-0 left-[30%] w-[35%] rounded-md bg-lane-text/30 ring-1 ring-lane-text/60" />
        </Lane>
        <Lane name="overlay" tone="text-lane-overlay" show={overlay}>
          <div className="absolute inset-y-0 left-[12%] w-[40%] rounded-md bg-lane-overlay/25 ring-1 ring-lane-overlay/60" />
        </Lane>
        <Lane name="seq B" tone="text-accent" show={transition}>
          <div className="absolute inset-y-0 left-[46%] right-0 rounded-md bg-lane-video/20 ring-1 ring-lane-video/50" />
        </Lane>
        <div className="flex items-center gap-3">
          <span className="w-16 shrink-0 font-mono text-[10px] text-accent">main</span>
          <div className="relative flex h-6 flex-1 gap-[3px]">
            <motion.div layout transition={SPRING_SNAP} className="rounded-md bg-lane-video/30 ring-1 ring-lane-video/60" style={{ flex: transition ? 0.54 : 0.5 }} />
            <motion.div layout transition={SPRING_SNAP} className="rounded-md bg-lane-video/30 ring-1 ring-lane-video/60" style={{ flex: transition ? 0.46 : 0.5, opacity: transition ? 0.35 : 1 }} />
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" aria-pressed={text} onClick={() => setText((v) => !v)} className="chip press">Text layer</button>
        <button type="button" aria-pressed={overlay} onClick={() => setOverlay((v) => !v)} className="chip press">Photo overlay</button>
        <button type="button" aria-pressed={transition} onClick={() => setTransition((v) => !v)} className="chip press">Dissolve between clips</button>
      </div>
      <dl className="mt-auto grid grid-cols-2 gap-3 pt-5 font-mono text-[11.5px]">
        <div className="rounded-lg border border-line bg-raised px-3 py-2">
          <dt className="text-muted">sequences</dt>
          <dd className="mt-0.5 text-lg text-ink">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={seqs} className="tnum inline-block" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ duration: 0.2, ease: EASE_OUT }}>
                {seqs}
              </motion.span>
            </AnimatePresence>
          </dd>
        </div>
        <div className="rounded-lg border border-line bg-raised px-3 py-2">
          <dt className="text-muted">mode</dt>
          <dd className="mt-0.5 text-[13px] leading-7 text-ink">{seqs > 1 ? 'multi-sequence' : 'single sequence'}</dd>
        </div>
      </dl>
    </Pane>
  )
}

const STAGES = [
  { id: 'lut', name: 'LUT', css: '' },
  { id: 'adjust', name: 'Adjust', css: 'contrast(1.12) saturate(1.15)' },
  { id: 'blur', name: 'Blur', css: 'blur(2px)' },
  { id: 'mask', name: 'Mask', css: '' },
  { id: 'border', name: 'Border', css: '' },
  { id: 'text', name: 'Text', css: '' },
] as const
type StageId = (typeof STAGES)[number]['id']

function RenderPreview() {
  const [on, setOn] = useState<StageId[]>(['lut', 'mask', 'text'])
  const img = useMemo(() => thumb('coast', 3, 480, 270), [])
  const lut = LUTS.find((l) => l.id === 'film_gold')?.css ?? ''
  const has = (id: StageId) => on.includes(id)
  const filter = [has('lut') ? lut : '', ...STAGES.filter((s) => s.css && has(s.id)).map((s) => s.css)].filter(Boolean).join(' ') || 'none'
  const toggle = (id: StageId) => setOn((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]))
  return (
    <Pane label="ClipRenderEffect + TextRenderEffect · toggle stages">
      <div className="relative aspect-video overflow-hidden rounded-[10px] bg-black">
        <motion.div
          className="absolute inset-0"
          initial={false}
          animate={{ scale: has('border') ? 0.9 : 1, borderRadius: has('border') ? 10 : 0 }}
          transition={SPRING_SNAP}
          style={{ overflow: 'hidden', outline: has('border') ? '3px solid #f3f4f6' : 'none' }}
        >
          <img
            src={img}
            alt=""
            className="h-full w-full object-cover"
            style={{
              filter,
              WebkitMaskImage: has('mask') ? 'radial-gradient(circle at 50% 50%, black 42%, transparent 62%)' : undefined,
              maskImage: has('mask') ? 'radial-gradient(circle at 50% 50%, black 42%, transparent 62%)' : undefined,
            }}
          />
        </motion.div>
        <AnimatePresence>
          {has('text') && (
            <motion.p
              key="t"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4, transition: { duration: 0.14 } }}
              transition={{ duration: 0.26, ease: EASE_OUT }}
              className="absolute inset-x-0 bottom-[12%] text-center font-arabic text-xl font-bold text-white [text-shadow:0_2px_12px_rgba(0,0,0,.6)]"
              dir="auto"
            >
              على الشاطئ · On the coast
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {STAGES.map((s, i) => (
          <span key={s.id} className="flex items-center gap-1.5">
            <button type="button" aria-pressed={has(s.id)} onClick={() => toggle(s.id)} className="chip press">
              {s.name}
            </button>
            {i < STAGES.length - 1 && <span aria-hidden className="text-[10px] text-muted">→</span>}
          </span>
        ))}
      </div>
      <p className="mt-auto pt-3 font-mono text-[11px] text-muted">
        {on.length} of {STAGES.length} stages on · one ClipRenderEffect per clip
      </p>
    </Pane>
  )
}

function OutputPreview() {
  const [tab, setTab] = useState<'preview' | 'export'>('preview')
  const [res, setRes] = useState('1080p')
  const [fps, setFps] = useState('30')
  return (
    <Pane label="Same composition, two consumers">
      <LayoutGroup id="output-tabs">
        <div role="tablist" aria-label="Output" className="relative flex w-fit rounded-full border border-line bg-raised p-1">
          {(['preview', 'export'] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`relative min-h-[36px] rounded-full px-4 text-[13px] font-semibold transition-colors duration-200 ${tab === t ? 'text-accent-ink' : 'text-muted hover:text-ink'}`}
            >
              {tab === t && <motion.span layoutId="output-pill" className="absolute inset-0 rounded-full bg-accent" transition={SPRING_SNAP} />}
              <span className="relative">{t === 'preview' ? 'Preview · live' : 'Export · phase 10'}</span>
            </button>
          ))}
        </div>
      </LayoutGroup>
      <AnimatePresence mode="wait" initial={false}>
        {tab === 'preview' ? (
          <motion.div key="p" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.2, ease: EASE_OUT }} className="mt-4 space-y-2 font-mono text-[11.5px]">
            {['Media3 CompositionPlayer', 'SurfaceProducer', 'Flutter Texture'].map((s, i) => (
              <div key={s} className="flex items-center gap-3 rounded-lg border border-line bg-raised px-3 py-2.5">
                <span className="text-muted">{i + 1}</span>
                <span className="flex-1 text-ink">{s}</span>
                <span className="size-1.5 rounded-full bg-mint" />
              </div>
            ))}
            <p className="pt-1 text-mint">Running in every build today.</p>
          </motion.div>
        ) : (
          <motion.div key="e" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.2, ease: EASE_OUT }} className="mt-4">
            <p className="font-mono text-[11px] text-muted">Resolution</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {['720p', '1080p', '4K'].map((r) => (
                <button key={r} type="button" aria-pressed={res === r} onClick={() => setRes(r)} className="chip press">{r}</button>
              ))}
            </div>
            <p className="mt-3 font-mono text-[11px] text-muted">Frame rate</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {['24', '30', '60'].map((f) => (
                <button key={f} type="button" aria-pressed={fps === f} onClick={() => setFps(f)} className="chip press">{f} fps</button>
              ))}
            </div>
            <p className="mt-4 rounded-lg border border-dashed border-record/50 px-3 py-2.5 font-mono text-[11.5px] text-record">
              {res} · {fps} fps → Transformer, foreground service, MediaStore save. Planned for phase 10, not in builds yet.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </Pane>
  )
}

const PREVIEWS: Record<string, () => ReactNode> = {
  import: ImportPreview,
  edit: EditPreview,
  bridge: BridgePreview,
  plan: PlanPreview,
  render: RenderPreview,
  output: OutputPreview,
}

export default function PipelineSection() {
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const go = (next: number, focus = false) => {
    const n = (next + STEPS.length) % STEPS.length
    setDir(n > i ? 1 : -1)
    setI(n)
    if (focus) tabs.current[n]?.focus()
  }
  const onKey = (e: ReactKeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1, true) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1, true) }
    if (e.key === 'Home') { e.preventDefault(); go(0, true) }
    if (e.key === 'End') { e.preventDefault(); go(STEPS.length - 1, true) }
  }
  const step = STEPS[i]
  const Preview = PREVIEWS[step.id]

  return (
    <section id="pipeline" className="screen border-t border-line">
      <Ground pattern="dots" glow="left" focus="20% 10%" />
      <div className="wrap relative">
        <Reveal className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
          <Heading n="01" label="Pipeline">From the Photo Picker to the frame on screen</Heading>
          <p className="max-w-[48ch] text-[17px] leading-relaxed text-muted lg:justify-self-end">
            Six stages carry a clip through CleanCut. Step through them and try each one: the panels run the same rules as the app.
          </p>
        </Reveal>

        {/* step rail */}
        <LayoutGroup id="pipeline-steps">
          <div className="relative mt-12">
            <div aria-hidden className="absolute top-[22px] right-[8%] left-[8%] hidden h-[2px] rounded-full bg-line md:block">
              <motion.div
                className="h-full origin-left rounded-full bg-accent"
                animate={{ scaleX: i / (STEPS.length - 1) }}
                transition={{ type: 'spring', stiffness: 180, damping: 28 }}
              />
            </div>
            <Stagger as="div" gap={0.05} className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-6 md:overflow-visible md:px-0 md:pb-0 [scrollbar-width:none]">
              <div role="tablist" aria-label="Pipeline stages" onKeyDown={onKey} className="contents">
                {STEPS.map((s, k) => {
                  const active = k === i
                  const done = k < i
                  return (
                    <StaggerItem key={s.id} className="snap-start">
                      <button
                        ref={(el) => { tabs.current[k] = el }}
                        type="button"
                        role="tab"
                        id={`pipe-tab-${s.id}`}
                        aria-selected={active}
                        aria-controls="pipe-panel"
                        tabIndex={active ? 0 : -1}
                        onClick={() => go(k)}
                        className="press group relative flex min-h-[44px] w-full min-w-[128px] flex-col items-center gap-2.5 rounded-[12px] px-2 pt-0 pb-3 text-center md:min-w-0"
                      >
                        <span
                          className={`relative grid size-11 place-items-center rounded-full border font-mono text-[13px] transition-colors duration-200 ${
                            active ? 'border-accent text-accent-ink' : done ? 'border-accent/60 bg-surface text-accent' : 'border-line bg-surface text-muted group-hover:text-ink'
                          }`}
                        >
                          {active && <motion.span layoutId="pipe-dot" className="absolute inset-[-1px] rounded-full bg-accent" transition={SPRING_SNAP} />}
                          <span className="relative">{s.n}</span>
                        </span>
                        <span className={`text-[13.5px] font-semibold leading-tight transition-colors duration-200 ${active ? 'text-ink' : 'text-muted group-hover:text-ink'}`}>{s.title}</span>
                        {active && <motion.span layoutId="pipe-underline" className="absolute inset-x-6 bottom-0 h-[2px] rounded-full bg-accent" transition={SPRING_SNAP} />}
                      </button>
                    </StaggerItem>
                  )
                })}
              </div>
            </Stagger>
          </div>
        </LayoutGroup>

        {/* panel */}
        <Reveal delay={0.1} className="mt-8">
          <div
            id="pipe-panel"
            role="tabpanel"
            aria-labelledby={`pipe-tab-${step.id}`}
            className="grid grid-cols-1 overflow-hidden rounded-[22px] border border-line bg-surface lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
          >
            <div className="flex min-w-0 flex-col border-b border-line p-6 sm:p-8 lg:border-r lg:border-b-0">
              <AnimatePresence mode="wait" initial={false} custom={dir}>
                <motion.div
                  key={step.id}
                  custom={dir}
                  initial={{ opacity: 0, x: dir * 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: dir * -16, transition: { duration: 0.14 } }}
                  transition={{ duration: 0.3, ease: EASE_OUT }}
                >
                  <span className="font-mono text-xs text-accent">{step.layer}</span>
                  <h3 className="mt-2 text-[28px] leading-tight font-extrabold tracking-[-0.03em]">{step.title}</h3>
                  <p className="mt-4 max-w-[46ch] text-[15.5px] leading-relaxed text-muted">{step.body}</p>
                  <motion.ul className="mt-6 space-y-2" variants={{ show: { transition: { staggerChildren: 0.05, delayChildren: 0.08 } } }} initial="hidden" animate="show">
                    {step.facts.map((f) => (
                      <motion.li
                        key={f}
                        variants={{ hidden: { opacity: 0, x: 10 * dir }, show: { opacity: 1, x: 0, transition: { duration: 0.28, ease: EASE_OUT } } }}
                        className="flex items-center gap-2.5 font-mono text-[12.5px] text-ink"
                      >
                        <span className="size-1.5 rounded-full bg-accent" />
                        {f}
                      </motion.li>
                    ))}
                  </motion.ul>
                </motion.div>
              </AnimatePresence>
              <div className="mt-auto flex items-center gap-2 pt-8">
                <button type="button" onClick={() => go(i - 1)} aria-label="Previous stage" className="press grid size-11 place-items-center rounded-full border border-line hover:border-muted">
                  <Glyph name="chevron" className="size-[18px]" />
                </button>
                <button type="button" onClick={() => go(i + 1)} aria-label="Next stage" className="press grid size-11 place-items-center rounded-full border border-line hover:border-muted">
                  <Glyph name="chevron" className="size-[18px] rotate-180" />
                </button>
                <span className="ml-2 font-mono text-xs text-muted tnum">
                  {step.n} / {String(STEPS.length).padStart(2, '0')}
                </span>
              </div>
            </div>
            <div className="min-h-[420px] min-w-0 p-5 sm:p-7">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={step.id}
                  className="h-full"
                  initial={{ opacity: 0, y: 12, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.99, transition: { duration: 0.14 } }}
                  transition={{ duration: 0.32, ease: EASE_OUT }}
                >
                  <Preview />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
