import { useId } from 'react'
import { seal } from '@/components/home/super-badge'

const RIM = seal(48)
const FACE = seal(36)
const TICK = 'M34.5 51.5 45.5 62 65.5 40'
/** The medal leans back along one line, 28 degrees below level: it is squashed along that line and its
 * thickness runs along it too, as on a real coin. The last turn sets the tick nearly upright. */
const LEAN = 28
const TILT = `rotate(${LEAN}) scale(0.84 1) rotate(${-LEAN - 6}) translate(-50 -50)`
const DEPTH = Array.from({ length: 24 }, (_, i) => {
  const d = (24 - i) * 0.62
  const t = (LEAN * Math.PI) / 180
  return `translate(${(d * Math.cos(t)).toFixed(2)} ${(d * Math.sin(t)).toFixed(2)})`
})

/** The Super day badge as a thick, tilted medal floating between rings of light, for the
 * celebration card. The rings reach past the box on purpose; the card clips them. */
export function SuperMedal({ className }: { className?: string }) {
  const id = useId()
  const url = (name: string) => `url(#${id}${name})`
  return (
    <svg viewBox="0 0 240 240" aria-hidden className={className} overflow="visible">
      <defs>
        <linearGradient id={`${id}side`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#ffd98a" />
          <stop offset=".45" stopColor="#ff8f2e" />
          <stop offset=".75" stopColor="#ff7566" />
          <stop offset="1" stopColor="#ffb648" />
        </linearGradient>
        <linearGradient id={`${id}rim`} x1="0" y1="0" x2=".4" y2="1">
          <stop stopColor="#ffd27a" />
          <stop offset="1" stopColor="#ff8a24" />
        </linearGradient>
        <linearGradient id={`${id}face`} x1="0" y1="0" x2=".4" y2="1">
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor="#ffe6c4" />
        </linearGradient>
        <linearGradient id={`${id}tick`} x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#ff5f6d" />
          <stop offset="1" stopColor="#ff8a1f" />
        </linearGradient>
        <linearGradient id={`${id}fade`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".55" stopColor="#fff" />
          <stop offset=".85" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${id}rings`} maskUnits="userSpaceOnUse" x="-90" y="-100" width="420" height="420">
          <rect x="-90" y="-100" width="420" height="420" fill={url('fade')} />
        </mask>
        <filter id={`${id}floor`} x="-50%" y="-200%" width="200%" height="500%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      <g mask={url('rings')} className="medal-rings">
        {[190, 138, 106].map((r) => (
          <circle key={r} cx="120" cy="110" r={r} />
        ))}
      </g>

      <ellipse cx="124" cy="226" rx="54" ry="6" filter={url('floor')} className="medal-floor" />

      <g className="medal-in">
        <g transform="translate(113 103) scale(1.85)">
          {DEPTH.map((move) => (
            <path key={move} d={RIM} fill={url('side')} transform={`${move} ${TILT}`} />
          ))}
          <g transform={TILT}>
            <path d={RIM} fill={url('rim')} />
            <path d={RIM} fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1" />
            <path d={FACE} fill="#f07a1c" fillOpacity=".55" transform="translate(-1 -1.2)" />
            <path d={FACE} fill={url('face')} />
            <path d={TICK} fill="none" stroke={url('tick')} strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
      </g>
    </svg>
  )
}
