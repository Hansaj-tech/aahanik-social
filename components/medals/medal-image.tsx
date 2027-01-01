import type { Medal } from '@/lib/medals'
import { cn } from '@/lib/utils'

/** A medal's picture. One not earned yet is grey and faint; say so in words next to it. */
export function MedalImage({ medal, earned, large = false, className }: { medal: Medal; earned: boolean; large?: boolean; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/medals/${medal.id}${large ? '-large' : ''}.webp`} alt="" loading={large ? 'eager' : 'lazy'} decoding="async" draggable={false} className={cn('aspect-square', !earned && 'opacity-40 grayscale', className)} />
  )
}
