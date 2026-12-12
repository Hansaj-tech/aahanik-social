'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Search, X } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/user-avatar'
import { createGunAction, searchUsersAction } from '@/app/actions/guns'
import { GUN_MAX, GUN_MIN } from '@/lib/constants'
import type { PublicUser } from '@/lib/dal/users'

export function ComposeGun({ preselected }: { preselected: PublicUser | null }) {
  const router = useRouter()
  const [subject, setSubject] = useState<PublicUser | null>(preselected)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<PublicUser[]>([])
  const [body, setBody] = useState('')
  const [sending, startSending] = useTransition()

  useEffect(() => {
    if (subject || query.trim().length < 1) {
      setResults([])
      return
    }
    const t = setTimeout(async () => {
      const res = await searchUsersAction(query)
      if (res.ok) setResults(res.data)
    }, 250)
    return () => clearTimeout(t)
  }, [query, subject])

  const length = body.trim().length
  const canSend = !!subject && length >= GUN_MIN && length <= GUN_MAX && !sending

  const submit = () => {
    if (!subject) return
    startSending(async () => {
      const res = await createGunAction({ subjectUsername: subject.username, body })
      if (res.ok) {
        toast.success('Sent for Kshetra approval 🙏', { description: `It will appear on ${subject.displayName}'s profile once approved.` })
        router.push(`/gun/${res.data.id}`)
      } else toast.error(res.error)
    })
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-5 p-5">
        <div className="flex flex-col gap-2">
          <Label>Whose Gun did you notice?</Label>
          {subject ? (
            <div className="flex items-center gap-3 rounded-lg border border-border p-2">
              <UserAvatar name={subject.displayName} src={subject.avatarUrl} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{subject.displayName}</p>
                <p className="truncate text-xs text-muted-foreground">
                  @{subject.username} · {subject.kshetra}
                </p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setSubject(null)} aria-label="Change person">
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name or @username"
                className="pl-9"
                autoFocus
              />
              {results.length > 0 && (
                <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-border bg-popover shadow-lg">
                  {results.map((u) => (
                    <li key={u.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSubject(u)
                          setQuery('')
                        }}
                        className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-muted"
                      >
                        <UserAvatar name={u.displayName} src={u.avatarUrl} className="h-8 w-8" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{u.displayName}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            @{u.username} · {u.kshetra}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="body">The prasang</Label>
          <Textarea
            id="body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={GUN_MAX}
            rows={7}
            placeholder="What did you see them do? e.g. “During seva at the mandir, he quietly stayed back to clean up after everyone left…”"
          />
          <p className="text-right text-xs text-muted-foreground tabular-nums">
            {length}/{GUN_MAX}
          </p>
        </div>

        <p className="text-xs text-muted-foreground">
          Your Kshetra admin reviews every Gun before it is shown in the feed.
        </p>

        <Button size="lg" onClick={submit} disabled={!canSend}>
          {sending ? 'Sending…' : 'Share Gun'}
        </Button>
      </CardContent>
    </Card>
  )
}
