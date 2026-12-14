import { useId } from 'react'
import { cn } from '@/lib/utils'

/**
 * Circular progress: a soft track and a kesar gradient arc with round caps.
 * The arc length transitions, so ticking a task visibly fills the ring.
 */
export function ProgressRing({
  value,
  size = 132,
  stroke = 12,
  track = 'rgba(255,255,255,0.1)',
  className,
  children,
}: {
  /** 0 to 1 */
  value: number
  size?: number
  stroke?: number
  track?: string
  className?: string
  children?: React.ReactNode
}) {
  const id = useId().replace(/:/g, '')
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const v = Math.max(0, Math.min(1, value))
  return (
    <div className={cn('relative shrink-0', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <defs>
          <linearGradient id={`${id}-arc`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff9a5c" />
            <stop offset="100%" stopColor="#e2561b" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${id}-arc)`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ.toFixed(2)}
          strokeDashoffset={(circ * (1 - v)).toFixed(2)}
          style={{ transition: 'stroke-dashoffset 500ms var(--ease-out)', opacity: v === 0 ? 0 : 1 }}
        />
      </svg>
      {children && <div className="absolute inset-0 flex items-center justify-center">{children}</div>}
    </div>
  )
}
