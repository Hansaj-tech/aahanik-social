import { Heart } from '@/components/icons'
import { cn } from '@/lib/utils'

const DOTS = ['var(--praise)', '#f5a623', '#7c3aed', '#0d9488', 'var(--praise)', '#0284c7', '#f5a623']

/** The praise heart. `burst` plays once on the tap that praises: the heart pops, a ring opens, dots fly out. */
export function PraiseHeart({ on, burst, onDone }: { on: boolean; burst: boolean; onDone: () => void }) {
  return (
    <span aria-hidden className="relative flex h-6 w-6 items-center justify-center">
      {burst && (
        <>
          <span className="heart-ring absolute inset-0 rounded-full" />
          {DOTS.map((c, i) => (
            <span key={i} className="heart-dot absolute left-1/2 top-1/2 -ml-0.5 -mt-0.5 h-1 w-1 rounded-full" style={{ backgroundColor: c, '--a': `${(360 / DOTS.length) * i}deg` } as React.CSSProperties} />
          ))}
        </>
      )}
      <span className={cn('flex', on && 'text-(--praise)', burst && 'heart-pop')} onAnimationEnd={onDone}>
        <Heart weight={on ? 'fill' : 'regular'} className="h-6 w-6" />
      </span>
    </span>
  )
}
