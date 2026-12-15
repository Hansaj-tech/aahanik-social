import { cn } from '@/lib/utils'

/** Grey placeholders shown while a page loads. Each matches its page's layout so nothing jumps. */
export function Bone({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-2xl bg-hairline motion-reduce:animate-none', className)} />
}

export function PageSkeleton({ label = 'Loading', className, children }: { label?: string; className?: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-label={label} className={className}>
      {children}
    </div>
  )
}
