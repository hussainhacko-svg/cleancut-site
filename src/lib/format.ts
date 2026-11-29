/** `mm:ss.ff` at 30 fps, like the app's monospace timecode. */
export function timecode(sec: number) {
  const s = Math.max(0, sec)
  const m = Math.floor(s / 60)
  const whole = Math.floor(s % 60)
  const f = Math.floor((s - Math.floor(s)) * 30)
  return `${String(m).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${String(f).padStart(2, '0')}`
}

export function speedLabel(v: number) {
  const r = v >= 1 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100
  return `${r}×`
}

export const REPO = 'https://github.com/hussainhacko-svg/CleanCut'
export const RELEASES = `${REPO}/releases`
export const LATEST = `${REPO}/releases/latest`
