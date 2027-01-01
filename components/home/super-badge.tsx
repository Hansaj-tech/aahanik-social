import { useId } from 'react'

/** A ten-point seal round 50,50: rounded tips with scooped sides between them. */
export const seal = (r: number) => {
  const at = (deg: number, q: number) => {
    const t = (deg * Math.PI) / 180
    return `${(50 + q * Math.sin(t)).toFixed(1)} ${(50 - q * Math.cos(t)).toFixed(1)}`
  }
  const tips = Array.from({ length: 10 }, (_, i) => 18 + i * 36)
  return `M${at(tips[0] - 4, r * 0.97)}${tips.map((t) => `Q${at(t, r * 1.03)} ${at(t + 4, r * 0.97)}Q${at(t + 18, r * 0.8)} ${at(t + 32, r * 0.97)}`).join('')}Z`
}
const RIM = seal(48)
const FACE = seal(35)

/** The Super day badge: a bright orange seal with a pale centre and an orange tick. The other day
 * marks are grey, so this is the only one that calls for attention. */
export function SuperBadge({ className }: { className?: string }) {
  const id = useId()
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={className}>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#ffb648" />
        <stop offset="1" stopColor="#ff8420" />
      </linearGradient>
      <path d={RIM} fill={`url(#${id})`} />
      <path d={FACE} fill="#fff4e3" />
      <path d="M34.5 51.5 45.5 62 65.5 40" fill="none" stroke="#f07000" strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
