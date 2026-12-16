import { formatDistanceToNowStrict } from 'date-fns'
import { AuditIcon } from '@/components/icons'
import type { AuditRow } from '@/lib/dal/audit'

const ACTION_LABEL: Record<string, string> = {
  set_role: 'changed role for',
  save_config: 'updated home-screen content',
  update_activity: 'edited task',
}

function diffKeys(before: unknown, after: unknown): string[] {
  if (!before || typeof before !== 'object' || !after || typeof after !== 'object') return []
  const a = before as Record<string, unknown>
  const b = after as Record<string, unknown>
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  return [...keys].filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]))
}

export function AuditLog({ rows }: { rows: AuditRow[] }) {
  if (rows.length === 0) return <p className="px-6 py-10 text-center text-body text-muted-foreground">No admin actions recorded yet.</p>

  return (
    <ul className="flex flex-col px-6 py-4">
      {rows.map((r, i) => {
        const changed = diffKeys(r.before, r.after)
        return (
          <li key={r.id} className="relative flex gap-3 pb-5 last:pb-0">
            {i < rows.length - 1 && <span aria-hidden className="absolute left-[15px] top-8 bottom-0 w-px bg-hairline" />}
            <span
              aria-hidden
              className="z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
              style={{ background: 'var(--tone-mansi-soft)', color: 'var(--tone-mansi)' }}
            >
              <AuditIcon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1 pt-0.5 text-body">
              <p>
                <span className="font-medium">{r.actorName}</span> {ACTION_LABEL[r.action] ?? r.action}
                {r.targetId && r.targetId !== 'main' && <span className="font-medium"> {r.targetId}</span>}
              </p>
              {changed.length > 0 && <p className="mt-0.5 text-caption text-muted-foreground">Changed: {changed.join(', ')}</p>}
              <p className="mt-0.5 text-caption text-muted-foreground" title={new Date(r.createdAt).toLocaleString()}>
                {formatDistanceToNowStrict(new Date(r.createdAt), { addSuffix: true })}
              </p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
