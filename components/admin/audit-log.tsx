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
  if (rows.length === 0) return <p className="px-6 py-6 text-body text-muted-foreground">No admin actions recorded yet.</p>

  return (
    <ul className="flex flex-col gap-2 px-6 py-6">
      {rows.map((r) => {
        const changed = diffKeys(r.before, r.after)
        return (
          <li key={r.id} className="rounded-2xl border border-border p-3 text-body">
            <p>
              <span className="font-medium">{r.actorName}</span> {ACTION_LABEL[r.action] ?? r.action}
              {r.targetId && r.targetId !== 'main' && <span className="font-medium"> {r.targetId}</span>}
            </p>
            {changed.length > 0 && <p className="mt-0.5 text-caption text-muted-foreground">Changed: {changed.join(', ')}</p>}
            <p className="mt-0.5 text-caption text-muted-foreground">{new Date(r.createdAt).toLocaleString()}</p>
          </li>
        )
      })}
    </ul>
  )
}
