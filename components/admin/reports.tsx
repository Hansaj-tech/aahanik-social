'use client'

import { useSearchParams } from 'next/navigation'
import { BackLink } from '@/components/back-link'
import { Button } from '@/components/base/buttons/button'
import { StatTile } from '@/components/admin/stat-tile'
import { WeeklyDigest } from '@/components/admin/weekly-digest'
import { ChevronRight, Download, FullDayIcon, SparkleIcon, StreakIcon, UsersIcon } from '@/components/icons'
import { TapLink } from '@/components/tap-link'
import { UserAvatar } from '@/components/user-avatar'
import { KSHETRAS } from '@/lib/constants'
import { politeName } from '@/lib/format'
import { byKshetra, pct, reportCsv, summarize, type ReportRow } from '@/lib/kshetra-report'

const num = (n: number) => n.toLocaleString('en-IN')

function download(name: string, csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

/** Summary first, then Kshetra, then person. Everything here, the download included, comes from
 * the one list the page loaded, so looking around costs the server nothing. */
export function Reports({ rows, date }: { rows: ReportRow[]; date: string }) {
  const groups = byKshetra(rows, KSHETRAS)
  const asked = useSearchParams().get('k')
  const open = groups.length === 1 ? groups[0] : groups.find((g) => g.kshetra === asked)
  const shown = open?.rows ?? rows
  const s = summarize(shown)
  const month = new Date(`${date}T12:00:00`).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })

  // In the address, so going back steps out of a Kshetra and returns to it from a person.
  const show = (k: string) => {
    window.history.pushState(null, '', `?k=${encodeURIComponent(k)}`)
    window.scrollTo(0, 0)
  }

  return (
    <div className="flex flex-col gap-4 pb-6">
      <BackLink fallback={open && groups.length > 1 ? '/admin/reports' : '/admin'} />
      <div className="flex flex-col gap-4 px-4">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-display font-display">{open ? open.kshetra : 'Reports'}</h1>
            <p className="text-body text-muted-foreground">{month}</p>
          </div>
          <Button
            color="secondary"
            size="sm"
            className="gap-2"
            iconLeading={<Download data-icon="leading" />}
            onPress={() =>
              download(
                `aahanik-${open ? open.kshetra.toLowerCase() : 'all'}-${date}.csv`,
                reportCsv(shown, { title: `Aahanik report: ${open ? open.kshetra : 'all Kshetras'}`, date, month, order: KSHETRAS }),
              )
            }
          >
            {open ? `Download ${open.kshetra}` : 'Download all'}
          </Button>
        </header>

        <div className="grid grid-cols-2 gap-3">
          <StatTile icon={UsersIcon} value={num(s.members)} label="Members" tone="var(--tone-vanchan)" toneSoft="var(--tone-vanchan-soft)" />
          <StatTile icon={StreakIcon} value={pct(s.onStreak)} label="On a streak now" tone="var(--tone-aarti)" toneSoft="var(--tone-aarti-soft)" />
          <StatTile icon={FullDayIcon} value={num(s.superDays)} label="Super days this month" tone="var(--tone-mansi)" toneSoft="var(--tone-mansi-soft)" />
          <StatTile icon={SparkleIcon} value={num(s.rajipo)} label="Rajipo this month" tone="var(--tone-pooja)" toneSoft="var(--tone-pooja-soft)" />
        </div>

        {open ? (
          <ul className="divide-y divide-hairline overflow-hidden rounded-[24px] bg-background shadow-card">
            {open.rows.map((r) => (
                <li key={r.username}>
                  <TapLink href={`/admin/users/${r.username}`} className="flex items-center gap-3 px-4 py-3 active:bg-surface">
                    <UserAvatar name={r.displayName} src={r.avatarUrl} className="h-9 w-9 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body font-medium">{politeName(r)}</span>
                      <span className="block truncate text-caption text-muted-foreground">
                        {r.streak ? `${r.streak} ${r.streak === 1 ? 'day' : 'days'} in a row` : 'No streak now'}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-display text-body tabular-nums">{num(r.month.rajipo)}</span>
                      <span className="block text-caption text-muted-foreground">Rajipo</span>
                    </span>
                    <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </TapLink>
                </li>
              ))}
          </ul>
        ) : (
          <>
            <ul className="divide-y divide-hairline overflow-hidden rounded-[24px] bg-background shadow-card">
              {groups.map((g) => {
                const k = summarize(g.rows)
                return (
                  <li key={g.kshetra}>
                    <button type="button" onClick={() => show(g.kshetra)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-surface">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-body font-medium">{g.kshetra}</span>
                        <span className="block truncate text-caption text-muted-foreground">
                          {num(k.members)} {k.members === 1 ? 'member' : 'members'}, {pct(k.onStreak)} on a streak
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                      <span className="block font-display text-body tabular-nums">{num(k.rajipo)}</span>
                      <span className="block text-caption text-muted-foreground">Rajipo</span>
                    </span>
                      <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </button>
                  </li>
                )
              })}
            </ul>
            <WeeklyDigest groups={groups} />
          </>
        )}
      </div>
    </div>
  )
}
