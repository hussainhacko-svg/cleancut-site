import { MotionConfig } from 'motion/react'
import { useEffect } from 'react'
import ProofBand from './components/ProofBand'
import { Footer, Nav } from './components/Chrome'
import Hero from './components/Hero'
import PipelineSection from './components/PipelineSection'
import FlowSection from './components/FlowSection'
import ToolsSection from './components/ToolsSection'
import EngineSection from './components/EngineSection'
import SpecsSection from './components/SpecsSection'
import RoadmapSection from './components/RoadmapSection'
import ChangelogSection from './components/ChangelogSection'
import DownloadSection from './components/DownloadSection'

/** Spotlight cards: one passive listener writes the pointer position onto the
    hovered .spot only (fine pointers only; touch never sees it). */
function useSpotlight() {
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const on = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.('.spot') as HTMLElement | null
      if (!el) return
      const r = el.getBoundingClientRect()
      el.style.setProperty('--mx', `${e.clientX - r.left}px`)
      el.style.setProperty('--my', `${e.clientY - r.top}px`)
    }
    window.addEventListener('pointermove', on, { passive: true })
    return () => window.removeEventListener('pointermove', on)
  }, [])
}

export default function App() {
  useSpotlight()
  return (
    // reducedMotion="user": under prefers-reduced-motion, motion drops transforms and keeps opacity
    <MotionConfig reducedMotion="user">
      {/* deal: kind software · palette Cutroom Dark (THEME.md) · type Manrope + JetBrains Mono · hero split with live app-frame · moments: Flow curve, engine wires */}
      <a href="#main" className="skip">Skip to content</a>
      <Nav />
      <main id="main">
        <Hero />
        <ProofBand />
        <PipelineSection />
        <FlowSection />
        <ToolsSection />
        <EngineSection />
        <SpecsSection />
        <RoadmapSection />
        <ChangelogSection />
        <DownloadSection />
      </main>
      <Footer />
    </MotionConfig>
  )
}
