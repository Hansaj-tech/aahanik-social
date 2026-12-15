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
}: {
  name: string
  src: string | null
  className?: string
  fallbackClassName?: string
}) {
  return (
    <Avatar
      src={src}
      alt={name}
      initials={initials(name)}
      className={cn('h-9 w-9 [&_span]:text-caption [&_span]:font-medium [&_span]:text-ink-soft', className)}
      contentClassName={cn('bg-surface', fallbackClassName)}
    />
  )
}
