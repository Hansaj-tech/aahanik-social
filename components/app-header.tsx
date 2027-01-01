import Link from 'next/link'
import { UserAvatar } from '@/components/user-avatar'

interface AppHeaderProps {
  username: string
  displayName: string
  avatarUrl: string | null
  /** True when something the person hasn't seen yet needs their attention — drives the red dot on the avatar. */
  needsAttention: boolean
}

/** Sticky top bar: logo left, the person's photo right (+ a red dot when something needs attention).
 * The photo opens their profile directly; Settings and sign out are reached from there. */
export function AppHeader({ username, displayName, avatarUrl, needsAttention }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-lg items-center justify-between px-4">
        {/* The sibling's actual navbar logo files — a single pre-made icon+wordmark image,
            swapped by theme — not an approximation built from this app's app-icon tile. */}
        <div className="flex items-center">
          <img src="/aahanik-navbar-light.svg" alt="Aahanik" className="h-7 w-auto dark:hidden" />
          <img src="/aahanik-navbar-dark.svg" alt="Aahanik" className="hidden h-7 w-auto dark:block" />
        </div>

        <Link
          href={`/u/${username}`}
          aria-label="Your profile"
          className="relative -mr-1.5 rounded-full p-1.5 transition-[background-color,scale] duration-150 ease-[var(--ease-out)] hover:bg-surface-elevated active:scale-[0.96] active:bg-surface-elevated"
        >
          <UserAvatar name={displayName} src={avatarUrl} className="flex h-8 w-8 ring-2 ring-hairline" />
          {needsAttention && (
            <span aria-hidden className="absolute right-1 top-1 h-3 w-3 rounded-full border-2 border-background bg-error-solid" />
          )}
        </Link>
      </div>
    </header>
  )
}
