import { useId, type ReactNode } from 'react'
import type { MedalId } from '../../lib/medals'
import type { LaterId } from './later'
import { at, FRAMES, scallop, type Frame } from './shapes'

type Metal = 'silver' | 'gold' | 'copper'
/** Top to bottom, so each rim catches light at the top and again near the bottom. */
const METALS: Record<Metal, string[]> = {
  silver: ['#ffffff', '#c9ced8', '#f4f6fa', '#99a1b0'],
  gold: ['#fff3bf', '#e8ad2e', '#ffe48a', '#b06f10'],
  copper: ['#ffe9d6', '#dc9b74', '#ffd9bd', '#a65f3c'],
}
const FLAME = 'M303 22C424 26 508 112 508 222C508 268 494 296 494 330C494 356 508 373 530 373C552 373 562 358 568 342C573 328 586 326 594 336C622 368 638 410 638 462C638 610 526 712 382 712C216 712 95 594 95 435C95 350 130 270 183 226C193 218 204 224 204 236C200 285 206 325 219 354C221 290 250 240 290 200C325 165 333 140 333 112C333 80 318 56 298 42C290 34 293 22 303 22Z'
const FLAME_IN = 'M412 265C418 262 423 266 421 273C405 320 400 365 420 410C445 460 508 500 508 580C508 650 450 698 372 698C292 698 233 645 233 575C233 540 243 510 258 489C261 485 265 486 267 490C275 515 288 535 303 540C315 542 320 530 316 518C290 440 300 330 412 265Z'
const HAND = 'M255-137v-337h83q5 0 10.5 1t10.5 3l245 92q26 10 44 31t18 48q0 8-5 13t-13 5h-73q-23 0-45.5-3.5T485-295l-73-24-10 28 75 26q26 9 54 11.5t56 2.5h195q42 0 70 31.5t28 75.5L567-48l-312-89ZM40-80v-394h154v394H40Zm606-376L482-616q-30-29-50-64.5T412-758q0-51 35.5-86.5T534-880q34 0 62 17.5t50 43.5q22-26 50-43.5t62-17.5q51 0 86.5 35.5T880-758q0 42-20 77.5T810-616L646-456Z'
const NOTE = 'M80 62Q80 56 86 54.500L130 44Q137 42.5 137 49V119A17 14 0 1 1 125 106V75L92 83V131A17 14 0 1 1 80 118Z'
const PETAL = 'M0 0C-19 -16 -19 -46 0 -68C19 -46 19 -16 0 0Z'
const LEAF = 'M0 0C-7 -5 -7 -15 0 -21C7 -15 7 -5 0 0Z'
const range = (count: number) => Array.from({ length: count }, (_, i) => i)

/** What the drawings below are given: paint and finish names that are safe to repeat on one page. */
interface Kit {
  /** Metal paint. */
  m: Record<Metal, string>
  /** Raised, with a bright top-left edge and a shadow. */
  up: string
  /** The same, for small parts. */
  fine: string
  soft: string
  num: (text: string, y: number, size: number, metal?: Metal | string, x?: number) => ReactNode
}
interface Art {
  frame: Frame
  rim: Metal
  /** Enamel: light, main, deep. */
  face: [string, string, string]
  /** Behind the frame. */
  back?: (k: Kit) => ReactNode
  /** Set into the enamel, cut off by the frame. */
  inside?: (k: Kit) => ReactNode
  /** On top, free to reach past the frame. */
  front: (k: Kit) => ReactNode
}

const flame = (k: Kit, x: number, y: number, h: number, outer: string, inner: string) => (
  <>
    {([[FLAME, outer, k.up], [FLAME_IN, inner, k.fine]] as const).map(([d, fill, finish]) => (
      <g key={d} filter={finish}>
        <path d={d} fill={fill} transform={`translate(${x} ${y}) scale(${h / 700}) translate(-366 -367)`} />
      </g>
    ))}
  </>
)
const lotus = (k: Kit, x: number, y: number, s: number, fills: [string, string, string]) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {([[-74, 0.8, 0], [74, 0.8, 0], [-44, 0.92, 1], [44, 0.92, 1], [-18, 0.98, 1], [18, 0.98, 1], [0, 1, 2]] as const).map(([turn, size, tone]) => (
      <path key={turn} d={PETAL} fill={fills[tone]} filter={k.fine} transform={`rotate(${turn}) scale(${size})`} />
    ))}
  </g>
)
const laurel = (k: Kit, r: number, fill: string) =>
  [-1, 1].map((side) => (
    <g key={side} filter={k.fine} fill={fill}>
      {range(8).map((i) => {
        const a = side * (168 - i * 17)
        const [x, y] = at(a, r)
        return <path key={i} d={LEAF} transform={`translate(${x} ${y}) rotate(${a - side * 62}) scale(${1.02 - i * 0.045})`} />
      })}
    </g>
  ))

/** The cut sides of a gem, for the octagon. */
const facets = (dark: string) =>
  range(8).map((i) => {
    const o = [at(i * 45 - 22.5, 80), at(i * 45 + 22.5, 80)]
    const q = [at(i * 45 + 22.5, 47), at(i * 45 - 22.5, 47)]
    return <path key={i} d={`M${[...o, ...q].map((p) => p.join(' ')).join('L')}Z`} fill={i % 2 ? '#fff' : dark} opacity={[0.42, 0.5, 0.06, 0.1, 0.34, 0.12, 0.1, 0.55][i]} stroke="#fff" strokeOpacity=".9" strokeWidth="1.5" />
  })

const ART: Record<MedalId | LaterId, Art> = {
  'first-light': {
    frame: 'circle', rim: 'copper', face: ['#ffd9a0', '#ff9d8a', '#5a7bf0'],
    inside: (k) => (
      <>
        <rect width="200" height="200" fill="#fff" opacity=".001" />
        {[62, 47].map((r, i) => <circle key={r} cx="100" cy="110" r={r} fill="#fff" opacity={0.16 + i * 0.1} />)}
        <circle cx="100" cy="110" r="32" fill={k.m.gold} filter={k.up} />
        <path d="M20 132C50 104 82 108 108 124C134 138 158 124 184 112V190H20Z" fill="#3f63d8" stroke={k.m.copper} strokeWidth="4" filter={k.up} />
        <path d="M14 164C50 134 92 134 122 148C146 158 168 152 190 142V200H14Z" fill="#253fa6" stroke={k.m.copper} strokeWidth="4" filter={k.up} />
      </>
    ),
    front: () => null,
  },
  'super-day': {
    frame: 'seal', rim: 'gold', face: ['#ffffff', '#fff3dc', '#ffd9a0'],
    inside: (k) => <path d={scallop(12, 60, 0.86)} fill="#fffdf8" stroke={k.m.gold} strokeWidth="3" filter={k.fine} />,
    front: (k) => <path d="M66 103 90 127 135 77" fill="none" stroke="#fb7a10" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" filter={k.up} />,
  },
  'streak-7': {
    frame: 'hexagon', rim: 'silver', face: ['#ffc46b', '#ff6a2b', '#c4230c'],
    front: (k) => (
      <>
        {flame(k, 100, 50, 88, '#ffb02e', '#fff0b8')}
        {k.num('7', 157, 82, 'silver')}
      </>
    ),
  },
  'gun-1': {
    frame: 'heart', rim: 'silver', face: ['#ffb3cf', '#f8487f', '#b3124f'],
    front: (k) => (
      <g transform="translate(101 97) rotate(38)">
        <path d="M0 -62C24 -46 26 0 7 30L0 38 -7 30C-26 0 -24 -46 0 -62Z" fill={k.m.silver} filter={k.up} />
        <path d="M0 -44V62M0 -12 13 -25M0 6 14 -8M0 -2 -13 -15M0 16 -13 2" fill="none" stroke="#b3124f" strokeOpacity=".5" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M-3.5 34H3.500L1.5 64H-1.500Z" fill={k.m.gold} filter={k.fine} />
      </g>
    ),
  },
  'aarti-7': {
    frame: 'arch', rim: 'gold', face: ['#ff9d5c', '#b3203a', '#4d0a26'],
    inside: (k) => <circle cx="100" cy="88" r="42" fill="#ffd45e" opacity=".75" filter={k.soft} />,
    front: (k) => (
      <>
        {flame(k, 100, 86, 62, '#ff9a1f', '#fff3c4')}
        <path d="M50 112C70 121 130 121 150 112C153 111 155 113 154 116C149 135 128 146 100 146C72 146 51 135 46 116C45 113 47 111 50 112Z" fill={k.m.gold} filter={k.up} />
        <path d="M88 145H112L119 156Q120 159 116 159H84Q80 159 81 156Z" fill={k.m.gold} filter={k.up} />
        {range(5).map((i) => <circle key={i} cx={72 + i * 14} cy={129 + (i % 4 ? 2 : 0)} r="3" fill="#b3203a" />)}
      </>
    ),
  },
  'shravan-21': {
    frame: 'shield', rim: 'silver', face: ['#8df0dc', '#12a594', '#04534f'],
    front: (k) => (
      <>
        <path d="M61 108V95A39 39 0 0 1 139 95V108" fill="none" stroke={k.m.silver} strokeWidth="10" strokeLinecap="round" filter={k.up} />
        {[50, 126].map((x) => <rect key={x} x={x} y="96" width="24" height="42" rx="11" fill={k.m.silver} filter={k.up} />)}
        {[10, 24, 36, 24, 10].map((h, i) => <rect key={i} x={81.5 + i * 8} y={112 - h / 2} width="5" height={h} rx="2.5" fill="#d8fff5" filter={k.fine} />)}
      </>
    ),
  },
  'rajipo-1k': {
    frame: 'circle', rim: 'gold', face: ['#fff2ac', '#f2bc33', '#a96a08'],
    inside: (k) => (
      <>
        {range(36).map((i) => { const [x, y] = at(i * 10, 60); return <circle key={i} cx={x} cy={y} r="2.4" fill={k.m.gold} filter={k.fine} /> })}
        <circle cx="100" cy="100" r="51" fill="#a8620a" stroke={k.m.gold} strokeWidth="3" filter={k.fine} />
      </>
    ),
    front: (k) => k.num('1K', 122, 62, 'gold'),
  },
  'streak-30': {
    frame: 'hexagon', rim: 'silver', face: ['#9cc4ff', '#2f6bff', '#142a9c'],
    front: (k) => (
      <>
        <rect x="55" y="62" width="90" height="84" rx="13" fill={k.m.silver} filter={k.up} />
        <path d="M61 86H139V131Q139 140 130 140H70Q61 140 61 131Z" fill="#1c3fc4" />
        {[76, 100, 124].map((x) => <rect key={x} x={x - 4} y="52" width="8" height="22" rx="4" fill={k.m.silver} filter={k.fine} />)}
        {k.num('30', 133, 54, 'silver')}
      </>
    ),
  },
  'mansi-21': {
    frame: 'flower', rim: 'silver', face: ['#e6dcff', '#9a78f5', '#4a239e'],
    inside: () => [58, 44].map((r) => <circle key={r} cx="100" cy="98" r={r} fill="#fff" opacity=".14" />),
    front: (k) => lotus(k, 100, 134, 0.98, ['#f272a6', '#ff9cc4', '#ffd3e4']),
  },
  'vachnamrut-30': {
    frame: 'shield', rim: 'gold', face: ['#b6f28a', '#2f9e44', '#0b4a27'],
    front: (k) => (
      <>
        <path d="M100 76C84 62 62 60 44 66Q42 67 42 70V130Q42 134 46 133C64 129 84 131 100 143C116 131 136 129 154 133Q158 134 158 130V70Q158 67 156 66C138 60 116 62 100 76Z" fill={k.m.gold} filter={k.up} />
        {[-1, 1].map((s) => (
          <g key={s} transform={`translate(100 0) scale(${s} 1)`}>
            <path d="M1 79C15 66 34 63 51 67V125C34 122 16 125 1 136Z" fill="#fffaf0" filter={k.fine} />
            <path d="M12 86C22 79 32 77 42 78M12 98C22 91 32 89 42 90M12 110C22 103 32 101 42 102" fill="none" stroke="#c9a86a" strokeWidth="3" strokeLinecap="round" />
          </g>
        ))}
        <path d="M95 74H105V160L100 154 95 160Z" fill="#e5383b" filter={k.fine} />
      </>
    ),
  },
  'vato-30': {
    frame: 'shield', rim: 'gold', face: ['#c3cdff', '#4a5bd0', '#171f63'],
    front: (k) => (
      <>
        <path d="M62 60H138Q153 60 153 75V113Q153 128 138 128H104L83 147Q79 150 79 145V128H62Q47 128 47 113V75Q47 60 62 60Z" fill="#fffaf0" stroke={k.m.gold} strokeWidth="4" filter={k.up} />
        {[78, 110].map((x) => <path key={x} d={`M${x} 109C${x - 9} 109 ${x - 12} 102 ${x - 12} 95C${x - 12} 85 ${x - 5} 78 ${x + 5} 76Q${x + 8} 76 ${x + 6} 79C${x + 2} 82 ${x} 85 ${x} 88C${x + 7} 88 ${x + 11} 92 ${x + 11} 98C${x + 11} 104 ${x + 7} 109 ${x} 109Z`} fill="#e8a21c" transform="translate(6 1)" filter={k.fine} />)}
      </>
    ),
  },
  'chesta-30': {
    frame: 'flower', rim: 'gold', face: ['#ffb8f0', '#c026a8', '#5b0a5e'],
    front: (k) => <path d={NOTE} fill={k.m.gold} filter={k.up} />,
  },
  'super-7': {
    frame: 'seal', rim: 'silver', face: ['#b8f1ff', '#1fa8e8', '#0a4c9c'],
    front: (k) => (
      <>
        {range(7).map((i) => {
          const [x, y] = at(-81 + i * 27, 54, 100, 107)
          return (
            <g key={i} transform={`translate(${x} ${y})`}>
              <circle r="9.5" fill={k.m.gold} filter={k.fine} />
              <path d="M-4 .3 -1 3.3 4.4 -3" fill="none" stroke="#8a4b00" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )
        })}
        {k.num('7', 150, 88, 'silver')}
      </>
    ),
  },
  'seva-25': {
    frame: 'flower', rim: 'gold', face: ['#e9f7a0', '#7cb518', '#33610a'],
    front: (k) => (
      <g filter={k.up}>
        <path d={HAND} transform="translate(45 151) scale(.114)" fill="#f3f5fa" />
      </g>
    ),
  },
  'gun-25': {
    frame: 'heart', rim: 'gold', face: ['#ff9a8c', '#e0202f', '#7d0618'],
    inside: (k) => <path d={FRAMES.heart} transform="translate(14 13.5) scale(.86)" fill="none" stroke={k.m.gold} strokeWidth="3.5" filter={k.fine} />,
    front: (k) => k.num('25', 121, 72, 'gold'),
  },
  'sabha-12': {
    frame: 'arch', rim: 'copper', face: ['#ffd9ae', '#c8643c', '#5e2415'],
    inside: () => <path d="M100 48C104 58 134 62 134 92V170H66V92C66 62 96 58 100 48Z" fill="#fff" opacity=".16" />,
    front: (k) => (
      <>
        {([[64, 108, 0.84, 'copper'], [136, 108, 0.84, 'copper'], [100, 100, 1.08, 'silver']] as const).map(([x, y, s, metal]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`} fill={k.m[metal]}>
            <circle cy="-17" r="14" filter={k.up} />
            <path d="M-25 44V26C-25 10 -14 2 0 2C14 2 25 10 25 26V44Q25 48 21 48H-21Q-25 48 -25 44Z" filter={k.up} />
          </g>
        ))}
      </>
    ),
  },
  'bhajan-100': {
    frame: 'flower', rim: 'gold', face: ['#ffc9b8', '#e2574c', '#6e1220'],
    front: (k) => (
      <path d={NOTE} fill={k.m.gold} filter={k.up} />
    ),
  },
  'rajipo-5k': {
    frame: 'octagon', rim: 'gold', face: ['#ffe3d8', '#ff7566', '#a3203f'],
    inside: () => facets('#7a1030'),
    front: (k) => k.num('5K', 121, 60, 'silver'),
  },
  'rajipo-10k': {
    frame: 'octagon', rim: 'silver', face: ['#d9fbff', '#2cc4d6', '#075f86'],
    inside: () => facets('#023e5c'),
    front: (k) => k.num('10K', 119, 54, 'silver'),
  },
  'super-30': {
    frame: 'seal', rim: 'gold', face: ['#d6a8ff', '#6d28d9', '#2a0a66'],
    front: (k) => (
      <>
        {laurel(k, 55, k.m.gold)}
        {k.num('30', 121, 62, 'gold')}
      </>
    ),
  },
  'streak-100': {
    frame: 'hexagon', rim: 'gold', face: ['#ff9fb0', '#c4123f', '#470419'],
    front: (k) => (
      <>
        {flame(k, 100, 49, 86, '#ff9a1f', '#fff0b8')}
        {k.num('100', 145, 66, 'gold')}
      </>
    ),
  },
  'super-100': {
    frame: 'circle', rim: 'gold', face: ['#a9f7d2', '#0c9c6c', '#04392c'],
    back: (k) => <path d={scallop(12, 95, 0.86)} fill={k.m.gold} filter={k.up} />,
    front: (k) => (
      <>
        <circle cx="100" cy="64" r="19" fill={k.m.gold} filter={k.up} />
        <path d="M91 64.5 97.5 71 109.5 57.5" fill="none" stroke="#04543d" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
        {k.num('100', 134, 60, 'gold')}
      </>
    ),
  },
  'streak-365': {
    frame: 'hexagon', rim: 'gold', face: ['#6b6f86', '#1d1f2e', '#05060c'],
    back: (k) => <path d={scallop(24, 95, 0.84)} fill={k.m.gold} filter={k.up} />,
    front: (k) => (
      <>
        {flame(k, 100, 47, 82, '#ff9a1f', '#fff0b8')}
        {k.num('365', 143, 66, 'gold')}
      </>
    ),
  },
}

/** One medal: metal rim, enamel face, raised emblem. */
export function Medal({ id, className }: { id: MedalId | LaterId; className?: string }) {
  const uid = useId()
  const url = (name: string) => `url(#${uid}${name})`
  const { frame, rim, face, back, inside, front } = ART[id]
  const shape = FRAMES[frame]
  const kit: Kit = {
    m: { silver: url('silver'), gold: url('gold'), copper: url('copper') },
    up: url('up'),
    fine: url('fine'),
    soft: url('soft'),
    num: (text, y, size, metal = 'silver', x = 100) => (
      <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight="700" letterSpacing="-.03em" fill={url(`num-${metal}`)} filter={url('up')} style={{ fontFamily: 'var(--font-display)' }}>
        {text}
      </text>
    ),
  }
  return (
    <svg viewBox="0 0 200 200" aria-hidden className={className} overflow="visible">
      <defs>
        {(Object.keys(METALS) as Metal[]).map((metal) => [
          <linearGradient key={metal} id={`${uid}${metal}`} x1=".2" y1="0" x2=".5" y2="1">
            {METALS[metal].map((c, i) => <stop key={i} offset={[0, 0.45, 0.72, 1][i]} stopColor={c} />)}
          </linearGradient>,
          <linearGradient key={`${metal}n`} id={`${uid}num-${metal}`} x1="0" y1="0" x2=".25" y2="1">
            <stop stopColor={METALS[metal][0]} />
            <stop offset="1" stopColor={METALS[metal][1]} />
          </linearGradient>,
        ])}
        <linearGradient id={`${uid}rim`} gradientUnits="userSpaceOnUse" x1="60" y1="20" x2="130" y2="185">
          {METALS[rim].map((c, i) => <stop key={i} offset={[0, 0.4, 0.68, 1][i]} stopColor={c} />)}
        </linearGradient>
        <linearGradient id={`${uid}face`} gradientUnits="userSpaceOnUse" x1="45" y1="25" x2="150" y2="180">
          {face.map((c, i) => <stop key={c} offset={[0, 0.48, 1][i]} stopColor={c} />)}
        </linearGradient>
        <clipPath id={`${uid}cut`}><path d={shape} /></clipPath>
        <mask id={`${uid}hole`} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
          <rect width="200" height="200" fill="#fff" />
          <path d={shape} fill="#000" />
        </mask>
        {([['up', 1.3, 3.2, 2.4, 0.42], ['fine', 0.7, 2, 1.1, 0.32]] as const).map(([name, blur, height, drop, dark]) => (
          <filter key={name} id={`${uid}${name}`} x="-25%" y="-25%" width="150%" height="160%" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceAlpha" stdDeviation={blur} result="b" />
            <feSpecularLighting in="b" surfaceScale={height} specularConstant="1" specularExponent="26" lightingColor="#fff" result="l"><feDistantLight azimuth="235" elevation="40" /></feSpecularLighting>
            <feComposite in="l" in2="SourceAlpha" operator="in" result="light" />
            <feSpecularLighting in="b" surfaceScale={height} specularConstant="1" specularExponent="22" lightingColor="#fff" result="d"><feDistantLight azimuth="55" elevation="40" /></feSpecularLighting>
            <feColorMatrix in="d" values="0 0 0 0 .12  0 0 0 0 .04  0 0 0 0 .06  0 0 0 .66 -.075" result="d2" />
            <feComposite in="d2" in2="SourceAlpha" operator="in" result="shade" />
            <feDropShadow in="SourceAlpha" dx="0" dy={drop} stdDeviation={drop} floodColor="#14040a" floodOpacity={dark} result="s" />
            <feMerge>{['s', 'SourceGraphic', 'shade', 'light'].map((layer) => <feMergeNode key={layer} in={layer} />)}</feMerge>
          </filter>
        ))}
        <filter id={`${uid}soft`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9" /></filter>
        <filter id={`${uid}cast`} x="-30%" y="-30%" width="160%" height="170%"><feGaussianBlur stdDeviation="5" /></filter>
        <filter id={`${uid}inner`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.2" /></filter>
      </defs>

      <path d={shape} transform="translate(0 7)" stroke="#000" strokeWidth="14" opacity=".28" filter={url('cast')} />
      {back?.(kit)}
      <g clipPath={url('cut')}>
        <path d={shape} fill={url('face')} />
        {/* Light turning across the enamel, as on brushed metal. */}
        <g filter={url('soft')}>
          <path d="M100 100 118 -20 190 10Z" fill="#fff" opacity=".5" />
          <path d="M100 100 210 60 210 130Z" fill={face[2]} opacity=".55" />
          <path d="M100 100 150 210 92 210Z" fill={face[0]} opacity=".5" />
          <path d="M100 100 -10 150 -10 90Z" fill={face[2]} opacity=".32" />
        </g>
        {inside?.(kit)}
        <path d={shape} fill="none" stroke="#12030a" strokeWidth="9" opacity=".5" transform="translate(0 2)" filter={url('inner')} />
      </g>
      <g filter={url('up')}>
        <path d={shape} fill="none" stroke={url('rim')} strokeWidth="15" strokeLinejoin="round" mask={url('hole')} />
      </g>
      {front(kit)}
    </svg>
  )
}
