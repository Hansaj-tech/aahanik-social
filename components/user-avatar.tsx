import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function UserAvatar({ name, src, className }: { name: string; src: string | null; className?: string }) {
  return (
    <Avatar className={cn('h-9 w-9', className)}>
      {src && <AvatarImage src={src} alt={name} />}
      <AvatarFallback className="bg-primary/15 text-micro font-semibold text-primary">{initials(name)}</AvatarFallback>
    </Avatar>
  )
}
