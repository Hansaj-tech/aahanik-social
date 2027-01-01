'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Crown } from '@/components/icons'
import { FilterMenu } from '@/components/filter-menu'
import { TapLink } from '@/components/tap-link'
import { UserAvatar } from '@/components/user-avatar'
import type { LeaderboardView, LeaderRow } from '@/lib/dal/leaderboard'
import { withBhai } from '@/lib/format'
import { cn } from '@/lib/utils'

type Mode = 'monthly' | 'lifetime'

const pts = (n: number) => n.toLocaleString('en-IN')

/**
 * Block geometry per place. The top face is a lit trapezoid whose outer edge
 * slants back; the front face fades to white so the podium melts into the sheet.
 */
const BLOCK = {
  1: { front: 'h-36 from-white/35 to-white/90', face: 'h-6 [clip-path:polygon(7%_0,93%_0,100%_100%,0_100%)]' },
  2: { front: 'h-28 from-white/25 to-white/75', face: 'h-5 [clip-path:polygon(12%_0,100%_0,100%_100%,0_100%)]' },
  3: { front: 'h-28 from-white/25 to-white/75', face: 'h-5 [clip-path:polygon(0_0,88%_0,100%_100%,0_100%)]' },
} as const

/** One podium place: the person floats above a block that carries the big number. */
function Place({ r, place, delay }: { r: LeaderRow | undefined; place: 1 | 2 | 3; delay: number }) {
  const b = BLOCK[place]
  return (
    <div className="flex min-w-0 flex-col items-center">
      {r ? (
        <TapLink href={`/u/${r.username}`} className="mb-3 flex max-w-full flex-col items-center">
          {place === 1 && <Crown aria-hidden weight="fill" className="-mb-1 h-7 w-7 text-genda" />}
          <UserAvatar
            name={r.displayName}
            src={r.avatarUrl}
            className={cn('ring-2 ring-white/90 [&_span]:text-ink', place === 1 ? 'h-18 w-18' : 'h-16 w-16')}
            fallbackClassName="bg-white"
          />
          <span className="mt-2 max-w-full truncate px-1 text-caption font-medium text-white">{r.isMe ? 'You' : withBhai(r.displayName)}</span>
          <span className="text-caption tabular-nums text-white/90">{pts(r.points)}</span>
        </TapLink>
      ) : (
        <span aria-hidden className="mb-3" />
      )}
      <span className="podium-rise flex w-full flex-col" style={{ animationDelay: `${delay}ms` }}>
        <span aria-hidden className={cn('w-full bg-white/50', b.face)} />
        <span className={cn('flex w-full justify-center bg-gradient-to-b pt-3 font-display text-hero text-white', b.front)}>{place}</span>
      </span>
    </div>
  )
}

function Row({ r }: { r: LeaderRow }) {
  return (
    <li>
      <TapLink
        href={`/u/${r.username}`}
        className={cn(
          'flex items-center gap-3 rounded-2xl bg-background px-4 py-3 shadow-[0_1px_2px_rgba(28,28,30,0.04),0_4px_14px_rgba(28,28,30,0.07)] transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.98]',
          r.isMe && 'ring-2 ring-(--tone-other)',
        )}
      >
        <span className="w-6 shrink-0 text-body tabular-nums text-muted-foreground">{r.rank}</span>
        <UserAvatar name={r.displayName} src={r.avatarUrl} streak={r.streak} className="h-11 w-11" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body font-medium">{r.isMe ? `${withBhai(r.displayName)} (you)` : withBhai(r.displayName)}</span>
          <span className="block truncate text-caption text-muted-foreground">@{r.username}</span>
        </span>
        <span className="font-display text-body tabular-nums">{pts(r.points)}</span>
      </TapLink>
    </li>
  )
}

export function Leaderboard({ data, kshetraChoices, month }: { data: LeaderboardView; kshetraChoices: string[]; month: string }) {
  const router = useRouter()
  const [mode, setMode] = useState<Mode>('monthly')
  const view = data[mode]
  const [p1, p2, p3] = view.top
  const rest = view.top.slice(3)
  const scope = `${data.kshetra} · ${mode === 'monthly' ? 'This month' : 'All time'}`

  return (
    <div className="-mt-[env(safe-area-inset-top)] flex min-h-[calc(100dvh-64px-env(safe-area-inset-bottom))] flex-col [background:var(--gradient-stage)]">
      <section aria-label="Top three" className="relative overflow-hidden px-4 pt-[env(safe-area-inset-top)] text-white">
        {/* Faint rays behind the winner, as in a spotlight. */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 [mask-image:radial-gradient(circle_at_50%_45%,black,transparent_70%)]"
          style={{ background: 'repeating-conic-gradient(from 0deg at 50% 45%, rgba(255,255,255,0.09) 0deg 5deg, transparent 5deg 15deg)' }}
        />

        <header className="relative flex items-center justify-between gap-3 pt-6">
          <h1 className="text-display">Leaderboard</h1>
          <FilterMenu
            label={scope}
            className="text-white/90 hover:text-white"
            sections={[
              {
                title: 'Period',
                value: mode,
                options: [
                  { id: 'monthly', label: `This month (${month})` },
                  { id: 'lifetime', label: 'All time' },
                ],
                onChange: (id) => setMode(id as Mode),
              },
              ...(kshetraChoices.length > 1
                ? [
                    {
                      title: 'Kshetra',
                      value: data.kshetra,
                      options: kshetraChoices.map((k) => ({ id: k, label: k })),
                      onChange: (k: string) => router.push(`/leaderboard?k=${encodeURIComponent(k)}`, { scroll: false }),
                    },
                  ]
                : []),
            ]}
          />
        </header>

        {view.top.length > 0 ? (
          <div className="relative mx-3 mt-6 grid grid-cols-3 items-end">
            <Place r={p2} place={2} delay={60} />
            <Place r={p1} place={1} delay={0} />
            <Place r={p3} place={3} delay={100} />
          </div>
        ) : (
          <div className="relative pb-16 pt-12 text-center">
            <p className="text-body font-medium">No Rajipo in {data.kshetra} yet</p>
            <p className="mx-auto mt-1 max-w-[32ch] text-caption text-white/90">The first to tick a task takes the top spot.</p>
            <TapLink href="/" className="mt-4 inline-flex h-11 items-center rounded-full bg-white px-6 text-body font-medium text-ink shadow-[0_4px_12px_rgba(4,47,46,0.3)]">
              Tick today’s Aahanik
            </TapLink>
          </div>
        )}
      </section>

      {/* Sheet: pulled up over the base of the podium. */}
      <section aria-label="Rankings" className="relative z-10 -mt-6 flex-1 rounded-t-[28px] bg-background px-4 pb-6 pt-6">
        {(rest.length > 0 || view.me) && (
          <ol className="flex flex-col gap-3">
            {rest.map((r) => (
              <Row key={r.username} r={r} />
            ))}
            {view.me && (
              <>
                <li aria-hidden className="text-center leading-none text-muted-foreground">
                  ⋯
                </li>
                <Row r={view.me} />
              </>
            )}
          </ol>
        )}
      </section>
    </div>
  )
}
