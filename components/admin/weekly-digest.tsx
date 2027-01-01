import { Crown } from '@/components/icons'
import { UserAvatar } from '@/components/user-avatar'
import { withBhai } from '@/lib/format'
import type { ReportRow } from '@/lib/kshetra-report'

const pts = (n: number) => n.toLocaleString('en-IN')

/** A read-only snapshot for admins: top 3 by overall Rajipo, per Kshetra. */
export function WeeklyDigest({ groups }: { groups: { kshetra: string; rows: ReportRow[] }[] }) {
  const tops = groups.map((g) => ({ kshetra: g.kshetra, top: [...g.rows].sort((a, b) => b.rajipo - a.rajipo).slice(0, 3) }))
  return (
    <section>
      <h2 className="font-display text-heading">Digest</h2>
      <p className="mt-1 text-body text-muted-foreground">Top 3 by overall Rajipo, per Kshetra.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {tops.map((g) => (
          <div key={g.kshetra} className="rounded-2xl bg-background p-4 shadow-card">
            <p className="font-display text-body">{g.kshetra}</p>
            {g.top.length === 0 ? (
              <p className="mt-2 text-caption text-muted-foreground">No Rajipo yet.</p>
            ) : (
              <ul className="mt-3 flex flex-col gap-2.5">
                {g.top.map((r, i) => (
                  <li key={r.username} className="flex items-center gap-2.5">
                    {i === 0 ? <Crown aria-hidden weight="fill" className="h-4 w-4 shrink-0 text-genda" /> : <span className="w-4 shrink-0 text-center text-caption text-muted-foreground">{i + 1}</span>}
                    <UserAvatar name={r.displayName} src={r.avatarUrl} className="h-7 w-7 shrink-0" />
                    <span className="min-w-0 flex-1 truncate text-body font-medium">{withBhai(r.displayName)}</span>
                    <span className="shrink-0 text-body font-display tabular-nums text-brand-700">{pts(r.rajipo)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
