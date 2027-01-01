import { Avatar } from '@/components/base/avatar/avatar'
import { cn } from '@/lib/utils'

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

/**
 * A person's photo, or their initials the way Apple's Contacts shows them: always a circle,
 * white on solid grey, with the letters sized to the circle. Set the size with className (h-/w-),
 * and change the grey with fallbackClassName.
 */
export function UserAvatar({
  name,
  src,
  className,
  fallbackClassName,
  streak,
}: {
  name: string
  src: string | null
  className?: string
  fallbackClassName?: string
  /** Renders a marigold ring that grows with streak length — a long streak becomes
   * visible recognition wherever this person's avatar shows up, not just a number on
   * their own profile. Omit where streak data isn't already being fetched for this view. */
  streak?: number
}) {
  const aura =
    streak == null || streak < 1
      ? undefined
      : streak >= 30
        ? 'shadow-[0_0_0_2px_var(--color-genda),0_0_14px_3px_color-mix(in_srgb,var(--genda)_55%,transparent)]'
        : streak >= 7
          ? 'shadow-[0_0_0_2px_var(--color-genda)]'
          : 'shadow-[0_0_0_1.5px_var(--color-genda-soft)]'
  return (
    <Avatar
      src={src}
      alt={name}
      initials={initials(name)}
      className={cn('h-9 w-9 [container-type:size] [&_span]:text-[max(11px,40cqw)] [&_span]:font-semibold [&_span]:leading-none [&_span]:text-white', aura, className)}
      contentClassName={cn('bg-[#636366]', fallbackClassName)}
    />
  )
}
