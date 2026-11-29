import { useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { evaluator, evenly, MAX_POINTS, outLength, PRESETS, srcAt, steps } from '../lib/curve'
import type { Pt } from '../lib/curve'
import { drawScene } from '../lib/scenes'
import { speedLabel } from '../lib/format'
import { Glyph } from './Icon'
import { Heading, Reveal } from '../lib/motion'
import Ground from './Ground'

const W = 640
const H = 300
const PX = 44
const PY = 22
const SRC = 6 // seconds of source in the demo clip
const toX = (x: number) => PX + x * (W - PX - 16)
const toY = (s: number) => PY + ((1 - Math.log10(s)) / 2) * (H - PY * 2)
const fromX = (px: number) => (px - PX) / (W - PX - 16)
const fromY = (py: number) => 10 ** (1 - ((py - PY) / (H - PY * 2)) * 2)
const GRID = [10, 5, 2, 1, 0.5, 0.25, 0.1]

export default function FlowSection() {
  const [preset, setPreset] = useState('Montage')
  const [pts, setPts] = useState<Pt[]>(() => evenly(PRESETS.Montage))
  const [drag, setDrag] = useState<number | null>(null)
  const [outT, setOutT] = useState<number | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  const st = useMemo(() => steps(pts), [pts])
  const f = useMemo(() => evaluator(pts), [pts])
  const out = outLength(st, SRC)
  const progress = outT === null ? null : srcAt(st, SRC, outT)

  const curvePath = useMemo(() => {
    let d = ''
    for (let i = 0; i <= 160; i++) {
      const x = i / 160
      d += `${i ? 'L' : 'M'}${toX(x).toFixed(1)},${toY(10 ** f(x)).toFixed(1)}`
    }
    return d
  }, [f])
  const stepPath = useMemo(
    () => st.map((s, k) => `${k ? 'L' : 'M'}${toX(k / 64).toFixed(1)},${toY(s).toFixed(1)}H${toX((k + 1) / 64).toFixed(1)}`).join(''),
    [st],
  )

  const local = (e: { clientX: number; clientY: number }) => {
    const r = svgRef.current!.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }
  }

  const onDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    const idx = (e.target as Element).getAttribute('data-pt')
    if (idx === null) return
    ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
    setDrag(Number(idx))
  }
  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (drag === null) return
    const p = local(e)
    setPts((cur) => {
      const next = [...cur]
      const s = Math.min(10, Math.max(0.1, fromY(p.y)))
      let x = next[drag].x
      if (drag > 0 && drag < next.length - 1) {
        x = Math.min(next[drag + 1].x - 0.04, Math.max(next[drag - 1].x + 0.04, fromX(p.x)))
      }
      next[drag] = { x, s: Math.round(s * 100) / 100 }
      return next
    })
    setPreset('Custom')
  }
  const onUp = () => setDrag(null)

  const onDouble = (e: React.MouseEvent<SVGSVGElement>) => {
    const idx = (e.target as Element).getAttribute('data-pt')
    if (idx !== null) {
      const i = Number(idx)
      if (i === 0 || i === pts.length - 1) return
      setPts((cur) => cur.filter((_, k) => k !== i))
      setPreset('Custom')
      return
    }
    if (pts.length >= MAX_POINTS) return
    const p = local(e)
    const x = fromX(p.x)
    if (x <= 0.02 || x >= 0.98) return
    setPts((cur) => [...cur, { x, s: Math.round(10 ** f(x) * 100) / 100 }].sort((a, b) => a.x - b.x))
    setPreset('Custom')
  }

  // play the ramp in real time
  useEffect(() => {
    if (outT === null) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      setOutT((v) => {
        if (v === null) return null
        const n = v + dt
        return n >= out ? null : n
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [outT === null, out]) // eslint-disable-line react-hooks/exhaustive-deps

  const canvasRef = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = canvasRef.current?.getContext('2d')
    if (!c) return
    drawScene(c, 'city', 1 + (progress ?? 0) * SRC, 320, 180)
  }, [progress])

  const curSpeed = progress === null ? null : st[Math.min(63, Math.floor(progress * 64))]

  return (
    <section id="flow" className="screen flex items-center border-t border-line bg-surface">
      <Ground pattern="grid" glow="right" focus="75% 40%" />
      <Reveal className="wrap relative grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <div>
          <Heading n="02" label="Speed ramps">Speed ramps you draw with a finger</Heading>
          <p className="mt-5 max-w-[44ch] text-[17px] leading-relaxed text-muted">
            Pick a preset or drag up to ten points between 0.1× and 10×. The curve is cut into 64 constant-speed steps, the
            same way in Dart and in the Kotlin engine, so the timeline length is exact.
          </p>
          <div className="mt-7 flex flex-wrap gap-2" role="group" aria-label="Curve presets">
            {Object.keys(PRESETS).map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={preset === name}
                className="chip press"
                onClick={() => {
                  setPreset(name)
                  setPts(evenly(PRESETS[name]))
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <dl className="mt-8 grid max-w-sm grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line">
            <div className="bg-bg p-4">
              <dt className="text-xs text-muted">Source</dt>
              <dd className="tnum mt-1 font-mono text-2xl">{SRC.toFixed(2)} s</dd>
            </div>
            <div className="bg-bg p-4">
              <dt className="text-xs text-muted">On the timeline</dt>
              <dd className="tnum mt-1 font-mono text-2xl text-accent">{out.toFixed(2)} s</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-[22px] border border-line bg-[#0F1014] p-3 sm:p-4">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            className="w-full touch-none select-none"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onDoubleClick={onDouble}
            role="img"
            aria-label={`Speed curve, ${pts.length} points, ${preset} preset`}
          >
            {GRID.map((g) => (
              <g key={g}>
                <line x1={PX} x2={W - 16} y1={toY(g)} y2={toY(g)} stroke={g === 1 ? '#3a3f4b' : '#1f232b'} strokeDasharray={g === 1 ? '' : '3 5'} />
                <text x={PX - 8} y={toY(g) + 3.5} textAnchor="end" className="fill-muted font-mono text-[10px]">
                  {speedLabel(g)}
                </text>
              </g>
            ))}
            <path d={stepPath} fill="none" stroke="#36c5f0" strokeOpacity={0.45} strokeWidth={1.5} />
            <path d={curvePath} fill="none" stroke="#f3f4f6" strokeWidth={2.5} strokeLinecap="round" />
            {progress !== null && (
              <line x1={toX(progress)} x2={toX(progress)} y1={PY - 8} y2={H - PY + 8} stroke="#ff9f43" strokeWidth={2} />
            )}
            {pts.map((p, i) => (
              <g key={i}>
                <circle cx={toX(p.x)} cy={toY(p.s)} r={9} fill="#0F1014" stroke={drag === i ? '#ff9f43' : '#36c5f0'} strokeWidth={2.5} />
                <circle data-pt={i} cx={toX(p.x)} cy={toY(p.s)} r={20} fill="transparent" className="cursor-grab" />
              </g>
            ))}
          </svg>
          <div className="mt-3 flex items-center gap-3 border-t border-line pt-3">
            <div className="relative aspect-video w-36 shrink-0 overflow-hidden rounded-lg bg-black sm:w-44">
              <canvas ref={canvasRef} width={320} height={180} className="h-full w-full" />
              {curSpeed !== null && (
                <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 font-mono text-[10px] text-signal">
                  {speedLabel(curSpeed)}
                </span>
              )}
            </div>
            <button
              type="button"
              className="btn btn-line !min-h-[44px] !px-4 text-sm"
              onClick={() => setOutT((v) => (v === null ? 0 : null))}
            >
              <Glyph name={outT === null ? 'play' : 'pause'} className="size-4" />
              {outT === null ? 'Play the ramp' : 'Stop'}
            </button>
            <p className="hidden text-xs leading-relaxed text-muted md:block">Double-click the curve to add a point, a point to remove it.</p>
          </div>
        </div>
      </Reveal>
    </section>
  )
}
