'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/base/buttons/button'
import { Select } from '@/components/base/select/select'
import { Download } from '@/components/icons'
import { getMonthlyReportAction } from '@/app/actions/monthly-report'

/** The last 12 months, newest first, keyed 'YYYY-MM' — this month excluded, since it isn't over yet. */
function lastMonths(n: number): { key: string; label: string }[] {
  const now = new Date()
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (i + 1), 1))
    return { key: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`, label: d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }) }
  })
}

const MONTHS = lastMonths(12)

export function MonthlyReportButton() {
  const [month, setMonth] = useState(MONTHS[0].key)
  const [loading, setLoading] = useState(false)

  const download = async () => {
    setLoading(true)
    try {
      const res = await getMonthlyReportAction(month)
      if (!res.ok) {
        toast.error(res.error)
        return
      }
      const { generateMonthlyReportPdf } = await import('@/lib/monthly-report-pdf')
      await generateMonthlyReportPdf(res.data)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Select aria-label="Month" selectedKey={month} onSelectionChange={(key) => setMonth(String(key))} className="sm:max-w-[200px]" items={MONTHS.map((m) => ({ id: m.key, label: m.label }))}>
        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
      </Select>
      <Button color="secondary" className="gap-2 self-start" isDisabled={loading} iconLeading={<Download data-icon="leading" />} onPress={download}>
        {loading ? 'Preparing…' : 'Download report'}
      </Button>
    </div>
  )
}
