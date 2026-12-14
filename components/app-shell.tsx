'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BookOpen, PenLine, ShieldCheck, Sun, User, Users } from 'lucide-react'
import { UserAvatar } from '@/components/user-avatar'
import { cn } from '@/lib/utils'

interface ShellProps {
  username: string
  displayName: string
  avatarUrl: string | null
  isStaff: boolean
  children: React.ReactNode
}

export function AppShell({ username, displayName, avatarUrl, isStaff, children }: ShellProps) {
  const pathname = usePathname()
  const tabs = [
    { href: '/', label: 'Aahanik', icon: Sun, active: pathname === '/' },
    { href: '/feed', label: 'Gun feed', icon: Users, active: pathname.startsWith('/feed') || (pathname.startsWith('/gun/') && pathname !== '/gun/new') },
    { href: '/gun/new', label: 'Write', icon: PenLine, active: pathname === '/gun/new', primary: true },
    { href: '/chaturmas', label: 'Chaturmas', icon: BookOpen, active: pathname.startsWith('/chaturmas') },
    { href: `/u/${username}`, label: 'Profile', icon: User, active: pathname === `/u/${username}` || pathname === '/settings' },
  ]

  return (
    <div className="min-h-dvh bg-surface pb-[calc(64px+env(safe-area-inset-bottom))] sm:pb-0">
      {/* Home has its own greeting row on phones, so the bar is hidden there. */}
      <header
        className={cn(
          'sticky top-0 z-40 border-b border-hairline bg-white/90 pt-[env(safe-area-inset-top)] text-ink backdrop-blur-md',
          pathname === '/' && 'hidden sm:block',
        )}
      >
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-3 px-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full">
              <Image src="/baps-logo.png" alt="" width={24} height={24} className="object-contain" />
            </span>
            <span className="font-display text-[22px] font-extrabold leading-none">Aahanik</span>
          </Link>
          <nav className="flex items-center gap-1" aria-label="Main">
            <div className="hidden items-center sm:flex">
              {tabs.map((t) => (
                <Link
                  key={t.href}
                  href={t.href}
                  aria-current={t.active ? 'page' : undefined}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-[15px] font-medium transition-colors',
                    t.active ? 'bg-surface text-ink' : 'text-muted-foreground hover:text-ink',
                  )}
                >
                  {t.label}
                </Link>
              ))}
            </div>
            {isStaff && (
              <Link
                href="/admin"
                aria-label="Admin"
                aria-current={pathname.startsWith('/admin') ? 'page' : undefined}
                className={cn(
                  'flex h-9 items-center gap-1.5 rounded-full px-3 text-[15px] font-medium',
                  pathname.startsWith('/admin') ? 'bg-surface text-ink' : 'text-muted-foreground hover:text-ink',
                )}
              >
                <ShieldCheck className="h-4 w-4" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            )}
            <Link href={`/u/${username}`} aria-label="Your profile" className="ml-1 rounded-full transition-transform duration-150 ease-[var(--ease-out)] active:scale-95">
              <UserAvatar name={displayName} src={avatarUrl} className="h-8 w-8" />
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-2xl">{children}</main>

      {/* Tab bar, docked to the bottom edge */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden"
      >
        <div className="mx-auto grid h-16 max-w-md grid-cols-5">
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={t.active ? 'page' : undefined}
              aria-label={t.primary ? t.label : undefined}
              className={cn(
                'flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-[color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.94]',
                t.active ? 'text-ink' : 'text-muted-foreground',
              )}
            >
              {t.primary ? (
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-white">
                  <t.icon className="h-[18px] w-[18px]" />
                </span>
              ) : (
                <>
                  <t.icon className="h-[22px] w-[22px]" strokeWidth={t.active ? 2.3 : 1.8} />
                  {t.label}
                </>
              )}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  )
}
