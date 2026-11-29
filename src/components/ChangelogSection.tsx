import { motion } from 'motion/react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Collapse, Heading, Reveal, Stagger, StaggerItem } from '../lib/motion'
import Ground from './Ground'
import { REPO } from '../lib/format'

/* Release history from the repo's git tags (v0.01, v0.02a) and the merged
   pull requests between them. GitHub release notes are empty, so the entries
   are written from the commit subjects. */

type Change = { kind: 'feat' | 'fix' | 'chore' | 'docs'; text: string; pr?: number }
type Release = { tag: string; date: string; status: 'unreleased' | 'latest' | 'pre'; title: string; phases: string; changes: Change[] }

const RELEASES: Release[] = [
  {
    tag: 'main',
    date: 'after v0.02a',
    status: 'unreleased',
    title: 'Overlays, clip animation and text',
    phases: 'Phases 7A, 7B, 8A',
    changes: [
      { kind: 'feat', text: 'Text layers, basic styles and 24 Latin and Arabic fonts (8A). Project schema moves to v8.', pr: 21 },
      { kind: 'feat', text: 'In, Out and Combo clip animations, Ken Burns included (7B).', pr: 20 },
      { kind: 'feat', text: 'Picture-in-picture photo and video overlay lanes (7A).', pr: 19 },
      { kind: 'chore', text: 'Removed unused code, strings and icons; README, PLAN and DESIGN brought up to date.', pr: 18 },
    ],
  },
  {
    tag: 'v0.02a',
    date: '28 Nov 2026',
    status: 'latest',
    title: 'Clipcraft redesign, filters, masks and transitions',
    phases: 'Phases 6A, 6B, 6C',
    changes: [
      { kind: 'feat', text: '14 transitions between main-track clips with equal-power audio crossfades (6C).', pr: 17 },
      { kind: 'feat', text: 'Gaussian blur and six signed-distance shape masks (6B).', pr: 16 },
      { kind: 'fix', text: 'The playhead no longer runs past the end of the project.', pr: 15 },
      { kind: 'feat', text: '12 LUT filters and 10 colour adjustments (6A).', pr: 14 },
      { kind: 'feat', text: 'The whole app redesigned on the Clipcraft dark theme, with new phone and tablet layouts.', pr: 13 },
    ],
  },
  {
    tag: 'v0.01',
    date: '27 Nov 2026',
    status: 'pre',
    title: 'First pre-release: the editor core',
    phases: 'Phases 0–5',
    changes: [
      { kind: 'feat', text: 'Crop, Transform and Ratio panels with gizmos on the preview (5).', pr: 10 },
      { kind: 'feat', text: 'Still images picked through the Photo Picker.' },
      { kind: 'feat', text: 'Trim, split, reorder, constant speed and 64-step speed curves (4).' },
      { kind: 'feat', text: 'Timeline with ruler, pinch zoom and magnetic snapping (3).' },
      { kind: 'feat', text: 'Native Media3 engine behind a typed Pigeon bridge (2), project model with undo and autosave (1).' },
    ],
  },
]

const FAQ: { q: string; a: ReactNode }[] = [
  {
    q: 'Can I export a video yet?',
    a: 'Not yet. Export is phase 10. Builds today import media, edit, preview and autosave projects; the export sheet (720p, 1080p, 4K at 24, 30 or 60 fps) comes with that phase.',
  },
  {
    q: 'Which devices does it run on?',
    a: 'Android phones and tablets on Android 10 (API 29) or newer. Under 840 dp wide you get the phone layout; at 840 dp and up, the tablet layout with a floating inspector. There is no iOS, web or desktop build.',
  },
  {
    q: 'Does it ask for storage permission?',
    a: 'No. Videos and photos come in through the system Photo Picker, and the project stores content URIs rather than copies of your files.',
  },
  {
    q: 'Where are my projects saved?',
    a: 'On the device, as versioned JSON written atomically, so a crash mid-save never leaves a broken file. Older projects migrate forward on open, from schema v1 up to v8.',
  },
  {
    q: 'How do I build it from source?',
    a: (
      <>
        Install <a className="text-accent underline underline-offset-2" href="https://fvm.app">FVM</a>, the Android SDK (API 29+) and JDK 17, then run:
        <pre className="mt-3 overflow-x-auto rounded-lg border border-line bg-raised p-3 font-mono text-[12px] leading-relaxed text-ink">
          {'fvm install\nfvm flutter pub get\nfvm dart run build_runner build -d\nfvm flutter gen-l10n\nfvm flutter run'}
        </pre>
      </>
    ),
  },
  {
    q: 'Playback is slow in the emulator. Why?',
    a: 'Overlays and transitions use multi-sequence playback, and the software SwiftShader renderer is much slower than real time. Start the emulator with hardware OpenGL (-gpu host), or test on a phone.',
  },
  {
    q: 'Does text support Arabic?',
    a: 'Yes. Text direction switches to right-to-left as you type Arabic, letters join correctly, and 11 of the 24 bundled fonts cover Arabic.',
  },
]

const KIND: Record<Change['kind'], string> = {
  feat: 'text-accent border-accent/40',
  fix: 'text-signal border-signal/40',
  chore: 'text-muted border-line',
  docs: 'text-muted border-line',
}
const BADGE: Record<Release['status'], { word: string; cls: string }> = {
  unreleased: { word: 'Unreleased', cls: 'border-line text-muted' },
  latest: { word: 'Latest', cls: 'border-accent/50 text-accent' },
  pre: { word: 'Pre-release', cls: 'border-line text-muted' },
}

function Plus({ open }: { open: boolean }) {
  return (
    <motion.span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full border border-line text-muted" animate={{ rotate: open ? 45 : 0 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }}>
      <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round">
        <path d="M12 5v14M5 12h14" />
      </svg>
    </motion.span>
  )
}

export default function ChangelogSection() {
  const [rel, setRel] = useState<string>('v0.02a')
  const [faq, setFaq] = useState<number | null>(0)
  return (
    <section id="changelog" className="screen border-t border-line">
      <Ground pattern="grid" glow="right" focus="85% 0%" />
      <div className="wrap relative grid gap-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16">
        <div>
          <Reveal>
            <Heading n="07" label="Changelog">Changelog and answers</Heading>
            <p className="mt-5 max-w-[46ch] text-[17px] leading-relaxed text-muted">
              Each tag on GitHub, and what landed in it. Open a release to see its merged pull requests.
            </p>
          </Reveal>

          <Stagger as="ol" gap={0.08} className="relative mt-10 space-y-3 before:absolute before:top-3 before:bottom-3 before:left-[15px] before:w-px before:bg-line">
            {RELEASES.map((r) => {
              const open = rel === r.tag
              const b = BADGE[r.status]
              return (
                <StaggerItem as="li" key={r.tag} className="relative pl-11">
                  <span aria-hidden className={`absolute top-[22px] left-[10px] size-[11px] rounded-full border-2 ${r.status === 'latest' ? 'border-accent bg-accent' : r.status === 'unreleased' ? 'border-signal bg-bg' : 'border-muted bg-bg'}`} />
                  <div className={`rounded-[14px] border bg-surface transition-colors duration-200 ${open ? 'border-[#3a3f4b]' : 'border-line'}`}>
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={`rel-${r.tag}`}
                      onClick={() => setRel(open ? '' : r.tag)}
                      className="flex min-h-[64px] w-full items-center gap-4 px-4 py-3 text-left sm:px-5"
                    >
                      <span className="flex flex-1 flex-col gap-1">
                        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="font-mono text-lg font-semibold tracking-tight">{r.tag}</span>
                          <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${b.cls}`}>{b.word}</span>
                          <span className="font-mono text-[11px] text-muted">{r.date}</span>
                        </span>
                        <span className="text-[14.5px] font-semibold text-ink">{r.title}</span>
                      </span>
                      <Plus open={open} />
                    </button>
                    <Collapse open={open} id={`rel-${r.tag}`}>
                      <div className="border-t border-line px-4 pt-3 pb-4 sm:px-5">
                        <p className="font-mono text-[11px] text-muted">{r.phases}</p>
                        <ul className="mt-3 space-y-2.5">
                          {r.changes.map((c) => (
                            <li key={c.text} className="flex gap-3 text-sm leading-relaxed">
                              <span className={`mt-0.5 h-fit shrink-0 rounded border px-1.5 font-mono text-[10px] leading-5 ${KIND[c.kind]}`}>{c.kind}</span>
                              <span className="flex-1 text-muted">
                                {c.text}{' '}
                                {c.pr && (
                                  <a href={`${REPO}/pull/${c.pr}`} className="link-draw font-mono text-[12px] text-ink">
                                    #{c.pr}
                                  </a>
                                )}
                              </span>
                            </li>
                          ))}
                        </ul>
                        {r.status !== 'unreleased' && (
                          <a href={`${REPO}/releases/tag/${r.tag}`} className="link-draw mt-4 inline-flex min-h-[44px] items-center font-mono text-[12px] text-accent">
                            Open {r.tag} on GitHub →
                          </a>
                        )}
                      </div>
                    </Collapse>
                  </div>
                </StaggerItem>
              )
            })}
          </Stagger>
        </div>

        <div className="lg:pt-[126px]">
          <Reveal delay={0.05}>
            <h3 className="font-mono text-xs text-accent">Questions people ask</h3>
          </Reveal>
          <Stagger as="ul" gap={0.05} className="mt-4 divide-y divide-line border-y border-line">
            {FAQ.map((f, k) => {
              const open = faq === k
              return (
                <StaggerItem as="li" key={f.q}>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={`faq-${k}`}
                    onClick={() => setFaq(open ? null : k)}
                    className="group flex min-h-[60px] w-full items-center gap-4 py-3 text-left"
                  >
                    <span className={`flex-1 text-[15.5px] font-semibold transition-colors duration-200 ${open ? 'text-ink' : 'text-ink/85 group-hover:text-ink'}`}>{f.q}</span>
                    <Plus open={open} />
                  </button>
                  <Collapse open={open} id={`faq-${k}`}>
                    <div className="pr-12 pb-5 text-sm leading-relaxed text-muted">{f.a}</div>
                  </Collapse>
                </StaggerItem>
              )
            })}
          </Stagger>
        </div>
      </div>
    </section>
  )
}
