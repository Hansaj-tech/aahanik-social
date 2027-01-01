/** Frame outlines, drawn in a 200 x 200 box. The shape says what kind of medal it is:
 * hexagon for streaks, seal for Super days, arch for the mandir, shield for scripture,
 * flower for practice, heart for ગુણ. */
type P = readonly [number, number]
const n = (v: number) => +v.toFixed(2)
export const at = (deg: number, r: number, cx = 100, cy = 100): P => [n(cx + r * Math.sin((deg * Math.PI) / 180)), n(cy - r * Math.cos((deg * Math.PI) / 180))]

/** A polygon with its corners rounded off by `r`. */
export function rounded(pts: readonly P[], r: number) {
  const seg = pts.map((p, i) => {
    const toward = (q: P): P => {
      const d = Math.hypot(q[0] - p[0], q[1] - p[1])
      return [n(p[0] + ((q[0] - p[0]) * r) / d), n(p[1] + ((q[1] - p[1]) * r) / d)]
    }
    return `${toward(pts[(i + pts.length - 1) % pts.length]).join(' ')}Q${p.join(' ')} ${toward(pts[(i + 1) % pts.length]).join(' ')}`
  })
  return `M${seg.join('L')}Z`
}
const ring = (count: number, r: number, from = 0) => Array.from({ length: count }, (_, i) => at(from + (i * 360) / count, r))

/** Rounded tips with scooped sides, the same family as the Super day badge. */
export function scallop(count: number, r: number, dip: number) {
  const step = 360 / count
  const k = step / 9
  return `M${at(-k, r * 0.97).join(' ')}${ring(count, r * 1.03).map((t, i) => {
    const a = i * step
    return `Q${t.join(' ')} ${at(a + k, r * 0.97).join(' ')}Q${at(a + step / 2, r * dip).join(' ')} ${at(a + step - k, r * 0.97).join(' ')}`
  }).join('')}Z`
}
/** Round petals that meet in points. */
export function petals(count: number, r: number, bulge: number) {
  const pts = ring(count, r, 180 / count)
  return `M${pts[0].join(' ')}${pts.map((_, i) => `A${bulge} ${bulge} 0 0 1 ${pts[(i + 1) % count].join(' ')}`).join('')}Z`
}

export const FRAMES = {
  circle: 'M100 30A70 70 0 1 1 100 170A70 70 0 1 1 100 30Z',
  hexagon: rounded(ring(6, 77), 15),
  octagon: rounded(ring(8, 75, 22.5), 9),
  seal: scallop(12, 76, 0.86),
  flower: petals(8, 65, 27),
  shield: 'M96 28.5Q100 26.5 104 28.5C120 37 138 42 158 43Q166 43.5 166 52V96C166 134 140 158 104 173.5Q100 175 96 173.5C60 158 34 134 34 96V52Q34 43.5 42 43C62 42 80 37 96 28.5Z',
  arch: 'M100 22C105 35 116 37 125 41C135 45 141 52 142 61C153 65 160 74 160 86V158Q160 170 148 170H52Q40 170 40 158V86C40 74 47 65 58 61C59 52 65 45 75 41C84 37 95 35 100 22Z',
  heart: 'M100 171C92 171 28 124 28 81C28 55 47 37 69 37C83 37 94 44 100 55C106 44 117 37 131 37C153 37 172 55 172 81C172 124 108 171 100 171Z',
} as const
export type Frame = keyof typeof FRAMES
