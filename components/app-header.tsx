'use client'

import { useRouter } from 'next/navigation'
import { useTransition, type ComponentProps } from 'react'
import { Button as AriaButton, MenuItem as AriaMenuItem } from 'react-aria-components'
import { signOut } from 'firebase/auth'
import { auth } from '@/lib/firebase'
import { Dropdown } from '@/components/base/dropdown/dropdown'
import { UserAvatar } from '@/components/user-avatar'
// lucide-react, not components/icons.tsx's filled Material Symbols — the sibling app's
// navbar dropdown uses lucide's thin outline icons throughout, a different visual
// language entirely. Matching "exactly" means matching the icon style, not just the color.
import { User, Trophy, FileText, ShieldCheck, Moon, Sun, LogOut, ChevronDown } from 'lucide-react'
import { useThemePref } from '@/components/theme-toggle'
import { cn } from '@/lib/utils'

interface AppHeaderProps {
  username: string
  displayName: string
  avatarUrl: string | null
  kshetra: string
  isAdmin: boolean
  /** True when something the person hasn't seen yet needs their attention — drives the red dot on the avatar. */
  needsAttention: boolean
}

/** One menu row, styled to match the sibling app's navbar dropdown exactly (12px radius,
 * px-3 py-2.5, 14px text, marigold icon) — not the generic Dropdown.Item, whose fixed
 * internal markup can't take on these colors/spacing, and whose `unstyled` mode silently
 * drops children, so it can't host custom content like the profile row below either. */
function Row({
  className,
  children,
  tone = 'default',
  ...props
}: ComponentProps<typeof AriaMenuItem> & { tone?: 'default' | 'danger' }) {
  return (
    <AriaMenuItem
      {...props}
      className={(state) =>
        cn(
          'flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm outline-hidden transition-colors',
          tone === 'danger' ? 'text-red-500' : 'text-orange-800 dark:text-genda',
          state.isFocused && (tone === 'danger' ? 'bg-red-50' : 'bg-orange-50 dark:bg-genda-soft/70'),
          state.isDisabled && 'cursor-not-allowed opacity-50',
          typeof className === 'function' ? className(state) : className,
        )
      }
    >
      {children}
    </AriaMenuItem>
  )
}

/** Sticky top bar: logo left, avatar (+ dropdown, + a red dot when something needs attention) right.
 * Sits alongside the existing bottom tab bar, not in place of it. */
export function AppHeader({ username, displayName, avatarUrl, kshetra, isAdmin, needsAttention }: AppHeaderProps) {
  const router = useRouter()
  const [pref, choose] = useThemePref()
  const [signingOut, startSignOut] = useTransition()
  const isDark = pref === 'dark'

  function handleSignOut() {
    startSignOut(async () => {
      await fetch('/api/auth/session', { method: 'DELETE' })
      await signOut(auth).catch(() => {})
      router.push('/sign-in')
      router.refresh()
    })
  }

  return (
    <header className="sticky top-0 z-40 border-b border-orange-100 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-sm dark:border-hairline dark:bg-background/90">
      <div className="mx-auto flex h-14 max-w-lg items-center justify-between px-4">
        {/* The sibling's actual navbar logo files — a single pre-made icon+wordmark image,
            swapped by theme — not an approximation built from this app's app-icon tile. */}
        <div className="flex items-center">
          <img src="/aahanik-navbar-light.svg" alt="Aahanik" className="h-7 w-auto dark:hidden" />
          <img src="/aahanik-navbar-dark.svg" alt="Aahanik" className="hidden h-7 w-auto dark:block" />
        </div>

        <Dropdown.Root>
          <AriaButton
            aria-label={`Account menu for ${displayName}`}
            className="group relative flex items-center gap-1.5 rounded-xl px-1 py-1 outline-focus-ring transition-colors hover:bg-orange-50 dark:hover:bg-surface"
          >
            <span className="relative">
              <UserAvatar
                name={displayName}
                src={avatarUrl}
                rounded={false}
                className="h-8 w-8 ring-2 ring-orange-200 transition-all group-hover:ring-orange-300 dark:ring-hairline"
              />
              {needsAttention && (
                <span aria-hidden className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white bg-red-500 dark:border-background" />
              )}
            </span>
            <ChevronDown aria-hidden strokeWidth={2} className="h-3.5 w-3.5 text-orange-400 transition-colors group-hover:text-orange-600 dark:text-genda" />
          </AriaButton>

          <Dropdown.Popover placement="bottom end" className="min-w-[200px] rounded-2xl border border-orange-100 bg-white p-1.5 shadow-xl ring-0 dark:border-genda-soft dark:bg-background">
            {/* Profile info — a plain row above the menu, not a menu item (nothing to select here). */}
            <div className="mb-1 flex items-center gap-2.5 border-b border-orange-50 px-3 py-3 dark:border-divider">
              <UserAvatar name={displayName} src={avatarUrl} rounded={false} className="h-9 w-9" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-orange-900 dark:text-ink">{displayName}</p>
                <p className="truncate text-xs text-orange-400 dark:text-muted-foreground">{kshetra}</p>
              </div>
            </div>

            <Dropdown.Menu aria-label="Account">
              <Row href="/settings" textValue="Edit Profile">
                <User aria-hidden strokeWidth={2} className="h-4 w-4 shrink-0 text-orange-500 dark:text-genda" />
                Edit Profile
              </Row>
              <Row href={`/u/${username}`} textValue="Achievements">
                <Trophy aria-hidden strokeWidth={2} className="h-4 w-4 shrink-0 text-orange-500 dark:text-genda" />
                Achievements
              </Row>
              <Row href="/settings" textValue="Monthly Report">
                <FileText aria-hidden strokeWidth={2} className="h-4 w-4 shrink-0 text-orange-500 dark:text-genda" />
                Monthly Report
              </Row>
              {isAdmin && (
                <Row href="/admin" textValue="Admin Panel">
                  <ShieldCheck aria-hidden strokeWidth={2} className="h-4 w-4 shrink-0 text-orange-500 dark:text-genda" />
                  Admin Panel
                </Row>
              )}

              <Dropdown.Separator />

              <Row textValue="Toggle dark mode" onAction={() => choose(isDark ? 'light' : 'dark')}>
                {isDark ? (
                  <Sun aria-hidden strokeWidth={2} className="h-4 w-4 shrink-0 text-orange-500 dark:text-genda" />
                ) : (
                  <Moon aria-hidden strokeWidth={2} className="h-4 w-4 shrink-0 text-orange-500 dark:text-genda" />
                )}
                <span className="flex-1">{isDark ? 'Light Mode' : 'Dark Mode'}</span>
                <span aria-hidden className={cn('relative h-5 w-9 shrink-0 rounded-full transition-colors duration-200', isDark ? 'bg-orange-600 dark:bg-genda' : 'bg-orange-200 dark:bg-genda-soft')}>
                  <span className={cn('absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200', isDark && 'translate-x-4')} />
                </span>
              </Row>

              <Dropdown.Separator />

              <Row tone="danger" textValue="Sign out" isDisabled={signingOut} onAction={handleSignOut}>
                <LogOut aria-hidden strokeWidth={2} className="h-4 w-4 shrink-0" />
                {signingOut ? 'Signing out…' : 'Sign Out'}
              </Row>
            </Dropdown.Menu>
          </Dropdown.Popover>
        </Dropdown.Root>
      </div>
    </header>
  )
}
