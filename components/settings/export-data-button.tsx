'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/base/buttons/button'
import { Download } from '@/components/icons'
import { exportMyDataAction } from '@/app/actions/profile'

export function ExportDataButton() {
  const [loading, setLoading] = useState(false)

  const download = async () => {
    setLoading(true)
    try {
      const res = await exportMyDataAction()
      if (!res.ok) {
        toast.error(res.error)
        return
      }
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `aahanik-data-${res.data.profile.username}-${res.data.exportedAt.slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button color="secondary" className="gap-2 self-start" isDisabled={loading} iconLeading={<Download data-icon="leading" />} onPress={download}>
      {loading ? 'Preparing…' : 'Download my data'}
    </Button>
  )
}
