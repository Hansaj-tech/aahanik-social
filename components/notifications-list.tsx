'use client'

import { useState } from 'react'
import { X, NoticeIcon } from '@/components/icons'
import { Button } from '@/components/base/buttons/button'
import { dismissAnnouncementAction } from '@/app/actions/announcements'
import type { Announcement } from '@/lib/dal/announcements'
import { cn } from '@/lib/utils'

const fmt = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

export function NotificationsList({ announcements }: { announcements: Announcement[] }) {
  const [dismissed, setDismissed] = useState<string[]>([])

  if (announcements.length === 0) {
    return <p className="mt-6 text-body text-muted-foreground">No notifications yet.</p>
  }

  return (
    <ul className="flex flex-col gap-2">
      {announcements.map((a) => {
        const seen = a.seen || dismissed.includes(a.id)
        return (
          <li
            key={a.id}
            className={cn(
              'flex items-start gap-3 rounded-2xl px-4 py-3 shadow-card',
              seen ? 'bg-background' : 'bg-genda-soft',
            )}
          >
            <NoticeIcon className={cn('mt-1 h-5 w-5 shrink-0', seen ? 'text-muted-foreground' : 'text-genda-deep')} />
            <div className="min-w-0 flex-1">
              <p className="whitespace-pre-wrap text-body leading-relaxed">{a.message}</p>
              <p className="mt-1 text-caption text-muted-foreground">{fmt(a.createdAt)}{a.kshetra ? ` · ${a.kshetra}` : ''}</p>
            </div>
            {!seen && (
              <Button
                color="tertiary"
                size="sm"
                className="-mr-1 shrink-0 hover:bg-genda/20"
                onPress={() => {
                  setDismissed((d) => [...d, a.id])
                  dismissAnnouncementAction(a.id)
                }}
                aria-label="Mark as read"
                iconLeading={X}
              />
            )}
          </li>
        )
      })}
    </ul>
  )
}
