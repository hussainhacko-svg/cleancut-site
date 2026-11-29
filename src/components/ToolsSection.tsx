import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { LUTS, thumb } from '../lib/scenes'
import Ground from './Ground'
import { AppIcon, Glyph } from './Icon'
import { Heading, Reveal, Stagger, StaggerItem } from '../lib/motion'

function Card({ icon, title, body, children }: { icon: string; title: string; body: string; children: React.ReactNode }) {
  return (
    <StaggerItem className="flex">
    <article className="lift spot flex w-full flex-col rounded-[14px] border border-line bg-surface p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-raised">
          <AppIcon name={icon} className="size-[22px]" />
        </span>
        <h3 className="text-[17px] leading-tight font-bold tracking-[-0.02em]">{title}</h3>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">{body}</p>
      <div className="mt-4 flex flex-1 flex-col justify-end">{children}</div>
    </article>
    </StaggerItem>
  )
}

const Frame = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <div className={`relative aspect-video overflow-hidden rounded-[10px] bg-black ${className}`}>{children}</div>
)

/* ---------- Filters ---------- */
function FiltersDemo() {
  const [lut, setLut] = useState('film_gold')
  const img = useMemo(() => thumb('dunes', 3, 400, 225), [])
  return (
    <>
      <Frame>
        {/* Each grade is its own pre-filtered layer; switching crossfades opacity
            (compositor) instead of transitioning filter (repaint every frame). */}
        {LUTS.filter((l) => l.id !== 'none').map((l) => (
          <img
            key={l.id}
            src={img}
            alt=""
            className={`xfade absolute inset-0 h-full w-full object-cover ${lut === l.id ? 'opacity-100' : 'opacity-0'}`}
            style={{ filter: l.css }}
          />
        ))}
      </Frame>
      <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:thin]">
        {LUTS.filter((l) => l.id !== 'none').map((l) => (
          <button key={l.id} type="button" aria-pressed={lut === l.id} onClick={() => setLut(l.id)} className="chip press">
            {l.name}
          </button>
        ))}
      </div>
    </>
  )
}

/* ---------- Masks ---------- */
const SHAPES = ['Linear', 'Mirror', 'Circle', 'Rectangle', 'Heart', 'Star'] as const
type Shape = (typeof SHAPES)[number]
function shapeEl(s: Shape) {
  const cx = 200
  const cy = 112
  switch (s) {
    case 'Linear':
      return <rect x={-200} y={cy} width={800} height={400} transform={`rotate(-12 ${cx} ${cy})`} />
    case 'Mirror':
      return <rect x={-200} y={cy - 38} width={800} height={76} transform={`rotate(-12 ${cx} ${cy})`} />
    case 'Circle':
      return <circle cx={cx} cy={cy} r={74} />
    case 'Rectangle':
      return <rect x={cx - 110} y={cy - 62} width={220} height={124} rx={6} />
    case 'Heart':
      return <path transform={`translate(${cx - 80} ${cy - 74}) scale(6.7)`} d="M12 21s-8-5.2-10.2-10A5.6 5.6 0 0 1 12 5.6 5.6 5.6 0 0 1 22.2 11C20 15.8 12 21 12 21z" />
    case 'Star':
      return (
        <path
          transform={`translate(${cx - 84} ${cy - 86}) scale(7)`}
          d="M12 2l2.9 6.6 7.1.7-5.4 4.8 1.6 7L12 17.4 5.8 21.1l1.6-7L2 9.3l7.1-.7z"
        />
      )
  }
}
function MaskDemo() {
  const [shape, setShape] = useState<Shape>('Heart')
  const [feather, setFeather] = useState(8)
  const [invert, setInvert] = useState(false)
  const fg = useMemo(() => thumb('coast', 6, 400, 225), [])
  const bg = useMemo(() => thumb('city', 3, 400, 225), [])
  return (
    <>
      <Frame>
        <svg viewBox="0 0 400 225" className="h-full w-full">
          <defs>
            <filter id="feather" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation={feather} />
            </filter>
            <mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="225">
              <rect width="400" height="225" fill={invert ? 'white' : 'black'} />
              <g fill={invert ? 'black' : 'white'} filter="url(#feather)">
                {shapeEl(shape)}
              </g>
            </mask>
          </defs>
          <image href={bg} width="400" height="225" preserveAspectRatio="xMidYMid slice" opacity={0.55} />
          <image href={fg} width="400" height="225" preserveAspectRatio="xMidYMid slice" mask="url(#m)" />
        </svg>
      </Frame>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {SHAPES.map((s) => (
          <button key={s} type="button" aria-pressed={shape === s} onClick={() => setShape(s)} className="chip press">
            {s}
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-3 text-xs text-muted">
        <label className="flex flex-1 items-center gap-2">
          Feather
          <input type="range" min={0} max={24} value={feather} onChange={(e) => setFeather(Number(e.target.value))} className="flex-1" />
        </label>
        <button type="button" aria-pressed={invert} onClick={() => setInvert((v) => !v)} className="chip press">
          Invert
        </button>
      </div>
    </>
  )
}

/* ---------- Transitions ---------- */
const TRANSITIONS: { name: string; a?: Keyframe[]; b: Keyframe[]; cover?: string }[] = [
  { name: 'Dissolve', b: [{ opacity: 0 }, { opacity: 1 }] },
  { name: 'Fade black', b: [{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], a: [{ opacity: 1 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }], cover: '#000' },
  { name: 'Fade white', b: [{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], a: [{ opacity: 1 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }], cover: '#fff' },
  { name: 'Circle', b: [{ clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)' }] },
  { name: 'Slide left', b: [{ transform: 'translateX(100%)' }, { transform: 'none' }], a: [{ transform: 'none' }, { transform: 'translateX(-100%)' }] },
  { name: 'Slide right', b: [{ transform: 'translateX(-100%)' }, { transform: 'none' }], a: [{ transform: 'none' }, { transform: 'translateX(100%)' }] },
  { name: 'Slide up', b: [{ transform: 'translateY(100%)' }, { transform: 'none' }], a: [{ transform: 'none' }, { transform: 'translateY(-100%)' }] },
  { name: 'Slide down', b: [{ transform: 'translateY(-100%)' }, { transform: 'none' }], a: [{ transform: 'none' }, { transform: 'translateY(100%)' }] },
  { name: 'Wipe left', b: [{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0)' }] },
  { name: 'Wipe right', b: [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }] },
  { name: 'Wipe up', b: [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }] },
  { name: 'Wipe down', b: [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }] },
  { name: 'Zoom in', b: [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], a: [{ transform: 'none' }, { transform: 'scale(1.4)' }] },
  { name: 'Zoom out', b: [{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'none' }], a: [{ transform: 'none' }, { transform: 'scale(.7)' }] },
]
function TransitionDemo() {
  const [cur, setCur] = useState('Circle')
  const [flip, setFlip] = useState(false)
  const aRef = useRef<HTMLImageElement>(null)
  const bRef = useRef<HTMLImageElement>(null)
  const coverRef = useRef<HTMLDivElement>(null)
  const imgs = useMemo(() => [thumb('coast', 3, 400, 225), thumb('city', 4, 400, 225)], [])
  const run = (name: string) => {
    setCur(name)
    const tr = TRANSITIONS.find((t) => t.name === name)!
    const opts: KeyframeAnimationOptions = { duration: 900, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' }
    const next = !flip
    setFlip(next)
    // b = incoming image
    const inc = next ? bRef.current : aRef.current
    const outg = next ? aRef.current : bRef.current
    if (!inc || !outg) return
    inc.style.zIndex = '2'
    outg.style.zIndex = '1'
    inc.animate(tr.b, opts)
    if (tr.a) outg.animate(tr.a, opts)
    if (tr.cover && coverRef.current) {
      coverRef.current.style.background = tr.cover
      coverRef.current.animate([{ opacity: 0 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], opts)
    }
  }
  return (
    <>
      <Frame>
        <img ref={aRef} src={imgs[0]} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ zIndex: flip ? 1 : 2 }} />
        <img ref={bRef} src={imgs[1]} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ zIndex: flip ? 2 : 1 }} />
        <div ref={coverRef} className="pointer-events-none absolute inset-0 z-[3] opacity-0" />
      </Frame>
      <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:thin]">
        {TRANSITIONS.map((t) => (
          <button key={t.name} type="button" aria-pressed={cur === t.name} onClick={() => run(t.name)} className="chip press">
            {t.name}
          </button>
        ))}
      </div>
    </>
  )
}

/* ---------- Text ---------- */
const FONTS = [
  { name: 'Cairo', css: 'var(--font-arabic)' },
  { name: 'Manrope', css: 'var(--font-sans)' },
  { name: 'Anton', css: 'var(--font-display)' },
  { name: 'JetBrains Mono', css: 'var(--font-mono)' },
]
function firstStrongRtl(s: string) {
  for (const ch of s) {
    if (/[֐-ࣿיִ-﷿ﹰ-﻿]/.test(ch)) return true
    if (/[A-Za-zÀ-ɏ]/.test(ch)) return false
  }
  return false
}
function TextDemo() {
  const [text, setText] = useState('يوم على البحر')
  const [font, setFont] = useState('Cairo')
  const rtl = firstStrongRtl(text)
  const img = useMemo(() => thumb('coast', 7, 400, 225), [])
  return (
    <>
      <Frame>
        <img src={img} alt="" className="h-full w-full object-cover" />
        <div className="absolute inset-0 grid place-items-center p-4">
          <span
            dir={rtl ? 'rtl' : 'ltr'}
            className="max-w-full text-center text-[clamp(22px,4vw,34px)] leading-tight font-bold break-words text-white [text-shadow:0_2px_16px_rgba(0,0,0,.55)]"
            style={{ fontFamily: FONTS.find((f) => f.name === font)?.css }}
          >
            {text || ' '}
          </span>
        </div>
        <span className="absolute top-2 right-2 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[10px] text-signal">{rtl ? 'RTL' : 'LTR'}</span>
      </Frame>
      <label className="mt-3 block">
        <span className="sr-only">Text layer</span>
        <input
          dir="auto"
          value={text}
          maxLength={40}
          onChange={(e) => setText(e.target.value)}
          className="h-11 w-full rounded-lg border border-line bg-raised px-3 text-sm text-ink outline-none focus:border-accent"
        />
      </label>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {FONTS.map((f) => (
          <button key={f.name} type="button" aria-pressed={font === f.name} onClick={() => setFont(f.name)} className="chip press" style={{ fontFamily: f.css }}>
            {f.name}
          </button>
        ))}
      </div>
    </>
  )
}

/* ---------- Keyframes ---------- */
type Key = { t: number; x: number; y: number; s: number }
const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2)
function sample(keys: Key[], t: number) {
  const ks = [...keys].sort((a, b) => a.t - b.t)
  if (t <= ks[0].t) return ks[0]
  for (let i = 0; i < ks.length - 1; i++) {
    const a = ks[i]
    const b = ks[i + 1]
    if (t <= b.t) {
      const k = ease((t - a.t) / (b.t - a.t))
      return { t, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, s: a.s + (b.s - a.s) * k }
    }
  }
  return ks[ks.length - 1]
}
function KeyframeDemo() {
  const [keys, setKeys] = useState<Key[]>([
    { t: 0, x: 0.22, y: 0.7, s: 0.8 },
    { t: 3, x: 0.75, y: 0.32, s: 1.25 },
  ])
  const [t, setT] = useState(1.2)
  const [playing, setPlaying] = useState(false)
  const frame = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ w: 0, h: 0 })
  // measured before first paint so the layer never jumps from 0,0
  useLayoutEffect(() => {
    const el = frame.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const drag = useRef<{ x: number; y: number; k: Key } | null>(null)
  const bg = useMemo(() => thumb('dunes', 5, 400, 225), [])
  const p = sample(keys, t)
  const at = keys.findIndex((k) => Math.abs(k.t - t) < 0.08)

  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      setT((v) => {
        const n = v + dt
        if (n >= 3) {
          setPlaying(false)
          return 3
        }
        return n
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing])

  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    setPlaying(false)
    drag.current = { x: e.clientX, y: e.clientY, k: { ...p, t } }
  }
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    const r = frame.current?.getBoundingClientRect()
    if (!d || !r) return
    const nk: Key = {
      t: at >= 0 ? keys[at].t : t,
      x: Math.min(0.95, Math.max(0.05, d.k.x + (e.clientX - d.x) / r.width)),
      y: Math.min(0.92, Math.max(0.08, d.k.y + (e.clientY - d.y) / r.height)),
      s: d.k.s,
    }
    setKeys((cur) => {
      const i = cur.findIndex((k) => Math.abs(k.t - nk.t) < 0.08)
      if (i >= 0) return cur.map((k, j) => (j === i ? nk : k))
      if (cur.length >= 6) return cur
      return [...cur, nk]
    })
  }
  const toggleKey = () => {
    if (at >= 0) {
      if (keys.length > 2) setKeys((cur) => cur.filter((_, j) => j !== at))
    } else if (keys.length < 6) {
      setKeys((cur) => [...cur, { ...p, t }])
    }
  }

  return (
    <>
      <Frame>
        <div ref={frame} className="absolute inset-0">
          <img src={bg} alt="" className="h-full w-full object-cover opacity-70" />
          <div
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={() => (drag.current = null)}
            className="absolute top-0 left-0 flex h-[34%] w-[26%] cursor-grab touch-none items-center justify-center rounded-md border-2 border-white bg-lane-overlay/80 text-[11px] font-bold text-white shadow-lg active:cursor-grabbing"
            style={{ transform: `translate(${p.x * box.w}px, ${p.y * box.h}px) translate(-50%, -50%) scale(${p.s})`, willChange: 'transform' }}
          >
            Drag me
          </div>
        </div>
      </Frame>
      <div className="mt-3 flex items-center gap-2">
        <button type="button" aria-label={playing ? 'Pause' : 'Play keyframes'} onClick={() => { if (t >= 3) setT(0); setPlaying((v) => !v) }} className="press grid size-11 shrink-0 place-items-center rounded-full bg-raised">
          <Glyph name={playing ? 'pause' : 'play'} className="size-4" />
        </button>
        <div className="relative flex-1">
          <input type="range" min={0} max={3} step={0.01} value={t} aria-label="Keyframe time" onChange={(e) => { setPlaying(false); setT(Number(e.target.value)) }} className="w-full" />
          <div className="pointer-events-none absolute inset-x-[8px] -top-2.5 h-3">
            {keys.map((k, i) => (
              <span key={i} className="absolute size-2.5 -translate-x-1/2 rotate-45 bg-signal" style={{ left: `${(k.t / 3) * 100}%` }} />
            ))}
          </div>
        </div>
        <button type="button" aria-label={at >= 0 ? 'Remove keyframe' : 'Add keyframe'} onClick={toggleKey} className="press grid size-11 shrink-0 place-items-center rounded-full bg-raised font-mono text-lg text-signal">
          {at >= 0 ? '◆' : '◇'}
        </button>
      </div>
    </>
  )
}

/* ---------- Clip animation ---------- */
const ANIMS: { group: string; name: string; k: Keyframe[]; ms: number }[] = [
  { group: 'In', name: 'Fade', k: [{ opacity: 0 }, { opacity: 1 }], ms: 700 },
  { group: 'In', name: 'Zoom in', k: [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], ms: 700 },
  { group: 'In', name: 'Slide left', k: [{ transform: 'translateX(160%)' }, { transform: 'none' }], ms: 700 },
  { group: 'In', name: 'Spin', k: [{ transform: 'rotate(-180deg) scale(.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], ms: 800 },
  { group: 'Combo', name: 'Ken Burns in', k: [{ transform: 'scale(1)' }, { transform: 'scale(1.25) translate(4%, -3%)' }], ms: 2400 },
  { group: 'Combo', name: 'Pan left', k: [{ transform: 'translateX(18%)' }, { transform: 'translateX(-18%)' }], ms: 2400 },
  { group: 'Combo', name: 'Drift', k: [{ transform: 'rotate(-4deg) scale(1.02)' }, { transform: 'rotate(4deg) scale(1.08)' }], ms: 2400 },
]
function AnimationDemo() {
  const [cur, setCur] = useState('Zoom in')
  const pip = useRef<HTMLImageElement>(null)
  const bg = useMemo(() => thumb('city', 6, 400, 225), [])
  const fg = useMemo(() => thumb('coast', 5, 240, 135), [])
  const run = (name: string) => {
    setCur(name)
    const a = ANIMS.find((x) => x.name === name)!
    pip.current?.animate(a.k, { duration: a.ms, easing: a.group === 'In' ? 'cubic-bezier(0.23, 1, 0.32, 1)' : 'ease-in-out', fill: 'none' })
  }
  return (
    <>
      <Frame>
        <img src={bg} alt="" className="h-full w-full object-cover" />
        <div className="absolute inset-0 grid place-items-center">
          <img ref={pip} src={fg} alt="" className="w-1/2 rounded-md border-2 border-white/90 shadow-2xl" />
        </div>
      </Frame>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {ANIMS.map((a) => (
          <button key={a.name} type="button" aria-pressed={cur === a.name} onClick={() => run(a.name)} className="chip press">
            <span className="font-mono text-[10px] text-muted">{a.group}</span>
            {a.name}
          </button>
        ))}
      </div>
    </>
  )
}

export default function ToolsSection() {
  return (
    <section id="tools" className="screen border-t border-line">
      <Ground pattern="dots" glow="right" focus="80% 0%" tone="signal" />
      <div className="wrap relative">
        <Reveal className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
          <Heading n="03" label="Tools">Tools in the editor dock</Heading>
          <p className="max-w-[48ch] text-[17px] leading-relaxed text-muted lg:justify-self-end">
            Each tool below is a working copy of the one in the app. On the phone, every slider also takes a typed value
            and a reset, and every edit is one undo step.
          </p>
        </Reveal>
        <Stagger gap={0.07} className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card icon="color" title="Grade with 12 LUT filters" body="Cinematic, Film, Vivid and B&W packs as bundled .cube 3D LUTs, with live intensity.">
            <FiltersDemo />
          </Card>
          <Card icon="mask" title="Mask with six shapes" body="Signed-distance masks with on-preview handles, feather, invert and keyframes.">
            <MaskDemo />
          </Card>
          <Card icon="transition" title="Cut between clips with 14 transitions" body="A/B-roll compositing with equal-power audio crossfades, 0.1 s to 3.0 s long.">
            <TransitionDemo />
          </Card>
          <Card icon="text" title="Type Arabic and Latin text" body="Direction follows the first strong letter. 24 bundled fonts, 11 of them Arabic.">
            <TextDemo />
          </Card>
          <Card icon="transform" title="Keyframe position and scale" body="Drag the layer at any time to set a key. Position, scale, rotation, opacity, blur and masks animate.">
            <KeyframeDemo />
          </Card>
          <Card icon="layers" title="Animate photo and video overlays" body="Picture-in-picture lanes with In, Out and Combo presets, Ken Burns included.">
            <AnimationDemo />
          </Card>
        </Stagger>
      </div>
    </section>
  )
}
