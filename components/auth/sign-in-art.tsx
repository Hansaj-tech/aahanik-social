import { AartiIcon, MansiIcon, OtherIcon, PoojaIcon, VanchanIcon } from '@/components/icons'

/** The five parts of Aahanik, each a flower in its own colour. */
const FLOWERS = [
  { Icon: AartiIcon, fill: '#9a3412', x: 160, y: 62, r: 46, turn: 0 },
  { Icon: MansiIcon, fill: '#5b21b6', x: 62, y: 118, r: 50, turn: 20 },
  { Icon: VanchanIcon, fill: '#075985', x: 259, y: 124, r: 48, turn: -14 },
  { Icon: PoojaIcon, fill: '#831843', x: 108, y: 224, r: 48, turn: 34 },
  { Icon: OtherIcon, fill: '#0f766e', x: 214, y: 228, r: 50, turn: 8 },
]
const SPARKLES = [[92, 36, 7], [236, 44, 9], [160, 146, 10], [22, 196, 7], [298, 204, 7], [160, 276, 6]]

export function SignInArt() {
  return (
    <svg viewBox="0 0 320 288" aria-hidden className="max-h-[40dvh] w-full">
      {SPARKLES.map(([x, y, s]) => (
        <path key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`} d="M0-1Q.15-.15 1 0 .15.15 0 1-.15.15-1 0-.15-.15 0-1Z" fill="#f5a623" />
      ))}
      {FLOWERS.map(({ Icon, fill, x, y, r, turn }) => (
        <g key={fill} transform={`translate(${x} ${y})`}>
          <g fill={fill} transform={`rotate(${turn})`}>
            <circle r={r * 0.62} />
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <circle key={a} r={r * 0.36} cy={r * -0.62} transform={`rotate(${a})`} />
            ))}
          </g>
          <Icon x={r * -0.5} y={r * -0.5} width={r} height={r} className="text-white" />
        </g>
      ))}
    </svg>
  )
}
