import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import { drawScene, LUTS, lutCss, SCENES, thumb } from '../lib/scenes'
import type { LutId, SceneId } from '../lib/scenes'
import { speedLabel, timecode } from '../lib/format'
import { AppIcon, Glyph } from './Icon'

type Clip = { id: string; scene: SceneId; srcIn: number; srcOut: number; speed: number }
type Doc = { clips: Clip[]; lut: LutId; intensity: number }
type Hist = { doc: Doc; past: Doc[]; future: Doc[] }
type Action =
  | { type: 'commit'; doc: Doc }
  | { type: 'live'; doc: Doc }
  | { type: 'checkpoint'; before: Doc }
  | { type: 'undo' }
  | { type: 'redo' }

let nextId = 4
const uid = () => `c${nextId++}`

const INITIAL: Doc = {
  clips: [
    { id: 'c1', scene: 'coast', srcIn: 0.5, srcOut: 6.5, speed: 1 },
    { id: 'c2', scene: 'city', srcIn: 1, srcOut: 6, speed: 1 },
    { id: 'c3', scene: 'dunes', srcIn: 0, srcOut: 5, speed: 1 },
  ],
  lut: 'none',
  intensity: 0.8,
}

function reducer(h: Hist, a: Action): Hist {
  switch (a.type) {
    case 'commit':
      return { doc: a.doc, past: [...h.past, h.doc].slice(-60), future: [] }
    case 'live':
      return { ...h, doc: a.doc }
    case 'checkpoint':
      return { ...h, past: [...h.past, a.before].slice(-60), future: [] }
    case 'undo': {
      const prev = h.past[h.past.length - 1]
      if (!prev) return h
      return { doc: prev, past: h.past.slice(0, -1), future: [h.doc, ...h.future] }
    }
    case 'redo': {
      const next = h.future[0]
      if (!next) return h
      return { doc: next, past: [...h.past, h.doc], future: h.future.slice(1) }
    }
  }
}

const dur = (c: Clip) => (c.srcOut - c.srcIn) / c.speed
const MIN_LEN = 0.4
const SPEEDS = [0.25, 0.5, 1, 1.5, 2, 4]
type Panel = null | 'speed' | 'filters'

export default function EditorSim() {
  const [hist, dispatch] = useReducer(reducer, { doc: INITIAL, past: [], future: [] })
  const { doc } = hist
  const [rawT, setT] = useState(2.2)
  const [playing, setPlaying] = useState(false)
  const [selected, setSelected] = useState<string | null>('c1')
  const [panel, setPanel] = useState<Panel>(null)
  const [pps, setPps] = useState(56)
  const [vw, setVw] = useState(600)
  const [snapKey, setSnapKey] = useState(0)

  const starts = useMemo(() => {
    const out: number[] = []
    let acc = 0
    for (const c of doc.clips) {
      out.push(acc)
      acc += dur(c)
    }
    return out
  }, [doc.clips])
  const total = useMemo(() => doc.clips.reduce((a, c) => a + dur(c), 0), [doc.clips])

  // the playhead stays inside the timeline after edits
  const t = Math.min(rawT, total)
  const tRef = useRef(t)
  const totalRef = useRef(total)
  useEffect(() => {
    tRef.current = t
    totalRef.current = total
  }, [t, total])

  const indexAt = useCallback(
    (time: number) => {
      for (let i = doc.clips.length - 1; i >= 0; i--) if (time >= starts[i] - 1e-6) return i
      return 0
    },
    [doc.clips.length, starts],
  )

  // playback
  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      let nt = tRef.current + dt
      if (nt >= totalRef.current) nt = 0
      setT(nt)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing])

  // preview render
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const offRef = useRef<HTMLCanvasElement | null>(null)
  useEffect(() => {
    const cv = canvasRef.current
    if (!cv) return
    const ctx = cv.getContext('2d')
    if (!ctx) return
    if (!offRef.current) {
      offRef.current = document.createElement('canvas')
      offRef.current.width = cv.width
      offRef.current.height = cv.height
    }
    const off = offRef.current
    const octx = off.getContext('2d')
    if (!octx) return
    const i = indexAt(Math.min(t, total - 1e-4))
    const c = doc.clips[i]
    const src = c.srcIn + (t - starts[i]) * c.speed
    drawScene(octx, c.scene, src, off.width, off.height)
    ctx.filter = 'none'
    ctx.globalAlpha = 1
    ctx.drawImage(off, 0, 0)
    if (doc.lut !== 'none') {
      ctx.filter = lutCss(doc.lut)
      ctx.globalAlpha = doc.intensity
      ctx.drawImage(off, 0, 0)
      ctx.filter = 'none'
      ctx.globalAlpha = 1
    }
  }, [t, doc, starts, total, indexAt])

  // timeline viewport width
  const viewRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = viewRef.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => {
      setVw(e.contentRect.width)
      if (e.contentRect.width < 480) setPps((p) => Math.min(p, 40))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // ---- edits ----
  const target = () => {
    const id = selected ?? doc.clips[indexAt(t)]?.id
    return doc.clips.findIndex((c) => c.id === id)
  }

  const split = () => {
    const i = indexAt(t)
    const c = doc.clips[i]
    const local = t - starts[i]
    if (local < 0.2 || dur(c) - local < 0.2) return
    const at = c.srcIn + local * c.speed
    const b: Clip = { ...c, id: uid(), srcIn: at }
    const clips = [...doc.clips]
    clips.splice(i, 1, { ...c, srcOut: at }, b)
    dispatch({ type: 'commit', doc: { ...doc, clips } })
    setSelected(b.id)
  }

  const remove = () => {
    const i = target()
    if (i < 0 || doc.clips.length < 2) return
    const clips = doc.clips.filter((_, k) => k !== i)
    dispatch({ type: 'commit', doc: { ...doc, clips } })
    setSelected(null)
  }

  const duplicate = () => {
    const i = target()
    if (i < 0) return
    const copy = { ...doc.clips[i], id: uid() }
    const clips = [...doc.clips]
    clips.splice(i + 1, 0, copy)
    dispatch({ type: 'commit', doc: { ...doc, clips } })
    setSelected(copy.id)
  }

  const addClip = () => {
    const order: SceneId[] = ['coast', 'city', 'dunes']
    const last = doc.clips[doc.clips.length - 1]
    const scene = order[(order.indexOf(last.scene) + 1) % 3]
    const c: Clip = { id: uid(), scene, srcIn: 0, srcOut: Math.min(4, SCENES[scene].duration), speed: 1 }
    dispatch({ type: 'commit', doc: { ...doc, clips: [...doc.clips, c] } })
    setSelected(c.id)
    setT(total)
  }

  const setSpeed = (v: number, live = false) => {
    const i = target()
    if (i < 0) return
    const c = doc.clips[i]
    // keep the playhead on the same source frame of this clip
    const local = Math.min(Math.max(t - starts[i], 0), dur(c))
    const clips = doc.clips.map((x, k) => (k === i ? { ...x, speed: v } : x))
    dispatch({ type: live ? 'live' : 'commit', doc: { ...doc, clips } })
    setSelected(c.id)
    setT(starts[i] + (local * c.speed) / v)
  }

  const openPanel = (p: Panel) => {
    if (p === 'speed' && !selected) setSelected(doc.clips[indexAt(t)].id)
    setPanel((cur) => (cur === p ? null : p))
  }

  // ---- timeline gestures ----
  const drag = useRef<{
    mode: 'scrub' | 'trim-l' | 'trim-r'
    x: number
    t0: number
    before: Doc
    clipId: string | null
    moved: boolean
    lastSnap: number | null
  } | null>(null)
  const pointers = useRef(new Map<number, number>())
  const pinch = useRef<{ d: number; pps: number } | null>(null)

  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = e.target as HTMLElement
    e.currentTarget.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, e.clientX)
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      pinch.current = { d: Math.abs(a - b) || 1, pps }
      drag.current = null
      return
    }
    if (pointers.current.size > 2) return
    const handle = el.closest<HTMLElement>('[data-handle]')
    const clipEl = el.closest<HTMLElement>('[data-clip]')
    setPlaying(false)
    drag.current = {
      mode: handle ? (handle.dataset.handle === 'l' ? 'trim-l' : 'trim-r') : 'scrub',
      x: e.clientX,
      t0: t,
      before: doc,
      clipId: handle?.dataset.for ?? clipEl?.dataset.clip ?? null,
      moved: false,
      lastSnap: null,
    }
  }

  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return
    pointers.current.set(e.pointerId, e.clientX)
    if (pinch.current && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      const d = Math.abs(a - b) || 1
      setPps(Math.min(140, Math.max(20, (pinch.current.pps * d) / pinch.current.d)))
      return
    }
    const g = drag.current
    if (!g) return
    const dx = e.clientX - g.x
    if (Math.abs(dx) > 3) g.moved = true
    if (g.mode === 'scrub') {
      let nt = Math.min(Math.max(g.t0 - dx / pps, 0), total)
      let snapped: number | null = null
      for (const edge of [...starts, total]) {
        if (Math.abs(edge - nt) * pps < 7) {
          nt = edge
          snapped = edge
          break
        }
      }
      if (snapped !== null && snapped !== g.lastSnap) setSnapKey((k) => k + 1)
      g.lastSnap = snapped
      setT(nt)
      return
    }
    const i = g.before.clips.findIndex((c) => c.id === g.clipId)
    if (i < 0) return
    const c0 = g.before.clips[i]
    const full = SCENES[c0.scene].duration
    const ds = (dx / pps) * c0.speed
    const c =
      g.mode === 'trim-r'
        ? { ...c0, srcOut: Math.min(full, Math.max(c0.srcIn + MIN_LEN, c0.srcOut + ds)) }
        : { ...c0, srcIn: Math.max(0, Math.min(c0.srcOut - MIN_LEN, c0.srcIn + ds)) }
    const clips = g.before.clips.map((x, k) => (k === i ? c : x))
    dispatch({ type: 'live', doc: { ...g.before, clips } })
    // show the trimmed edge, like the app seeks there on release
    let start = 0
    for (let k = 0; k < i; k++) start += dur(clips[k])
    setT(g.mode === 'trim-r' ? start + dur(c) : start)
  }

  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId)
    if (pointers.current.size < 2) pinch.current = null
    const g = drag.current
    drag.current = null
    if (!g) return
    if (g.mode === 'scrub' && !g.moved) {
      setSelected(g.clipId)
      if (!g.clipId) setPanel((p) => (p === 'speed' ? null : p))
    } else if (g.mode !== 'scrub' && g.moved) {
      dispatch({ type: 'checkpoint', before: g.before })
    }
  }

  useEffect(() => {
    const el = viewRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        setPps((p) => Math.min(140, Math.max(20, p * (e.deltaY < 0 ? 1.1 : 0.9))))
        return
      }
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
        e.preventDefault()
        const d = e.deltaX || e.deltaY
        setPlaying(false)
        setT((cur) => Math.min(Math.max(cur + d / pps, 0), totalRef.current))
      }
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [pps])

  const onKey = (e: ReactKeyboardEvent) => {
    if ((e.target as HTMLElement).closest('input, button')) {
      if (e.key !== ' ' || (e.target as HTMLElement).tagName === 'INPUT') return
    }
    const mod = e.metaKey || e.ctrlKey
    if (e.key === ' ') {
      e.preventDefault()
      setPlaying((p) => !p)
    } else if (mod && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      dispatch({ type: e.shiftKey ? 'redo' : 'undo' })
    } else if (!mod && e.key.toLowerCase() === 's') {
      split()
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      remove()
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      setPlaying(false)
      const step = (e.shiftKey ? 1 : 1 / 30) * (e.key === 'ArrowLeft' ? -1 : 1)
      setT((cur) => Math.min(Math.max(cur + step, 0), total))
    }
  }

  // ---- render ----
  const offset = vw / 2 - t * pps
  const sel = doc.clips.find((c) => c.id === selected) ?? null
  const tickEvery = pps < 34 ? 2 : 1
  const ticks = Array.from({ length: Math.floor(total / tickEvery) + 1 }, (_, k) => k * tickEvery)

  return (
    <div
      className="relative rounded-[22px] border border-line bg-[#0F1014] shadow-[0_40px_120px_-40px_rgba(54,197,240,.25)] outline-none select-none"
      tabIndex={0}
      onKeyDown={onKey}
      aria-label="Interactive CleanCut editor. Space plays, S splits, Control Z undoes, arrow keys step frames."
    >
      {/* top bar */}
      <div className="flex items-center justify-between gap-3 px-4 pt-3 pb-2">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <span className="grid size-8 place-items-center rounded-full bg-raised">
            <Glyph name="chevron" className="size-4 text-muted" />
          </span>
          Weekend reel
        </div>
        <span className="flex items-center gap-2 font-mono text-[11px] text-muted">
          <span className="size-1.5 rounded-full bg-mint" />
          Autosaved · {doc.clips.length} clips
        </span>
      </div>

      {/* preview + inspector */}
      <div className="grid gap-3 px-3 lg:grid-cols-[1fr_224px]">
        <div className="relative grid aspect-video place-items-center overflow-hidden rounded-xl bg-black lg:aspect-auto lg:h-[248px]">
          <canvas ref={canvasRef} width={640} height={360} className="h-full w-full object-contain" />
          <span className="absolute top-2 left-2 rounded-md bg-black/55 px-2 py-1 font-mono text-[10px] text-ink/80 backdrop-blur">
            {SCENES[doc.clips[indexAt(Math.min(t, total - 1e-4))].scene].name}
            {doc.lut !== 'none' && ` · ${LUTS.find((l) => l.id === doc.lut)?.name}`}
          </span>
        </div>
        <Inspector
          panel={panel}
          setPanel={setPanel}
          sel={sel}
          doc={doc}
          onSpeed={setSpeed}
          onSpeedStart={() => ({ ...doc })}
          onSpeedEnd={(before) => dispatch({ type: 'checkpoint', before })}
          onLut={(lut) => dispatch({ type: 'commit', doc: { ...doc, lut } })}
          onIntensity={(v, live) => dispatch({ type: live ? 'live' : 'commit', doc: { ...doc, intensity: v } })}
          onIntensityEnd={(before) => dispatch({ type: 'checkpoint', before })}
        />
      </div>

      {/* play row */}
      <div className="flex items-center gap-2 px-4 pt-3 pb-1">
        <span className="tnum min-w-[118px] font-mono text-xs text-muted">
          <span className="text-ink">{timecode(t)}</span> / {timecode(total)}
        </span>
        <div className="mx-auto flex items-center gap-1">
          <IconBtn label="Undo" disabled={!hist.past.length} onClick={() => dispatch({ type: 'undo' })}>
            <Glyph name="undo" className="size-[18px]" />
          </IconBtn>
          <button
            type="button"
            aria-label={playing ? 'Pause' : 'Play'}
            onClick={() => {
              if (!playing && t >= total - 0.01) setT(0)
              setPlaying((p) => !p)
            }}
            className="press grid size-11 place-items-center rounded-full bg-ink text-bg"
          >
            <Glyph name={playing ? 'pause' : 'play'} className="size-[18px]" />
          </button>
          <IconBtn label="Redo" disabled={!hist.future.length} onClick={() => dispatch({ type: 'redo' })}>
            <Glyph name="redo" className="size-[18px]" />
          </IconBtn>
        </div>
        <span className="hidden min-w-[118px] text-right font-mono text-[10px] text-muted sm:block">
          {Math.round(pps)} px/s
        </span>
      </div>

      {/* timeline */}
      <div
        ref={viewRef}
        className="relative h-[150px] cursor-grab touch-none overflow-hidden active:cursor-grabbing"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <div className="absolute inset-y-0 left-0" style={{ transform: `translateX(${offset}px)` }}>
          {/* ruler */}
          <div className="relative h-6">
            {ticks.map((s) => (
              <span
                key={s}
                className="absolute top-1 -translate-x-1/2 font-mono text-[10px] text-muted/80"
                style={{ left: s * pps }}
              >
                {s % (tickEvery * 2) === 0 ? `${s}s` : '·'}
              </span>
            ))}
          </div>
          {/* text lane */}
          <div className="relative h-6">
            <div
              className="absolute top-0.5 flex h-5 items-center rounded-md border border-lane-text bg-lane-text/30 px-2 text-[10px] font-semibold whitespace-nowrap text-ink"
              style={{ left: 0.6 * pps, width: Math.min(4.2, Math.max(total - 0.6, 0.5)) * pps }}
            >
              T&nbsp; Saturday by the sea
            </div>
          </div>
          {/* main video lane */}
          <div className="relative mt-1 h-[52px]">
            {doc.clips.map((c, i) => (
              <ClipBlock key={c.id} clip={c} left={starts[i] * pps} width={dur(c) * pps} selected={c.id === selected} />
            ))}
          </div>
          {/* audio lane */}
          <div className="relative mt-1.5 h-6">
            <div
              className="absolute top-0.5 flex h-5 items-center gap-[3px] overflow-hidden rounded-md border border-lane-audio/70 bg-lane-audio/20 px-1.5"
              style={{ left: 0, width: total * pps }}
            >
              {Array.from({ length: Math.max(1, Math.floor((total * pps) / 5)) }, (_, k) => (
                <span
                  key={k}
                  className="w-[2px] shrink-0 rounded-full bg-lane-audio/80"
                  style={{ height: `${25 + Math.abs(Math.sin(k * 0.7) * Math.cos(k * 0.23)) * 70}%` }}
                />
              ))}
            </div>
          </div>
        </div>
        {/* fixed centre playhead */}
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-0">
          <div className="absolute top-5 -left-[5px] size-[10px] rounded-full bg-ink" />
          <div className="absolute top-6 bottom-1 -left-px w-[2px] rounded bg-ink" />
          {snapKey > 0 && (
            <div
              key={snapKey}
              className="absolute top-6 bottom-1 -left-[3px] w-[6px] rounded bg-signal"
              style={{ animation: 'snap-flash 180ms var(--ease-out) forwards' }}
            />
          )}
        </div>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[#0F1014] to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#0F1014] to-transparent" />
      </div>

      {/* tool tray */}
      <div className="flex items-center gap-1 overflow-x-auto border-t border-line px-3 py-2 [scrollbar-width:none]">
        <button
          type="button"
          onClick={addClip}
          aria-label="Add a clip"
          className="press mr-1 grid size-[38px] shrink-0 place-items-center rounded-full bg-accent text-accent-ink"
        >
          <Glyph name="plus" className="size-5" />
        </button>
        <Tool icon="cut" label="Split" onClick={split} />
        <Tool icon="speed" label="Speed" onClick={() => openPanel('speed')} active={panel === 'speed'} />
        <Tool icon="effects" label="Filters" onClick={() => openPanel('filters')} active={panel === 'filters'} />
        <Tool icon="copy" label="Duplicate" onClick={duplicate} />
        <Tool icon="trash" label="Delete" onClick={remove} disabled={doc.clips.length < 2} />
      </div>
    </div>
  )
}

function ClipBlock({ clip, left, width, selected }: { clip: Clip; left: number; width: number; selected: boolean }) {
  const frames = Math.max(1, Math.ceil(width / 46))
  return (
    <div
      data-clip={clip.id}
      className={`absolute top-0 h-full overflow-hidden rounded-[10px] border-2 ${selected ? 'z-10 border-ink' : 'border-transparent'}`}
      style={{ left: left + 1, width: Math.max(width - 2, 4) }}
    >
      <div className="flex h-full">
        {Array.from({ length: frames }, (_, k) => {
          const src = clip.srcIn + ((k + 0.5) / frames) * (clip.srcOut - clip.srcIn)
          return <img key={k} src={thumb(clip.scene, src)} alt="" draggable={false} className="h-full w-[46px] shrink-0 object-cover" />
        })}
      </div>
      {selected && <div className="pointer-events-none absolute inset-0 bg-lane-video/25" />}
      {clip.speed !== 1 && (
        <span className="absolute bottom-1 left-1.5 rounded bg-black/70 px-1 font-mono text-[9px] text-signal">
          {speedLabel(clip.speed)}
        </span>
      )}
      {selected && (
        <>
          <span
            data-handle="l"
            data-for={clip.id}
            className="absolute inset-y-0 left-0 grid w-3.5 cursor-ew-resize place-items-center bg-ink"
            aria-hidden
          >
            <span className="h-4 w-[2px] rounded bg-bg" />
          </span>
          <span
            data-handle="r"
            data-for={clip.id}
            className="absolute inset-y-0 right-0 grid w-3.5 cursor-ew-resize place-items-center bg-ink"
            aria-hidden
          >
            <span className="h-4 w-[2px] rounded bg-bg" />
          </span>
        </>
      )}
    </div>
  )
}

function Tool({
  icon,
  label,
  onClick,
  active,
  disabled,
}: {
  icon: string
  label: string
  onClick: () => void
  active?: boolean
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={`press flex min-h-[52px] min-w-[64px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-2 text-[10px] font-semibold disabled:opacity-35 ${active ? 'bg-raised text-ink' : 'text-muted hover:text-ink'}`}
    >
      <AppIcon name={icon} className="size-[22px]" />
      {label}
    </button>
  )
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="press grid size-11 place-items-center rounded-full text-ink hover:bg-raised disabled:opacity-30"
    >
      {children}
    </button>
  )
}

function Inspector(props: {
  panel: Panel
  setPanel: (p: Panel) => void
  sel: Clip | null
  doc: Doc
  onSpeed: (v: number, live?: boolean) => void
  onSpeedStart: () => Doc
  onSpeedEnd: (before: Doc) => void
  onLut: (l: LutId) => void
  onIntensity: (v: number, live: boolean) => void
  onIntensityEnd: (before: Doc) => void
}) {
  const { panel, setPanel, sel, doc } = props
  const before = useRef<Doc | null>(null)
  const startLive = () => {
    before.current = props.onSpeedStart()
  }

  const head = (title: string) => (
    <div className="flex items-center justify-between border-b border-line pb-2">
      <span className="text-sm font-bold">{title}</span>
      <button type="button" aria-label="Close panel" onClick={() => setPanel(null)} className="press grid size-8 place-items-center rounded-full text-muted hover:bg-raised hover:text-ink">
        <Glyph name="close" className="size-4" />
      </button>
    </div>
  )

  let body: React.ReactNode
  if (panel === 'speed' && sel) {
    const pos = Math.log10(sel.speed)
    body = (
      <>
        {head('Speed')}
        <div className="mt-3 flex items-baseline justify-between">
          <span className="font-mono text-2xl font-semibold text-ink">{speedLabel(sel.speed)}</span>
          <span className="font-mono text-[11px] text-muted">{timecode(dur(sel))}</span>
        </div>
        <input
          type="range"
          min={-1}
          max={1}
          step={0.01}
          value={pos}
          aria-label="Clip speed"
          className="mt-3 w-full"
          onPointerDown={startLive}
          onChange={(e) => props.onSpeed(Math.round(10 ** Number(e.target.value) * 100) / 100, true)}
          onPointerUp={() => before.current && props.onSpeedEnd(before.current)}
        />
        <div className="mt-1 flex justify-between font-mono text-[10px] text-muted">
          <span>0.1×</span>
          <span>1×</span>
          <span>10×</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {SPEEDS.map((v) => (
            <button key={v} type="button" aria-pressed={Math.abs(sel.speed - v) < 0.01} onClick={() => props.onSpeed(v)} className="chip press !min-h-[30px] !px-2.5 font-mono !text-[11px]">
              {speedLabel(v)}
            </button>
          ))}
        </div>
      </>
    )
  } else if (panel === 'filters') {
    body = (
      <>
        {head('Filters')}
        <div className="mt-2 grid grid-cols-4 gap-1.5 lg:grid-cols-3">
          {LUTS.map((l) => (
            <button
              key={l.id}
              type="button"
              aria-pressed={doc.lut === l.id}
              onClick={() => props.onLut(l.id)}
              className={`press group flex flex-col items-center gap-1 rounded-lg p-0.5 text-[9.5px] font-semibold ${doc.lut === l.id ? 'text-ink' : 'text-muted'}`}
            >
              <img
                src={thumb('coast', 4.5, 72, 40)}
                alt=""
                className={`aspect-[9/5] w-full rounded-md object-cover ring-2 ${doc.lut === l.id ? 'ring-accent' : 'ring-transparent'}`}
                style={{ filter: l.css }}
              />
              {l.name}
            </button>
          ))}
        </div>
        <label className="mt-2 flex items-center gap-2 text-[11px] text-muted">
          Intensity
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={doc.intensity}
            disabled={doc.lut === 'none'}
            className="w-full"
            onPointerDown={() => (before.current = { ...doc })}
            onChange={(e) => props.onIntensity(Number(e.target.value), true)}
            onPointerUp={() => before.current && props.onIntensityEnd(before.current)}
          />
          <span className="tnum w-8 font-mono text-ink">{Math.round(doc.intensity * 100)}</span>
        </label>
      </>
    )
  } else {
    body = sel ? (
      <>
        <span className="text-sm font-bold">{SCENES[sel.scene].name}</span>
        <dl className="mt-3 grid grid-cols-2 gap-y-2 font-mono text-[11px]">
          <dt className="text-muted">Length</dt>
          <dd className="text-right">{timecode(dur(sel))}</dd>
          <dt className="text-muted">Source in</dt>
          <dd className="text-right">{timecode(sel.srcIn)}</dd>
          <dt className="text-muted">Source out</dt>
          <dd className="text-right">{timecode(sel.srcOut)}</dd>
          <dt className="text-muted">Speed</dt>
          <dd className="text-right text-signal">{speedLabel(sel.speed)}</dd>
        </dl>
        <p className="mt-3 text-[11px] leading-relaxed text-muted">Drag the white handles to trim. The source file is never touched.</p>
      </>
    ) : (
      <>
        <span className="text-sm font-bold">Nothing selected</span>
        <p className="mt-2 text-[11px] leading-relaxed text-muted">Tap a clip to select it, drag the timeline to scrub. The playhead snaps to cuts.</p>
        <ul className="mt-3 space-y-1.5 font-mono text-[10.5px] text-muted">
          <li><Kbd>Space</Kbd> play</li>
          <li><Kbd>S</Kbd> split</li>
          <li><Kbd>Ctrl Z</Kbd> undo</li>
        </ul>
      </>
    )
  }

  return (
    <aside
      className={`rounded-[14px] border border-line bg-surface p-3 ${panel ? 'block' : 'hidden lg:block'}`}
      aria-label="Inspector"
    >
      <div key={panel ?? (sel ? "clip" : "empty")} className="panel-in">
        {body}
      </div>
    </aside>
  )
}

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="mr-1.5 rounded border border-line bg-raised px-1.5 py-0.5 text-[10px] text-ink">{children}</kbd>
}
