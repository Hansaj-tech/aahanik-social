'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/base/buttons/button'
import { FilterMenu } from '@/components/filter-menu'
import { SegmentedButtons } from '@/components/segmented'
import { StreakFlame } from '@/components/streak-flame'
import { TapLink } from '@/components/tap-link'
import { UserAvatar } from '@/components/user-avatar'
import type { LeaderboardView, LeaderRow } from '@/lib/dal/leaderboard'
import { politeName } from '@/lib/format'
import { cn } from '@/lib/utils'

const pts = (n: number) => n.toLocaleString('en-IN')

/** The podium blocks are 3D pictures, drawn by scripts/trophy. Each column is as wide as its block. */
const PLACE = {
  1: { height: 742, rise: 240, avatar: 'h-18 w-18', ring: 'ring-[#ffb800]' },
  2: { height: 630, rise: 120, avatar: 'h-14 w-14', ring: 'ring-[#aeb2c4]' },
  3: { height: 554, rise: 0, avatar: 'h-14 w-14', ring: 'ring-[#c87c54]' },
} as const

const after = (ms: number) => ({ '--d': `${ms}ms` }) as React.CSSProperties

/** One podium place: the person stands on a block that carries the big number. */
function Place({ r, place }: { r: LeaderRow | undefined; place: 1 | 2 | 3 }) {
  const p = PLACE[place]
  const src = `/leaderboard/podium-${place}.webp`
  return (
    <div className="flex min-w-0 flex-col items-center">
      {r && (
        <TapLink href={`/u/${r.username}`} className="podium-person mb-2 flex max-w-full flex-col items-center px-1" style={after(p.rise + 400)}>
          <span className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element -- a small fixed picture, already at its final size */}
            {place === 1 && <img src="/leaderboard/crown.webp" alt="" width={56} height={56} className="podium-crown absolute -top-10 left-2 z-10 h-14 w-14 max-w-none" />}
            <UserAvatar name={r.displayName} src={r.avatarUrl} className={cn('ring-3', p.avatar, p.ring)} />
          </span>
          <span className="mt-2 max-w-full truncate text-caption font-medium text-ink">{r.isMe ? 'You' : politeName(r)}</span>
          <span className="mt-1 flex h-7 items-center rounded-full border border-hairline bg-background px-3 text-caption font-medium tabular-nums text-ink">{pts(r.points)}</span>
        </TapLink>
      )}
      <span className="podium w-full overflow-hidden">
        <span className="podium-rise relative block" style={after(p.rise)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
          <img src={src} alt={`Place ${place}`} width={390} height={p.height} className="block h-auto w-full" />
          <span aria-hidden className="podium-glint absolute inset-0" style={{ ...after(1500 - p.rise), maskImage: `url(${src})` }} />
        </span>
      </span>
    </div>
  )
}

/** Gold dust rising behind first place: where each speck starts, its size, and when. */
const DUST = [
  [30, 4, 0],
  [41, 3, 1300],
  [50, 4, 2300],
  [58, 3, 700],
  [68, 4, 1800],
  [36, 3, 2900],
  [63, 3, 3200],
]

function Row({ r }: { r: LeaderRow }) {
  return (
    <li>
      <TapLink
        href={`/u/${r.username}`}
        className={cn(
          'flex min-h-17 items-center gap-3 rounded-2xl border px-4 py-3 transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.98]',
          r.isMe ? 'border-brand-600' : 'border-hairline',
        )}
      >
        {/* No rank until there is something to rank. */}
        <span className="min-w-5 shrink-0 text-body tabular-nums text-muted-foreground">{r.points > 0 ? r.rank : '–'}</span>
        <UserAvatar name={r.displayName} src={r.avatarUrl} className="h-10 w-10" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body font-medium">{r.isMe ? 'You' : politeName(r)}</span>
          {r.streak > 0 && (
            <span className="flex items-center gap-1 text-caption tabular-nums text-muted-foreground">
              <StreakFlame className="h-3.5 w-auto" />
              {r.streak} {r.streak === 1 ? 'day' : 'days'}
              <span className="sr-only"> in a row</span>
            </span>
          )}
        </span>
        <span className="font-display text-body tabular-nums">{pts(r.points)}</span>
      </TapLink>
    </li>
  )
}

export function Leaderboard({ data, kshetraChoices, month }: { data: LeaderboardView; kshetraChoices: string[]; month: string }) {
  const router = useRouter()
  const [period, setPeriod] = useState<'monthly' | 'lifetime'>('monthly')
  const board = data[period]
  // Only people with Rajipo are ranked; on the 1st of a month that can be nobody.
  const ranked = board.top.filter((r) => r.points > 0)
  const [p1, p2, p3] = ranked
  const rest = ranked.slice(3)
  const mine = board.me ?? board.top.find((r) => r.isMe)
  const me = ranked.length > 0 && mine && !ranked.includes(mine) ? mine : null
  const scope = `${data.kshetra} · ${period === 'monthly' ? `Rajipo gained in ${month}` : 'Rajipo of all time'}`

  return (
    <div className="flex min-h-[calc(100dvh-64px-env(safe-area-inset-bottom))] flex-col">
      <section aria-label="Top three" className="px-4 pt-4">
        <header className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-display text-ink">Leaderboard</h1>
            {kshetraChoices.length > 1 ? (
              <FilterMenu
                label={scope}
                className="-ml-2 -mt-2 shrink text-left"
                sections={[
                  {
                    title: 'Kshetra',
                    value: data.kshetra,
                    options: kshetraChoices.map((k) => ({ id: k, label: k })),
                    onChange: (k: string) => router.push(`/leaderboard?k=${encodeURIComponent(k)}`, { scroll: false }),
                  },
                ]}
              />
            ) : (
              <p className="mt-1 text-caption text-muted-foreground">{scope}</p>
            )}
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- a small fixed picture, already at its final size */}
          <img src="/trophy.webp" alt="" width={88} height={88} className="h-22 w-22 shrink-0" />
        </header>

        <div className="mt-4">
          <SegmentedButtons
            label="Period"
            value={period}
            onChange={setPeriod}
            items={[
              { id: 'monthly', label: 'This month' },
              { id: 'lifetime', label: 'Lifetime' },
            ]}
          />
        </div>

        {ranked.length === 0 && (
          <div className="pt-8 text-center">
            <p className="text-heading font-display text-ink">{period === 'monthly' ? `No Rajipo in ${month} yet` : 'No Rajipo yet'}</p>
            <p className="mt-1 text-caption text-muted-foreground">The first to tick a task takes the top spot.</p>
            <Button href="/" size="lg" className="mt-4">
              Tick today’s Aahanik
            </Button>
          </div>
        )}
        <div className={cn('relative isolate', p1 ? 'mt-12' : 'mt-8')}>
          <span aria-hidden className="podium-glow absolute -top-12 left-1/2 -z-10 h-80 w-80 -translate-x-1/2" />
          {DUST.map(([left, size, delay]) => (
            <span key={left} aria-hidden className="podium-dust absolute top-28 -z-10 rounded-full" style={{ left: `${left}%`, width: size, height: size, ...after(delay) }} />
          ))}
          {p1 && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
              <img src="/leaderboard/star.webp" alt="" width={28} height={28} className="podium-star absolute -top-4 left-[14%] h-7 w-7" />
              {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
              <img src="/leaderboard/star.webp" alt="" width={20} height={20} className="podium-star absolute top-3 right-[10%] h-5 w-5" style={after(-1300)} />
            </>
          )}
          {/* A new podium for each period, so the places rise again. */}
          <div key={period} className="grid grid-cols-3 items-end">
            <Place r={p2} place={2} />
            <Place r={p1} place={1} />
            <Place r={p3} place={3} />
          </div>
        </div>
      </section>

      {/* Sheet: pulled up over the base of the podium. */}
      {(rest.length > 0 || me) && (
        <section aria-label="Rankings" className="relative z-10 -mt-6 flex-1 rounded-t-[28px] bg-background px-4 pb-6 pt-4">
          <ol className="flex flex-col gap-3">
            {rest.map((r) => (
              <Row key={r.username} r={r} />
            ))}
            {me && (
              <>
                <li aria-hidden className="text-center leading-none text-muted-foreground">
                  ⋯
                </li>
                <Row r={me} />
              </>
            )}
          </ol>
        </section>
      )}
    </div>
  )
}
