import { addDays } from '@/lib/policy'

/**
 * This calendar week (Mon to Sun) along a gentle arc. The arc fills up to
 * today; a knob marks today. Days where every main task was done get a dot.
 */
export function WeekArc({ date, week, total }: { date: string; week: { date: string; done: number }[]; total: number }) {
  const W = 360
  const R = 520
  const cx = W / 2
  const cy = R + 34
  const span = 0.31 // radians either side of centre
  const at = (t: number) => {
    const th = -span + t * span * 2
    return { x: cx + R * Math.sin(th), y: cy - R * Math.cos(th), deg: (th * 180) / Math.PI }
  }
  const r2 = (v: number) => Math.round(v * 100) / 100

  const today = new Date(`${date}T12:00:00`)
  const todayIdx = (today.getDay() + 6) % 7 // Monday = 0
  const monday = addDays(date, -todayIdx)
  const byDate = new Map(week.map((d) => [d.date, d.done]))
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(monday, i)
    const n = byDate.get(d) ?? 0
    return {
      i,
      label: new Date(`${d}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short' }),
      full: total > 0 && n >= total,
      partial: n > 0 && n < total,
      future: i > todayIdx,
    }
  })

  const start = at(0)
  const end = at(1)
  const now = at(todayIdx / 6)
  const arc = (to: { x: number; y: number }) => `M ${r2(start.x)} ${r2(start.y)} A ${R} ${R} 0 0 1 ${r2(to.x)} ${r2(to.y)}`

  return (
    <svg viewBox={`0 0 ${W} 96`} className="w-full overflow-visible" role="img" aria-label={`This week: ${days.filter((d) => d.full).length} full days so far`}>
      <path d={arc(end)} fill="none" stroke="rgba(31,25,21,0.1)" strokeWidth="5" strokeLinecap="round" />
      {todayIdx > 0 && <path d={arc(now)} fill="none" stroke="white" strokeWidth="5" strokeLinecap="round" style={{ filter: "drop-shadow(0 1px 2px rgba(31,25,21,0.15))" }} />}
      {days.map((d) => {
        const p = at(d.i / 6)
        const label = at(d.i / 6)
        const lx = cx + (R - 24) * Math.sin((label.deg * Math.PI) / 180)
        const ly = cy - (R - 24) * Math.cos((label.deg * Math.PI) / 180)
        return (
          <g key={d.i}>
            {d.full && d.i !== todayIdx && <circle cx={r2(p.x)} cy={r2(p.y)} r="4.5" fill="var(--kesar)" stroke="white" strokeWidth="2" />}
            {d.partial && d.i !== todayIdx && <circle cx={r2(p.x)} cy={r2(p.y)} r="3.5" fill="white" stroke="var(--kesar)" strokeWidth="1.5" />}
            <text
              x={r2(lx)}
              y={r2(ly)}
              transform={`rotate(${r2(label.deg)} ${r2(lx)} ${r2(ly)})`}
              textAnchor="middle"
              dominantBaseline="hanging"
              className="font-sans"
              style={{
                fontSize: 11,
                fontWeight: d.i === todayIdx ? 700 : 500,
                fill: d.i === todayIdx ? 'var(--ink)' : d.future ? 'rgba(31,25,21,0.35)' : 'rgba(31,25,21,0.6)',
              }}
            >
              {d.label}
            </text>
          </g>
        )
      })}
      <circle cx={r2(now.x)} cy={r2(now.y)} r="8" fill="white" style={{ filter: 'drop-shadow(0 2px 4px rgba(31,25,21,0.25))' }} />
      <circle cx={r2(now.x)} cy={r2(now.y)} r="3.5" fill="var(--kesar)" />
    </svg>
  )
}
