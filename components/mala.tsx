import { cn } from '@/lib/utils'

/**
 * A mala (prayer beads) with one bead per daily task. Filled beads are
 * marigold; the larger saffron meru bead and tassel sit at the bottom,
 * as on a real mala. Light comes from the top-left.
 */
export function Mala({
  done,
  size = 220,
  className,
  tone = 'light',
  children,
}: {
  done: boolean[]
  size?: number
  className?: string
  /** 'kesar' when drawn on the saffron ground: darker meru, white thread and tassel. */
  tone?: 'light' | 'kesar'
  children?: React.ReactNode
}) {
  const onKesar = tone === 'kesar'
  const thread = onKesar ? 'rgba(255,255,255,0.75)' : '#c9b6ab'
  const tassel = onKesar ? '#ffffff' : '#b8410f'
  const n = done.length
  const c = 100
  const r = 78
  const slots = n + 1 // slot 0 is the meru bead at the bottom
  const beadR = size < 80 ? 12 : 11.5
  const beads = done.map((filled, i) => {
    // Start just after the meru and go clockwise (up the left side, over the top).
    const a = Math.PI / 2 + ((i + 1) / slots) * Math.PI * 2
    // Round so server and browser produce identical markup (trig differs in the last digits).
    const round = (v: number) => Math.round(v * 100) / 100
    return { x: round(c + r * Math.cos(a)), y: round(c + r * Math.sin(a)), filled }
  })
  const count = done.filter(Boolean).length
  const small = size < 80

  return (
    <div className={cn('relative shrink-0', className)} style={{ width: size, height: small ? size : size * 1.11 }}>
      <svg viewBox={small ? '0 0 200 200' : '0 0 200 222'} width={size} height={small ? size : size * 1.11} role="img" aria-label={`${count} of ${n} done`} className="overflow-visible">
        <defs>
          <radialGradient id="mala-genda" cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#ffd27a" />
            <stop offset="100%" stopColor="#e8900c" />
          </radialGradient>
          <radialGradient id="mala-empty" cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#efe7e2" />
          </radialGradient>
          <radialGradient id="mala-meru" cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#f47a3f" />
            <stop offset="100%" stopColor="#b8410f" />
          </radialGradient>
          <radialGradient id="mala-rudraksha" cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#8a3b22" />
            <stop offset="100%" stopColor="#3d1a10" />
          </radialGradient>
        </defs>

        {/* thread */}
        <circle cx={c} cy={c} r={r} fill="none" stroke={thread} strokeWidth={small ? 2.5 : 1.5} />

        {/* tassel */}
        {!small && (
          <g stroke={tassel} strokeWidth="1.6" strokeLinecap="round">
            {[-6, -3, 0, 3, 6].map((dx) => (
              <path key={dx} d={`M${c} ${c + r + 12} q ${dx * 0.4} 12 ${dx} 30`} fill="none" />
            ))}
            <rect x={c - 5} y={c + r + 9} width="10" height="7" rx="2" fill={tassel} stroke="none" />
          </g>
        )}

        {/* meru bead */}
        <circle cx={c} cy={c + r} r={beadR + 3} fill={onKesar ? 'url(#mala-rudraksha)' : 'url(#mala-meru)'} />
        <circle cx={c - 4} cy={c + r - 5} r={3} fill="#ffffff" opacity={0.45} />

        {beads.map((b, i) => (
          <g key={i} className="mala-bead" data-filled={b.filled} style={{ transformOrigin: `${b.x}px ${b.y}px` }}>
            {/* cast shadow, down-right */}
            <circle cx={b.x + 1.6} cy={b.y + 2.2} r={beadR} fill="#2b1712" opacity={0.12} />
            <circle
              cx={b.x}
              cy={b.y}
              r={beadR}
              fill={b.filled ? 'url(#mala-genda)' : 'url(#mala-empty)'}
              stroke={b.filled ? '#c97806' : '#d8c8bf'}
              strokeWidth={small ? 2.5 : 1.2}
            />
            {!small && <circle cx={b.x - 3.5} cy={b.y - 4} r={2.6} fill="#ffffff" opacity={b.filled ? 0.7 : 0.9} />}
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
