import { useId } from 'react'
import { cn } from '@/lib/utils'

const TONES = {
  // On white: empty beads are quiet warm grey, the meru is ink.
  light: { empty: ['#ffffff', '#ece6e1'], emptyStroke: '#ddd4cd', thread: '#d6ccc5', meru: ['#5a4d45', '#1f1915'], tassel: '#1f1915', shadow: 0.1 },
  // On the ink card: empty beads are translucent, the meru is light.
  ink: { empty: ['rgba(255,255,255,0.22)', 'rgba(255,255,255,0.08)'], emptyStroke: 'rgba(255,255,255,0.18)', thread: 'rgba(255,255,255,0.22)', meru: ['#ffffff', '#cfc6bf'], tassel: '#cfc6bf', shadow: 0.25 },
} as const

/**
 * A mala (prayer beads), one bead per main task. Ticked beads are kesar, the
 * only accent colour; the larger meru bead and tassel sit at the bottom.
 */
export function Mala({
  done,
  size = 220,
  tone = 'light',
  className,
  children,
}: {
  done: boolean[]
  size?: number
  tone?: keyof typeof TONES
  className?: string
  children?: React.ReactNode
}) {
  const id = useId().replace(/:/g, '')
  const t = TONES[tone]
  const n = done.length
  const c = 100
  const r = 78
  const slots = n + 1 // slot 0 is the meru bead at the bottom
  const small = size < 80
  const beadR = small ? 12 : 11
  const round = (v: number) => Math.round(v * 100) / 100 // identical server/client markup
  const beads = done.map((filled, i) => {
    const a = Math.PI / 2 + ((i + 1) / slots) * Math.PI * 2
    return { x: round(c + r * Math.cos(a)), y: round(c + r * Math.sin(a)), filled }
  })
  const count = done.filter(Boolean).length
  const h = small ? size : size * 1.11

  return (
    <div className={cn('relative shrink-0', className)} style={{ width: size, height: h }}>
      <svg viewBox={small ? '0 0 200 200' : '0 0 200 222'} width={size} height={h} role="img" aria-label={`${count} of ${n} done`} className="overflow-visible">
        <defs>
          <radialGradient id={`${id}-done`} cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#f58a55" />
            <stop offset="100%" stopColor="#c9470f" />
          </radialGradient>
          <radialGradient id={`${id}-empty`} cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor={t.empty[0]} />
            <stop offset="100%" stopColor={t.empty[1]} />
          </radialGradient>
          <radialGradient id={`${id}-meru`} cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor={t.meru[0]} />
            <stop offset="100%" stopColor={t.meru[1]} />
          </radialGradient>
        </defs>

        <circle cx={c} cy={c} r={r} fill="none" stroke={t.thread} strokeWidth={small ? 2.5 : 1.5} />

        {!small && (
          <g stroke={t.tassel} strokeWidth="1.4" strokeLinecap="round">
            {[-5, -2.5, 0, 2.5, 5].map((dx) => (
              <path key={dx} d={`M${c} ${c + r + 12} q ${dx * 0.4} 11 ${dx} 26`} fill="none" />
            ))}
            <rect x={c - 4.5} y={c + r + 9} width="9" height="6" rx="2" fill={t.tassel} stroke="none" />
          </g>
        )}

        <circle cx={c} cy={c + r} r={beadR + 3} fill={`url(#${id}-meru)`} />

        {beads.map((b, i) => (
          <g key={i}>
            <circle cx={b.x + 1.4} cy={b.y + 2} r={beadR} fill="#000" opacity={t.shadow * (b.filled ? 1 : 0.6)} />
            <circle
              cx={b.x}
              cy={b.y}
              r={beadR}
              fill={b.filled ? `url(#${id}-done)` : `url(#${id}-empty)`}
              stroke={b.filled ? '#b53f0d' : t.emptyStroke}
              strokeWidth={small ? 2.5 : 1}
              style={{ transition: 'opacity 200ms' }}
            />
            {!small && <circle cx={b.x - 3.2} cy={b.y - 3.6} r={2.4} fill="#ffffff" opacity={b.filled ? 0.55 : tone === 'ink' ? 0.25 : 0.9} />}
          </g>
        ))}
      </svg>
      {children && (
        <div className="absolute inset-x-0 top-0 flex items-center justify-center" style={{ height: size }}>
          {children}
        </div>
      )}
    </div>
  )
}
