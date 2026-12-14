'use client'

import { useEffect, useState } from 'react'
import { X, Megaphone } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import type { Announcement } from '@/lib/dal/announcements'

const DISMISSED_KEY = 'dismissed-announcements'

function getDismissed(): string[] {
  try {
    return JSON.parse(window.localStorage.getItem(DISMISSED_KEY) ?? '[]')
  } catch {
    return []
  }
}

export function AnnouncementBanner({ announcements }: { announcements: Announcement[] }) {
  const [dismissed, setDismissed] = useState<string[] | null>(null)

  useEffect(() => {
    setDismissed(getDismissed())
  }, [])

  if (dismissed === null) return null
  const visible = announcements.filter((a) => !dismissed.includes(a.id))

  const dismiss = (id: string) => {
    const next = [...dismissed, id]
    setDismissed(next)
    window.localStorage.setItem(DISMISSED_KEY, JSON.stringify(next))
  }

  if (visible.length === 0) return null

  return (
    <div className="flex flex-col">
      <AnimatePresence initial={false}>
        {visible.map((a) => (
          <motion.div key={a.id} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}>
            <div className="flex items-start gap-3 border-b border-stone bg-genda-soft px-4 py-3">
              <Megaphone className="mt-0.5 h-5 w-5 shrink-0 text-kesar-deep" />
              <p className="flex-1 whitespace-pre-wrap text-[15px]">{a.message}</p>
              <Button variant="ghost" size="icon-sm" className="-mr-1 shrink-0" onClick={() => dismiss(a.id)} aria-label="Dismiss announcement">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
