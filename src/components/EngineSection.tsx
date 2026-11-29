import { motion } from 'motion/react'
import { useState } from 'react'
import { Glyph } from './Icon'
import { Heading, Reveal, Stagger, StaggerItem } from '../lib/motion'
import Ground from './Ground'
import { EASE_OUT } from '../lib/motion-tokens'

function Node({ lang, title, items, tone = 'line' }: { lang: string; title: string; items: string[]; tone?: 'line' | 'accent' | 'record' }) {
  const border = tone === 'accent' ? 'border-accent/60' : tone === 'record' ? 'border-record/50 border-dashed' : 'border-line'
  return (
    <StaggerItem className={`spot rounded-[14px] border ${border} bg-surface p-4`}>
      <span className="font-mono text-[11px] text-muted">{lang}</span>
      <h3 className="mt-1 text-[15px] font-bold tracking-[-0.01em]">{title}</h3>
      <ul className="mt-2.5 space-y-1 font-mono text-[11.5px] text-muted">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </StaggerItem>
  )
}

function Wire({ vertical = false }: { vertical?: boolean }) {
  // transform-driven strip (see .wire in index.css): runs on the compositor
  // draws itself in as part of the node stagger: scale from the source side
  return (
    <motion.div
      aria-hidden
      variants={{ hidden: { scaleX: vertical ? 1 : 0, scaleY: vertical ? 0 : 1, opacity: 0 }, show: { scaleX: 1, scaleY: 1, opacity: 1, transition: { duration: 0.4, ease: EASE_OUT } } }}
      className={vertical ? 'wire wire-v mx-auto h-8 w-[2px] origin-top rounded-full' : 'wire h-[2px] w-full origin-left rounded-full'}
    />
  )
}

export default function EngineSection() {
  const [paused, setPaused] = useState(false)
  return (
    <section id="engine" className="screen flex items-center border-t border-line bg-surface">
      <Ground pattern="grid" glow="center" focus="50% 55%" />
      <div className={`wrap relative ${paused ? 'paused' : ''}`}>
        <Reveal className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
          <Heading n="04" label="Engine">One native pipeline for preview and export</Heading>
          <p className="max-w-[48ch] text-[17px] leading-relaxed text-muted lg:justify-self-end">
            Flutter draws the editor. Every pixel of video comes from Kotlin, AndroidX Media3 and OpenGL ES, so the preview never
            approximates the file you save.
          </p>
        </Reveal>

        <Stagger gap={0.09} delay={0.1} className="mt-12 grid items-center gap-y-0 lg:grid-cols-[1fr_40px_0.8fr_40px_1.15fr_40px_1.1fr]">
          <Node lang="Dart · Flutter" title="Editor and project model" items={['Riverpod 3 state', 'EditCommand undo/redo', 'JSON autosave, schema v8']} />
          <div className="lg:hidden"><Wire vertical /></div>
          <div className="hidden lg:block"><Wire /></div>
          <Node lang="Pigeon" title="Typed bridge" items={['pigeons/engine.dart', 'no MethodChannel strings']} />
          <div className="lg:hidden"><Wire vertical /></div>
          <div className="hidden lg:block"><Wire /></div>
          <Node lang="Kotlin · Media3" title="Engine host" items={['CompositionPlan', 'Media3Composer', 'ClipRenderEffect · TextRenderEffect']} tone="accent" />
          <div className="lg:hidden"><Wire vertical /></div>
          <div className="hidden lg:block"><Wire /></div>
          <div className="grid gap-3">
            <Node lang="Preview · live" title="CompositionPlayer" items={['SurfaceProducer', 'Flutter Texture']} tone="accent" />
            <Node lang="Export · Phase 10" title="Transformer" items={['foreground service', 'MediaStore save']} tone="record" />
          </div>
        </Stagger>

        <div className="mt-12 flex flex-col gap-6 border-t border-line pt-8 sm:flex-row sm:items-start sm:justify-between">
          <dl className="grid flex-1 gap-6 sm:grid-cols-3">
            <div>
              <dt className="font-mono text-sm text-accent">int µs</dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-muted">Every time in the model is whole microseconds, so trims and splits never drift.</dd>
            </div>
            <div>
              <dt className="font-mono text-sm text-accent">pure Dart</dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-muted">The domain imports no Flutter or IO and is unit-tested without a device.</dd>
            </div>
            <div>
              <dt className="font-mono text-sm text-accent">live swaps</dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-muted">Filter, mask, text and transform edits update GPU state without rebuilding the player.</dd>
            </div>
          </dl>
          <button type="button" onClick={() => setPaused((p) => !p)} className="chip press self-start" aria-pressed={paused}>
            <Glyph name={paused ? 'play' : 'pause'} className="size-3.5" />
            {paused ? 'Play the wires' : 'Pause the wires'}
          </button>
        </div>
      </div>
    </section>
  )
}
