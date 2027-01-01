'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { CakeIcon, PenLine } from '@/components/icons'
import { TapLink } from '@/components/tap-link'
import { UserAvatar } from '@/components/user-avatar'
import { getBirthdaysAction } from '@/app/actions/profile'
import type { PublicUser } from '@/lib/dal/users'
import { withBhai } from '@/lib/format'
import { cn } from '@/lib/utils'

type Scope = 'kshetra' | 'everyone'

export function BirthdaysView({ myKshetra, myId, initial }: { myKshetra: string; myId: string; initial: PublicUser[] }) {
  const [scope, setScope] = useState<Scope>('kshetra')
  const [people, setPeople] = useState(initial)
  const [loading, startLoading] = useTransition()

  const pick = (next: Scope) => {
    if (next === scope) return
    setScope(next)
    startLoading(async () => {
      const res = await getBirthdaysAction(next)
      if (res.ok) setPeople(res.data)
      else {
        toast.error(res.error)
        setScope(scope)
      }
    })
  }

  return (
    <>
      <h1 className="flex items-center gap-2 text-display text-orange-900 dark:text-ink">
        <CakeIcon className="h-6 w-6" />
        Birthdays today
      </h1>

      <div className="flex gap-2">
        {(['kshetra', 'everyone'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => pick(s)}
            aria-pressed={scope === s}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-caption font-medium transition-colors',
              scope === s
                ? 'bg-orange-500 text-white dark:bg-genda'
                : 'bg-orange-50 text-orange-600 hover:bg-orange-100 dark:bg-surface-elevated dark:text-muted-foreground',
            )}
          >
            {s === 'kshetra' ? `My Kshetra (${myKshetra})` : 'Everyone'}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="py-6 text-center text-body text-muted-foreground">Loading…</p>
      ) : people.length === 0 ? (
        <div className="rounded-3xl border border-orange-100 bg-white px-6 py-12 text-center shadow-card dark:border-hairline dark:bg-background">
          <h2 className="text-heading font-display text-orange-900 dark:text-ink">No birthdays today</h2>
          <p className="mx-auto mt-2 max-w-[40ch] text-body text-muted-foreground">
            Check back another day — this shows {scope === 'kshetra' ? `everyone in ${myKshetra}` : 'everyone in the app'} whose birthday falls today.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {people.map((p) => (
            <li key={p.id} className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 shadow-card dark:bg-background">
              <TapLink href={`/u/${p.username}`} className="flex min-w-0 flex-1 items-center gap-3">
                <UserAvatar name={p.displayName} src={p.avatarUrl} className="h-11 w-11" />
                <span className="min-w-0 flex-1 text-body font-medium text-foreground">{withBhai(p.displayName)}</span>
                {scope === 'everyone' && <span className="text-caption text-muted-foreground">{p.kshetra}</span>}
              </TapLink>
              {p.id !== myId && (
                <TapLink
                  href={`/gun/new?to=${p.username}`}
                  aria-label={`Write a ગુણ about ${p.displayName}`}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-orange-600 hover:bg-orange-50 dark:text-genda dark:hover:bg-muted"
                >
                  <PenLine className="h-4.5 w-4.5" />
                </TapLink>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
