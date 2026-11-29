/* Section grounds (tech page only): a faint timeline grid or dot field under a
   radial mask, plus one slow cyan glow that drifts on the compositor.
   Decorative, pointer-transparent, and clipped to its own box so it never
   widens the page. Under reduced motion the glow stays still (index.css). */
type Props = {
  pattern?: 'grid' | 'dots' | 'none'
  glow?: 'left' | 'right' | 'center' | 'none'
  /** where the pattern is brightest */
  focus?: string
  tone?: 'accent' | 'signal' | 'mint'
}

const GLOW_POS = {
  left: 'top-[8%] left-[-18%]',
  right: 'top-[4%] right-[-16%]',
  center: 'bottom-[-30%] left-1/2 -translate-x-1/2',
  none: '',
}

const TONE = { accent: 'bg-accent/[0.09]', signal: 'bg-signal/[0.07]', mint: 'bg-mint/[0.07]' }

export default function Ground({ pattern = 'grid', glow = 'right', focus = '50% 0%', tone = 'accent' }: Props) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {pattern !== 'none' && (
        <div
          className={pattern === 'grid' ? 'ground-grid' : 'ground-dots'}
          style={{ '--focus': focus } as React.CSSProperties}
        />
      )}
      {glow !== 'none' && (
        <div className={`absolute ${GLOW_POS[glow]} h-[560px] w-[760px] max-w-[160vw]`}>
          <div className={`glow-drift size-full rounded-full ${TONE[tone]} blur-[110px]`} />
        </div>
      )}
    </div>
  )
}
