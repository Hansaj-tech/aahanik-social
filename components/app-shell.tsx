'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BookOpen, CheckSquare, Home, PenLine, ShieldCheck, User } from 'lucide-react'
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
    { href: '/', label: 'Feed', icon: Home, active: pathname === '/' },
    { href: '/today', label: 'Today', icon: CheckSquare, active: pathname.startsWith('/today') },
    { href: '/gun/new', label: 'Gun', icon: PenLine, active: pathname === '/gun/new', primary: true },
    { href: '/chaturmas', label: 'Chaturmas', icon: BookOpen, active: pathname.startsWith('/chaturmas') },
    { href: `/u/${username}`, label: 'Profile', icon: User, active: pathname === `/u/${username}` || pathname === '/me' },
  ]

  return (
    <div className="min-h-screen bg-background pb-20 sm:pb-0">
      <header className="sticky top-0 z-40 border-b border-border bg-card/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <Image src="/baps-logo.png" alt="" width={30} height={30} className="object-contain" />
            <span className="text-lg font-bold text-foreground">Aahanik</span>
          </Link>
          <nav className="flex items-center gap-1">
            <div className="hidden items-center gap-1 sm:flex">
              {tabs.map((t) => (
                <Link
                  key={t.href}
                  href={t.href}
                  className={cn(
                    'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
                    t.active ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <t.icon className="h-4 w-4" />
                  {t.label}
                </Link>
              ))}
            </div>
            {isStaff && (
              <Link
                href="/admin"
                aria-label="Admin"
                className={cn(
                  'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium',
                  pathname.startsWith('/admin') ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <ShieldCheck className="h-4 w-4" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            )}
            <div className="ml-1">
              <UserButton>
                <UserButton.MenuItems>
                  <UserButton.Link label="Edit profile" labelIcon={<User className="h-4 w-4" />} href="/me" />
                </UserButton.MenuItems>
              </UserButton>
            </div>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-6">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur-md sm:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className={cn(
                'flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium',
                t.active ? 'text-primary' : 'text-muted-foreground',
              )}
            >
              {t.primary ? (
                <span className="-mt-5 flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
                  <t.icon className="h-5 w-5" />
                </span>
              ) : (
                <t.icon className="h-5 w-5" />
              )}
              {t.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  )
}
