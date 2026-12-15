'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Trash } from '@/components/icons'
import { toast } from 'sonner'
import { Select } from '@/components/base/select/select'
import { TextArea } from '@/components/base/textarea/textarea'
import { Button } from '@/components/base/buttons/button'
import { createAnnouncementAction, deleteAnnouncementAction } from '@/app/actions/admin'
import { KSHETRAS, type Kshetra } from '@/lib/constants'
import type { Announcement } from '@/lib/dal/announcements'

const ALL_USERS = 'all'

export function NotificationComposer({ announcements }: { announcements: Announcement[] }) {
  const router = useRouter()
  const [message, setMessage] = useState('')
  const [kshetra, setKshetra] = useState(ALL_USERS)
  const [pending, start] = useTransition()

  const send = () =>
    start(async () => {
      const res = await createAnnouncementAction({
        message,
        kshetra: kshetra === ALL_USERS ? null : (kshetra as Kshetra),
      })
      if (res.ok) {
        toast.success('Announcement sent')
        setMessage('')
        setKshetra(ALL_USERS)
        router.refresh()
      } else toast.error(res.error)
    })

  const remove = (id: string) =>
    start(async () => {
      const res = await deleteAnnouncementAction(id)
      if (res.ok) {
        toast.success('Announcement removed')
        router.refresh()
      } else toast.error(res.error)
    })

  return (
    <section className="overflow-hidden rounded-[24px] bg-white shadow-card">
      <header className="flex flex-col gap-1 px-6 pt-6">
        <h2 className="font-display text-heading">Announcements</h2>
        <p className="text-body text-muted-foreground">Broadcast a message to all users, or to a single Kshetra.</p>
      </header>
      <div className="px-6 py-6 flex flex-col gap-4">
        <TextArea label="Message" placeholder="Write an announcement…" value={message} onChange={(v) => setMessage(v)} rows={3} maxLength={500} />
        <div className="flex flex-col gap-2 sm:w-64">
          <Select
            label="Audience"
            value={kshetra}
            onChange={(key) => setKshetra(String(key))}
            items={[{ id: ALL_USERS, label: "All users" }, ...KSHETRAS.map((k) => ({ id: k, label: `${k} only` }))]}
          >
            {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
          </Select>
        </div>
        <Button onPress={send} isDisabled={pending || !message.trim()} className="self-end">
          {pending ? 'Sending…' : 'Send'}</Button>

        <div className="mt-2 flex flex-col gap-2 border-t border-border pt-4">
          <h3 className="text-caption font-medium text-muted-foreground">Sent</h3>
          {announcements.length === 0 ? (
            <p className="text-caption text-muted-foreground">No announcements yet.</p>
          ) : (
            announcements.map((a) => (
              <div key={a.id} className="flex items-start justify-between gap-3 rounded-2xl border border-border p-3">
                <div>
                  <p className="whitespace-pre-wrap text-body text-foreground">{a.message}</p>
                  <p className="mt-1 text-caption text-muted-foreground">{a.kshetra ? `Targeted: ${a.kshetra}` : 'All users'}</p>
                </div>
                <Button color="tertiary-destructive" size="sm" onPress={() => remove(a.id)} isDisabled={pending} aria-label="Delete" iconLeading={Trash} />
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  )
}
