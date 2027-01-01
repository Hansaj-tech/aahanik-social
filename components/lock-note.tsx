import { Lock } from '@/components/icons'

/** The line under a field whose answer is fixed, or hard to change, once saved. */
export function LockNote({ children }: { children: string }) {
  return (
    <span className="flex items-start gap-1.5">
      <Lock aria-hidden className="mt-0.5 h-[18px] w-[18px] shrink-0 text-brand-600" />
      {children}
    </span>
  )
}
