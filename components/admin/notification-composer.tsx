'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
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
    <Card>
      <CardHeader>
        <CardTitle>Announcements</CardTitle>
        <CardDescription>Broadcast a message to all users, or to a single Kshetra.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label>Message</Label>
          <Textarea placeholder="Write an announcement…" value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={500} />
        </div>
        <div className="flex flex-col gap-2 sm:w-64">
          <Label>Audience</Label>
          <Select value={kshetra} onValueChange={setKshetra}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_USERS}>All users</SelectItem>
              {KSHETRAS.map((k) => (
                <SelectItem key={k} value={k}>
                  {k} only
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={send} disabled={pending || !message.trim()} className="self-end">
          {pending ? 'Sending…' : 'Send'}
        </Button>

        <div className="mt-2 flex flex-col gap-2 border-t border-border pt-4">
          <Label className="text-muted-foreground">Sent</Label>
          {announcements.length === 0 ? (
            <p className="text-caption text-muted-foreground">No announcements yet.</p>
          ) : (
            announcements.map((a) => (
              <div key={a.id} className="flex items-start justify-between gap-3 rounded-md border border-border p-3">
                <div>
                  <p className="whitespace-pre-wrap text-body text-foreground">{a.message}</p>
                  <p className="mt-1 text-micro text-muted-foreground">{a.kshetra ? `Targeted: ${a.kshetra}` : 'All users'}</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => remove(a.id)} disabled={pending} aria-label="Delete">
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}
