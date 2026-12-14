'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BookOpen, PenLine, ShieldCheck, Sun, User, Users } from 'lucide-react'
import { UserButton } from '@clerk/nextjs'
import { cn } from '@/lib/utils'

interface ShellProps {
  username: string
  isStaff: boolean
  children: React.ReactNode
}

export function AppShell({ username, isStaff, children }: ShellProps) {
  const pathname = usePathname()
  const tabs = [
    { href: '/', label: 'Aahanik', icon: Sun, active: pathname === '/' },
    { href: '/feed', label: 'Gun feed', icon: Users, active: pathname.startsWith('/feed') || (pathname.startsWith('/gun/') && pathname !== '/gun/new') },
    { href: '/gun/new', label: 'Write', icon: PenLine, active: pathname === '/gun/new', primary: true },
    { href: '/chaturmas', label: 'Chaturmas', icon: BookOpen, active: pathname.startsWith('/chaturmas') },
    { href: `/u/${username}`, label: 'Profile', icon: User, active: pathname === `/u/${username}` || pathname === '/me' },
  ]

  return (
    <div className="min-h-dvh bg-background pb-[calc(72px+env(safe-area-inset-bottom))] sm:pb-0">
      <header className="sticky top-0 z-40 border-b border-hairline bg-white/90 pt-[env(safe-area-inset-top)] text-ink backdrop-blur-md">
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
            <div className="ml-1 flex items-center">
              <UserButton>
                <UserButton.MenuItems>
                  <UserButton.Link label="Edit profile" labelIcon={<User className="h-4 w-4" />} href="/me" />
                </UserButton.MenuItems>
              </UserButton>
            </div>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-2xl">{children}</main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5">
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={t.active ? 'page' : undefined}
              className={cn(
                'flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-[12px] font-medium',
                t.active ? 'text-ink' : 'text-muted-foreground',
              )}
            >
              {t.primary ? (
                <span className="-mt-6 mb-0.5 flex h-12 w-12 items-center justify-center rounded-full bg-ink text-white ring-4 ring-white transition-transform duration-150 active:scale-95">
                  <t.icon className="h-5 w-5" />
                </span>
              ) : (
                <t.icon className="h-[22px] w-[22px]" strokeWidth={t.active ? 2.4 : 1.8} />
              )}
              {t.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  )
}
