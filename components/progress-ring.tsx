import { useId } from 'react'
import { cn } from '@/lib/utils'

/**
 * Circular progress: a soft track and an arc, saffron to marigold unless `color` is given.
 * `inner` draws a second, thinner marigold arc inside it, for bonus tasks; it is hidden at 0.
 * The arc length transitions, so ticking a task visibly fills the ring.
 */
export function ProgressRing({
  value,
  inner = 0,
  size = 132,
  stroke = 12,
  track = 'rgba(255,255,255,0.25)',
  color,
  className,
  children,
}: {
  /** 0 to 1 */
  value: number
  /** 0 to 1 */
  inner?: number
  size?: number
  stroke?: number
  track?: string
  color?: string
  className?: string
  children?: React.ReactNode
}) {
  const gid = useId()
  const arc = (v: number, r: number, width: number, stroke: string) => {
    const circ = 2 * Math.PI * r
    const n = Math.max(0, Math.min(1, v))
    return (
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={stroke}
        strokeWidth={width}
        strokeLinecap="round"
        strokeDasharray={circ.toFixed(2)}
        strokeDashoffset={(circ * (1 - n)).toFixed(2)}
        style={{ transition: 'stroke-dashoffset 500ms var(--ease-out), opacity 200ms', opacity: n === 0 ? 0 : 1 }}
      />
    )
  }
  const r = (size - stroke) / 2
  return (
    <div className={cn('relative shrink-0', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <defs>
          <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1={size} y1={size / 2} x2={0} y2={size / 2}>
            <stop stopColor="var(--color-brand-700)" />
            <stop offset="1" stopColor="var(--color-brand-500)" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        {arc(value, r, stroke, color ?? `url(#${gid})`)}
        {arc(inner, r - stroke / 2 - 6, 5, 'var(--genda)')}
      </svg>
      {children && <div className="absolute inset-0 flex items-center justify-center">{children}</div>}
    </div>
  )
}
