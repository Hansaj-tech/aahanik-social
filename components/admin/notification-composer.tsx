'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { NoticeIcon, Pencil, Trash } from '@/components/icons'
import { toast } from 'sonner'
import { Select } from '@/components/base/select/select'
import { TextArea } from '@/components/base/textarea/textarea'
import { Button } from '@/components/base/buttons/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { createAnnouncementAction, deleteAnnouncementAction, updateAnnouncementAction } from '@/app/actions/admin'
import { KSHETRAS, type Kshetra } from '@/lib/constants'
import type { Announcement } from '@/lib/dal/announcements'

const ALL_USERS = 'all'

/** The audience choices a composer may pick from: every Kshetra for an app admin, or
 * just the ones a Kshetra admin administers — never "All users" for the latter. */
function audienceItems(allowedKshetras: string[] | null) {
  if (allowedKshetras === null) return [{ id: ALL_USERS, label: 'All users' }, ...KSHETRAS.map((k) => ({ id: k, label: `${k} only` }))]
  return allowedKshetras.map((k) => ({ id: k, label: `${k} only` }))
}

function EditRow({ a, allowedKshetras, onDone, onCancel }: { a: Announcement; allowedKshetras: string[] | null; onDone: () => void; onCancel: () => void }) {
  const [message, setMessage] = useState(a.message)
  const [kshetra, setKshetra] = useState(a.kshetra ?? ALL_USERS)
  const [pending, start] = useTransition()

  const save = () =>
    start(async () => {
      const res = await updateAnnouncementAction({ id: a.id, message, kshetra: kshetra === ALL_USERS ? null : (kshetra as Kshetra) })
      if (res.ok) {
        toast.success('Announcement updated')
        onDone()
      } else toast.error(res.error)
    })

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border p-3">
      <TextArea value={message} onChange={(v) => setMessage(v)} rows={3} maxLength={500} />
      <Select selectedKey={kshetra} onSelectionChange={(key) => setKshetra(String(key))} items={audienceItems(allowedKshetras)}>
        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
      </Select>
      <div className="flex justify-end gap-2">
        <Button color="secondary" size="sm" onPress={onCancel} isDisabled={pending}>
          Cancel
        </Button>
        <Button size="sm" onPress={save} isDisabled={pending || !message.trim()}>
          {pending ? 'Saving…' : 'Save'}
        </Button>
      </div>
    </div>
  )
}

export function NotificationComposer({ announcements, allowedKshetras }: { announcements: Announcement[]; allowedKshetras: string[] | null }) {
  const router = useRouter()
  const [message, setMessage] = useState('')
  const [kshetra, setKshetra] = useState(allowedKshetras === null ? ALL_USERS : (allowedKshetras[0] ?? ALL_USERS))
  const [editingId, setEditingId] = useState<string | null>(null)
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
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
        setKshetra(allowedKshetras === null ? ALL_USERS : (allowedKshetras[0] ?? ALL_USERS))
        router.refresh()
      } else toast.error(res.error)
    })

  const remove = (id: string) =>
    start(async () => {
      const res = await deleteAnnouncementAction(id)
      setConfirmingId(null)
      if (res.ok) {
        toast.success('Announcement removed')
        router.refresh()
      } else toast.error(res.error)
    })

  return (
    <section className="overflow-hidden rounded-[24px] bg-background shadow-card">
      <header className="flex flex-col gap-1 px-6 pt-6">
        <h2 className="font-display text-heading">Announcements</h2>
        <p className="text-body text-muted-foreground">
          {allowedKshetras === null ? 'Broadcast a message to all users, or to a single Kshetra.' : 'Broadcast a message to your Kshetra.'}
        </p>
      </header>
      <div className="px-6 py-6 flex flex-col gap-4">
        <TextArea label="Message" placeholder="Write an announcement…" value={message} onChange={(v) => setMessage(v)} rows={3} maxLength={500} />
        <div className="flex flex-col gap-2 sm:w-64">
          <Select label="Audience" selectedKey={kshetra} onSelectionChange={(key) => setKshetra(String(key))} items={audienceItems(allowedKshetras)}>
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
            announcements.map((a) => {
              // A Kshetra admin's list includes read-only "everyone" notices for context — only
              // show the actions on ones they're actually allowed to touch (the server re-checks this too).
              const canManage = allowedKshetras === null || (a.kshetra !== null && allowedKshetras.includes(a.kshetra))
              return editingId === a.id ? (
                <EditRow key={a.id} a={a} allowedKshetras={allowedKshetras} onDone={() => (setEditingId(null), router.refresh())} onCancel={() => setEditingId(null)} />
              ) : (
                <div key={a.id} className="flex items-start gap-3 rounded-2xl p-3 ring-1 ring-hairline">
                  <span
                    aria-hidden
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                    style={{ background: 'var(--tone-aarti-soft)', color: 'var(--tone-aarti)' }}
                  >
                    <NoticeIcon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="whitespace-pre-wrap text-body leading-relaxed text-foreground">{a.message}</p>
                    <p className="mt-1 text-caption text-muted-foreground">{a.kshetra ? `Targeted: ${a.kshetra}` : 'All users'}</p>
                  </div>
                  {canManage && (
                    <div className="flex shrink-0 gap-1">
                      <Button color="tertiary" size="sm" onPress={() => setEditingId(a.id)} isDisabled={pending} aria-label="Edit" iconLeading={Pencil} />
                      <Button color="tertiary-destructive" size="sm" onPress={() => setConfirmingId(a.id)} isDisabled={pending} aria-label="Delete" iconLeading={Trash} />
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>
      <ConfirmDialog
        isOpen={confirmingId !== null}
        title="Delete this announcement?"
        body="It will no longer be shown to anyone. This can't be undone."
        pending={pending}
        onConfirm={() => confirmingId && remove(confirmingId)}
        onCancel={() => setConfirmingId(null)}
      />
    </section>
  )
}
