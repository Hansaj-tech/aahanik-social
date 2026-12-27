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
 * A person's photo, or their initials. Untitled UI's Avatar; size it with
 * className (h-/w-), and tint the initials background with fallbackClassName.
 */
export function UserAvatar({
  name,
  src,
  className,
  fallbackClassName,
  streak,
  rounded,
}: {
  name: string
  src: string | null
  className?: string
  fallbackClassName?: string
  /** Renders a marigold ring that grows with streak length — a long streak becomes
   * visible recognition wherever this person's avatar shows up, not just a number on
   * their own profile. Omit where streak data isn't already being fetched for this view. */
  streak?: number
  /** False gives the sibling app's squarish navbar-avatar tile (rounded-[7px]) instead of a circle. */
  rounded?: boolean
}) {
  const aura =
    streak == null || streak < 1
      ? undefined
      : streak >= 30
        ? 'shadow-[0_0_0_2px_var(--color-genda),0_0_14px_3px_rgba(245,166,35,0.55)]'
        : streak >= 7
          ? 'shadow-[0_0_0_2px_var(--color-genda)]'
          : 'shadow-[0_0_0_1.5px_var(--color-genda-soft)]'
  return (
    <Avatar
      src={src}
      alt={name}
      initials={initials(name)}
      rounded={rounded}
      className={cn('h-9 w-9 [&_span]:text-caption [&_span]:font-medium [&_span]:text-ink-soft', aura, className)}
      contentClassName={cn('bg-surface', fallbackClassName)}
    />
  )
}
