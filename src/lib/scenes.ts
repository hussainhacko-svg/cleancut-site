// Procedural stand-in footage for the demos. Each scene is drawn from its
// source time `s` (seconds), so scrubbing, trimming and speed changes show
// real frame changes, like the app's preview does.

export type SceneId = 'coast' | 'city' | 'dunes'

export const SCENES: Record<SceneId, { name: string; duration: number }> = {
  coast: { name: 'Coast at dusk', duration: 9 },
  city: { name: 'Night traffic', duration: 8 },
  dunes: { name: 'Dune road', duration: 7 },
}

function rand(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

function coast(c: CanvasRenderingContext2D, w: number, h: number, s: number) {
  const p = s / SCENES.coast.duration
  const sky = c.createLinearGradient(0, 0, 0, h * 0.62)
  sky.addColorStop(0, `hsl(${215 - p * 20} 55% ${18 - p * 6}%)`)
  sky.addColorStop(0.6, `hsl(${18 + p * 4} 78% ${52 - p * 12}%)`)
  sky.addColorStop(1, `hsl(${34} 92% ${68 - p * 14}%)`)
  c.fillStyle = sky
  c.fillRect(0, 0, w, h * 0.62)
  // sun sets through the clip
  const sy = h * (0.3 + p * 0.34)
  const sun = c.createRadialGradient(w * 0.62, sy, 0, w * 0.62, sy, h * 0.22)
  sun.addColorStop(0, 'rgba(255,236,190,1)')
  sun.addColorStop(0.25, 'rgba(255,190,110,.85)')
  sun.addColorStop(1, 'rgba(255,140,80,0)')
  c.fillStyle = sun
  c.fillRect(0, 0, w, h * 0.62)
  // sea
  const sea = c.createLinearGradient(0, h * 0.62, 0, h)
  sea.addColorStop(0, `hsl(20 45% ${30 - p * 8}%)`)
  sea.addColorStop(1, `hsl(215 50% ${10 - p * 3}%)`)
  c.fillStyle = sea
  c.fillRect(0, h * 0.62, w, h * 0.38)
  // waves
  for (let i = 0; i < 18; i++) {
    const y = h * 0.64 + (i / 18) ** 1.6 * h * 0.36
    const len = 40 + i * 9
    const off = ((s * (20 + i * 6) + rand(i) * w) % (w + len)) - len
    c.strokeStyle = `rgba(255,${200 - i * 4},${150 - i * 3},${0.5 - i * 0.022})`
    c.lineWidth = 1 + i * 0.12
    c.beginPath()
    c.moveTo(off, y)
    c.lineTo(off + len, y)
    c.stroke()
  }
  // sun path on water
  c.fillStyle = 'rgba(255,210,150,.35)'
  for (let i = 0; i < 10; i++) {
    const y = h * 0.64 + i * h * 0.033
    const ww = (12 + i * 6) * (1 + 0.3 * Math.sin(s * 3 + i))
    c.fillRect(w * 0.62 - ww / 2, y, ww, 2)
  }
}

function city(c: CanvasRenderingContext2D, w: number, h: number, s: number) {
  const sky = c.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#05070d')
  sky.addColorStop(0.7, '#141a2c')
  sky.addColorStop(1, '#22182a')
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  // skyline, slow pan right
  const pan = s * 6
  for (let layer = 0; layer < 2; layer++) {
    const n = 16
    for (let i = 0; i < n + 2; i++) {
      const bw = w / n
      const x = ((i * bw - pan * (layer + 1)) % (w + bw * 2)) - bw
      const seed = i + layer * 31
      const bh = h * (0.25 + rand(seed) * (layer ? 0.32 : 0.45))
      const top = h * 0.72 - bh
      c.fillStyle = layer ? '#0c1019' : '#121828'
      c.fillRect(x, top, bw - 3, bh)
      if (layer) {
        for (let r = 0; r < bh / 12; r++) {
          for (let k = 0; k < 3; k++) {
            const on = rand(seed * 7 + r * 3 + k + Math.floor(s * 0.8 + rand(r + k) * 4)) > 0.58
            if (!on) continue
            c.fillStyle = rand(seed + r + k) > 0.5 ? 'rgba(255,200,120,.75)' : 'rgba(140,200,255,.6)'
            c.fillRect(x + 5 + k * ((bw - 14) / 3), top + 8 + r * 12, 4, 5)
          }
        }
      }
    }
  }
  // road
  c.fillStyle = '#07080c'
  c.fillRect(0, h * 0.72, w, h * 0.28)
  for (let i = 0; i < 14; i++) {
    const dir = i % 2 ? 1 : -1
    const speed = 160 + rand(i) * 140
    const len = 60 + rand(i + 9) * 90
    const x = dir > 0 ? ((s * speed + rand(i) * w * 2) % (w + len)) - len : w - (((s * speed + rand(i) * w * 2) % (w + len)) - len)
    const y = h * (0.77 + (i % 7) * 0.03)
    const g = c.createLinearGradient(x, 0, x + len * dir, 0)
    const col = dir > 0 ? '255,70,90' : '255,245,220'
    g.addColorStop(0, `rgba(${col},0)`)
    g.addColorStop(1, `rgba(${col},.9)`)
    c.strokeStyle = g
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + len * dir, y)
    c.stroke()
  }
}

function dunes(c: CanvasRenderingContext2D, w: number, h: number, s: number) {
  const p = s / SCENES.dunes.duration
  const sky = c.createLinearGradient(0, 0, 0, h * 0.6)
  sky.addColorStop(0, `hsl(200 70% ${62 - p * 6}%)`)
  sky.addColorStop(1, `hsl(40 70% ${84 - p * 4}%)`)
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  c.fillStyle = 'rgba(255,255,240,.95)'
  c.beginPath()
  c.arc(w * (0.2 + p * 0.1), h * 0.2, h * 0.06, 0, Math.PI * 2)
  c.fill()
  const layers = [
    { y: 0.5, a: 0.06, f: 1.3, col: '#d79a5c', sp: 4 },
    { y: 0.6, a: 0.08, f: 0.9, col: '#c4793f', sp: 10 },
    { y: 0.72, a: 0.07, f: 1.7, col: '#a95f2c', sp: 22 },
  ]
  for (const L of layers) {
    c.fillStyle = L.col
    c.beginPath()
    c.moveTo(0, h)
    for (let x = 0; x <= w; x += 8) {
      const xx = x + s * L.sp * 4
      const y = h * L.y + Math.sin(xx * 0.008 * L.f) * h * L.a + Math.sin(xx * 0.021) * h * 0.015
      c.lineTo(x, y)
    }
    c.lineTo(w, h)
    c.fill()
  }
  // road toward the horizon
  c.fillStyle = '#3a2c24'
  c.beginPath()
  c.moveTo(w * 0.47, h * 0.7)
  c.lineTo(w * 0.53, h * 0.7)
  c.lineTo(w * 0.85, h)
  c.lineTo(w * 0.15, h)
  c.fill()
  for (let i = 0; i < 8; i++) {
    const t = ((i / 8 + s * 0.35) % 1) ** 2
    const y = h * 0.7 + t * h * 0.3
    const dw = 1 + t * 6
    const dh = 2 + t * 16
    c.fillStyle = 'rgba(255,230,170,.9)'
    c.fillRect(w / 2 - dw / 2, y, dw, dh)
  }
}

const DRAW: Record<SceneId, typeof coast> = { coast, city, dunes }

export function drawScene(c: CanvasRenderingContext2D, scene: SceneId, s: number, w: number, h: number) {
  c.save()
  DRAW[scene](c, w, h, Math.max(0, Math.min(s, SCENES[scene].duration)))
  c.restore()
}

const thumbCache = new Map<string, string>()

/** A JPEG data URL of `scene` at source time `s` (rounded to 0.25 s). */
export function thumb(scene: SceneId, s: number, w = 96, h = 54): string {
  const q = Math.round(s * 4) / 4
  const key = `${scene}:${q}:${w}x${h}`
  const hit = thumbCache.get(key)
  if (hit) return hit
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  const ctx = cv.getContext('2d')
  if (!ctx) return ''
  drawScene(ctx, scene, q, w, h)
  const url = cv.toDataURL('image/jpeg', 0.8)
  thumbCache.set(key, url)
  return url
}

/** The 12 bundled LUTs, approximated with CSS filters for the web demo. */
export const LUTS = [
  { id: 'none', name: 'Original', css: 'none' },
  { id: 'film_cinema', name: 'Cinema', css: 'contrast(1.18) saturate(.82) sepia(.14) hue-rotate(-10deg)' },
  { id: 'film_gold', name: 'Gold', css: 'sepia(.38) saturate(1.35) contrast(1.06) brightness(1.04)' },
  { id: 'film_velvia', name: 'Velvia', css: 'saturate(1.7) contrast(1.14)' },
  { id: 'film_vintage', name: 'Vintage', css: 'sepia(.5) contrast(.88) brightness(1.06) saturate(.78)' },
  { id: 'viv_nordic', name: 'Nordic', css: 'saturate(.62) hue-rotate(14deg) brightness(1.06) contrast(1.06)' },
  { id: 'viv_pastel', name: 'Pastel', css: 'saturate(.58) brightness(1.18) contrast(.82)' },
  { id: 'viv_sunset', name: 'Sunset', css: 'sepia(.28) saturate(1.45) hue-rotate(-16deg) contrast(1.04)' },
  { id: 'viv_vivid', name: 'Vivid', css: 'saturate(1.5) contrast(1.1) brightness(1.02)' },
  { id: 'bw_matte', name: 'Matte', css: 'grayscale(1) contrast(.82) brightness(1.12)' },
  { id: 'bw_noir', name: 'Noir', css: 'grayscale(1) contrast(1.45) brightness(.88)' },
  { id: 'bw_sepia', name: 'Sepia', css: 'sepia(.92) contrast(1.06)' },
  { id: 'bw_silver', name: 'Silver', css: 'grayscale(1) contrast(1.12) brightness(1.06)' },
] as const

export type LutId = (typeof LUTS)[number]['id']

export function lutCss(id: string) {
  return LUTS.find((l) => l.id === id)?.css ?? 'none'
}
