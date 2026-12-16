import { Crown } from '@/components/icons'
import { UserAvatar } from '@/components/user-avatar'
import type { DigestRow } from '@/lib/dal/leaderboard'

const pts = (n: number) => n.toLocaleString('en-IN')

/** A read-only snapshot for admins: top 3 by this week's Rajipo, per Kshetra. */
export function WeeklyDigest({ groups }: { groups: { kshetra: string; top: DigestRow[] }[] }) {
  if (groups.length === 0) {
    return <p className="text-body text-muted-foreground">No Kshetras with members yet.</p>
  }

  return (
    <section>
      <h2 className="font-display text-heading">This week’s digest</h2>
      <p className="mt-1 text-body text-muted-foreground">Top 3 by Rajipo earned since Monday, per Kshetra.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {groups.map((g) => (
          <div key={g.kshetra} className="rounded-2xl bg-white p-4 shadow-card">
            <p className="font-display text-body">{g.kshetra}</p>
            {g.top.length === 0 ? (
              <p className="mt-2 text-caption text-muted-foreground">No Rajipo yet this week.</p>
            ) : (
              <ul className="mt-3 flex flex-col gap-2.5">
                {g.top.map((r, i) => (
                  <li key={r.username} className="flex items-center gap-2.5">
                    {i === 0 ? <Crown aria-hidden weight="fill" className="h-4 w-4 shrink-0 text-genda" /> : <span className="w-4 shrink-0 text-center text-caption text-muted-foreground">{i + 1}</span>}
                    <UserAvatar name={r.displayName} src={r.avatarUrl} className="h-7 w-7 shrink-0" />
                    <span className="min-w-0 flex-1 truncate text-body font-medium">{r.displayName}</span>
                    <span className="shrink-0 text-body font-display tabular-nums text-brand-700">{pts(r.points)}</span>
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
