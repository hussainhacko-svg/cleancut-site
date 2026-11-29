# Cutroom Dark

A custom theme-factory theme for the CleanCut site: a high-contrast dark
editing-studio palette taken from the app's own Clipcraft tokens
(`lib/app/theme/app_theme.dart`, `lib/core/theme/timeline_colors.dart`), with
one crisp accent for the page and the app's lane colours kept for product UI.

## Color Palette

| Token | Hex | Use |
|---|---|---|
| `bg` | `#0A0B0E` | Page ground (darker than the app's editor `#0F1014`) |
| `surface` | `#121419` | Sections that need a second ground, cards |
| `raised` | `#1A1D24` | Controls, chips, the simulator chrome |
| `line` | `#272B34` | Hairlines and outlines |
| `ink` | `#F3F4F6` | Body and headings (17.9:1 on `bg`) |
| `muted` | `#9AA0AE` | Secondary text (7.6:1 on `bg`) |
| `accent` | `#36C5F0` | **Cut Cyan** — the one page accent (app video lane) |
| `accent-ink` | `#03141B` | Text on accent buttons |
| `signal` | `#FF9F43` | Keyframes, snap flashes, "next" status (app text lane) |
| `record` | `#FF5D73` | Destructive tools, "planned" export path (app overlay lane) |
| `mint` | `#1DD1A1` | "Done" status, audio (app audio lane) |

Product-UI-only lane colours (inside the editor mock, never as page accents):
effect `#A35CFF`, music `#5B8CFF`.

## Typography

- **Headers:** Manrope Variable, 700–800, tight tracking (-0.03em) — the
  app's own UI face, geometric and wide.
- **Body:** Manrope Variable 400–500.
- **Mono:** JetBrains Mono Variable 500, tabular figures — timecodes, speeds,
  versions, code-ish labels (the app's timecode face).
- **Demo-only:** Cairo (Arabic + Latin) and Anton, for the text-layer demo.

## Shape and motion

- Radius 12 (cards, clips), 14 (floating panels), 22 (sheets) — app tokens.
- `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`; press `scale(0.97)` 160 ms;
  hover lifts 2 px, gated by `(hover: hover) and (pointer: fine)`.
- Scroll and component motion: `motion/react` (`src/lib/motion.tsx`,
  tokens in `src/lib/motion-tokens.ts`). `Reveal` and `Stagger` play once
  in view; `SPRING_SNAP` for `layoutId` tab pills; `Magnetic` on primary CTAs
  (mouse only); `Collapse` for height + opacity accordions. The hero editor
  sinks back on scroll (y, scale, opacity). `<MotionConfig reducedMotion="user">`
  plus `useReducedMotion` guards on scroll-linked values.
- Layout rhythm: sections size to their content (`.screen`, padding
  `clamp(88px, 9vw, 128px)`); only the hero is a full screen (`.screen-hero`).
- `Heading` (numbered eyebrow whose rule draws in + h2 words rising out of a
  mask), `CountUp` (numbers band), `Ground` (grid or dot field under a radial
  mask + one slow drifting glow), `.spot` cards (pointer spotlight, fine
  pointers only), a marquee with its own pause button, a nav scroll-progress
  line and an active-section pill (`layoutId`), and the Download wordmark that
  fills with a clip-path wipe once.

## Best used for

The CleanCut product site and anything shipped next to the Android app.
