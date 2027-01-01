'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { CakeIcon, Compose } from '@/components/icons'
import { SegmentedButtons } from '@/components/segmented'
import { TapLink } from '@/components/tap-link'
import { UserAvatar } from '@/components/user-avatar'
import { getBirthdaysAction } from '@/app/actions/profile'
import type { PublicUser } from '@/lib/dal/users'
import { politeName } from '@/lib/format'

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
      <h1 className="text-display text-ink">Birthdays today</h1>

      <SegmentedButtons
        label="Whose birthdays"
        value={scope}
        onChange={pick}
        items={[
          { id: 'kshetra', label: `My Kshetra (${myKshetra})` },
          { id: 'everyone', label: 'Everyone' },
        ]}
      />

      {loading ? (
        <p className="py-6 text-center text-body text-muted-foreground">Loading…</p>
      ) : people.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-hairline bg-background px-4 py-12 text-center shadow-card">
          <CakeIcon className="h-10 w-10 text-muted-foreground" />
          <h2 className="mt-3 font-display text-heading text-ink">No birthdays today</h2>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {people.map((p) => (
            <li key={p.id} className="flex items-center gap-1 rounded-2xl border border-hairline bg-background py-3 pl-4 pr-2 shadow-card">
              <TapLink href={`/u/${p.username}`} className="flex min-w-0 flex-1 items-center gap-3">
                <UserAvatar name={p.displayName} src={p.avatarUrl} className="h-10 w-10 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body font-medium text-ink">{p.id === myId ? 'You' : politeName(p)}</span>
                  {scope === 'everyone' && <span className="block text-caption text-muted-foreground">{p.kshetra}</span>}
                </span>
              </TapLink>
              {p.id !== myId && (
                <TapLink
                  href={`/gun/new?to=${p.username}`}
                  aria-label={`Write a ગુણ about ${politeName(p)}`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-tint hover:bg-surface-elevated"
                >
                  <Compose className="h-6 w-6" />
                </TapLink>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
