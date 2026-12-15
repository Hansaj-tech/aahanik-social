'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/base/buttons/button'
import { Download } from '@/components/icons'
import { getMonthlyReportAction } from '@/app/actions/monthly-report'

function lastMonthKey(): string {
  const d = new Date()
  d.setUTCMonth(d.getUTCMonth() - 1)
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

export function MonthlyReportButton() {
  const [loading, setLoading] = useState(false)

  const download = async () => {
    setLoading(true)
    try {
      const res = await getMonthlyReportAction(lastMonthKey())
      if (!res.ok) {
        toast.error(res.error)
        return
      }
      const { generateMonthlyReportPdf } = await import('@/lib/monthly-report-pdf')
      generateMonthlyReportPdf(res.data)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button color="secondary" className="gap-2 self-start" isDisabled={loading} iconLeading={<Download data-icon="leading" />} onPress={download}>
      {loading ? 'Preparing…' : 'Download last month’s report'}
    </Button>
  )
}
