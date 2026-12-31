'use client'

import { Button } from '@/components/base/buttons/button'
import { Download } from '@/components/icons'
import type { KshetraReportRow } from '@/lib/dal/admin-logs'

const pct = (n: number) => `${Math.round(n * 100)}%`

function toCsv(rows: KshetraReportRow[]): string {
  const header = ['Kshetra', 'Members', 'Total Rajipo', 'ગુણ written', 'Active now']
  const lines = rows.map((r) => [r.kshetra, r.members, r.totalRajipo, r.gunsWritten, pct(r.activeRate)])
  return [header, ...lines].map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n')
}

function downloadCsv(rows: KshetraReportRow[]) {
  const blob = new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `kshetra-report-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

/** Per-Kshetra rollup — member count, avg Rajipo, avg streak, and the share currently on a
 * streak — computed from the same member list the Users directory fetches. */
export function KshetraReport({ rows }: { rows: KshetraReportRow[] }) {
  if (rows.length === 0) {
    return <p className="text-body text-muted-foreground">No Kshetras with members yet.</p>
  }

  return (
    <section className="rounded-[24px] bg-background p-6 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-heading">Report</h2>
          <p className="mt-1 text-body text-muted-foreground">Per-Kshetra rollup, by total Rajipo.</p>
        </div>
        <Button color="secondary" size="sm" className="gap-2" iconLeading={<Download data-icon="leading" />} onPress={() => downloadCsv(rows)}>
          Export CSV
        </Button>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-body">
          <thead>
            <tr className="border-b border-hairline text-caption text-muted-foreground">
              <th className="py-2 pr-3 text-left font-medium">Kshetra</th>
              <th className="py-2 pr-3 text-right font-medium">Members</th>
              <th className="py-2 pr-3 text-right font-medium">Total Rajipo</th>
              <th className="py-2 pr-3 text-right font-medium">ગુણ written</th>
              <th className="py-2 text-right font-medium">Active now</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {rows.map((r) => (
              <tr key={r.kshetra}>
                <td className="py-2.5 pr-3 font-medium">{r.kshetra}</td>
                <td className="py-2.5 pr-3 text-right tabular-nums">{r.members}</td>
                <td className="py-2.5 pr-3 text-right tabular-nums text-brand-700">{r.totalRajipo.toLocaleString('en-IN')}</td>
                <td className="py-2.5 pr-3 text-right tabular-nums">{r.gunsWritten}</td>
                <td className="py-2.5 text-right tabular-nums">{pct(r.activeRate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
