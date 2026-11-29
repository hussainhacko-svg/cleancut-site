import { useState } from 'react'
import { CountUp, Stagger, StaggerItem } from '../lib/motion'
import { AppIcon, Glyph } from './Icon'

/* The numbers band under the hero: four counts from main (the same figures as
   the spec sheet) and a strip of every tool in the dock. */
const STATS = [
  { icon: 'transition', to: 14, label: 'Transitions', note: '0.1–3 s overlap' },
  { icon: 'color', to: 12, label: '3D LUT filters', note: 'Four packs' },
  { icon: 'text', to: 24, label: 'Font families', note: '11 Arabic + Latin' },
  { icon: 'settings', to: 582, label: 'Tests on main', note: '0 analyzer issues' },
]

const TOOLS = [
  ['cut', 'Split and trim'],
  ['speed', 'Speed curves'],
  ['color', '3D LUTs'],
  ['mask', 'SDF masks'],
  ['transform', 'Keyframes'],
  ['text', 'Arabic and RTL text'],
  ['layers', 'Overlay lanes'],
  ['transition', 'Transitions'],
  ['effects', 'Clip animations'],
  ['crop', 'Crop and rotate'],
  ['aspect_ratio', 'Canvas ratios'],
  ['sliders', 'Ten adjustments'],
  ['blur', 'Gaussian blur'],
  ['redo', 'Undo every edit'],
] as const

function Strip({ hidden }: { hidden?: boolean }) {
  return (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 gap-3 pr-3">
      {TOOLS.map(([icon, label]) => (
        <li key={label} className="flex min-h-[52px] items-center gap-2.5 rounded-full border border-line bg-surface px-4 text-sm font-semibold whitespace-nowrap text-muted">
          <AppIcon name={icon} className="size-5" />
          {label}
        </li>
      ))}
    </ul>
  )
}

export default function ProofBand() {
  const [paused, setPaused] = useState(false)
  return (
    <section aria-label="CleanCut in numbers" className="relative border-t border-line py-16 sm:py-20">
      <div className="wrap">
        <Stagger as="ul" gap={0.07} className="grid grid-cols-2 gap-px overflow-hidden rounded-[22px] border border-line bg-line lg:grid-cols-4">
          {STATS.map((s) => (
            <StaggerItem as="li" key={s.label} className="spot flex flex-col bg-bg p-5 sm:p-7">
              <AppIcon name={s.icon} className="size-6" />
              <p className="mt-6 font-mono text-[44px] leading-none font-semibold tracking-[-0.04em] text-ink sm:text-[56px]">
                <CountUp to={s.to} />
              </p>
              <p className="mt-3 text-[15px] font-bold tracking-[-0.02em]">{s.label}</p>
              <p className="mt-1 font-mono text-[11px] text-muted">{s.note}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </div>

      <div className="wrap mt-8 flex items-center gap-3" data-paused={paused}>
        <div className="marquee-mask min-w-0 flex-1 overflow-hidden">
          <div className="marquee">
            <Strip />
            <Strip hidden />
          </div>
        </div>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          aria-label={paused ? 'Play the tool strip' : 'Pause the tool strip'}
          className="press grid size-11 shrink-0 place-items-center rounded-full border border-line text-muted hover:text-ink"
        >
          <Glyph name={paused ? 'play' : 'pause'} className="size-3.5" />
        </button>
      </div>
    </section>
  )
}
