'use client'

import { useEffect, useId, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Search, X } from 'lucide-react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/user-avatar'
import { createGunAction, searchUsersAction } from '@/app/actions/guns'
import { GUN_MAX, GUN_MIN } from '@/lib/constants'
import type { PublicUser } from '@/lib/dal/users'
import { cn } from '@/lib/utils'

export function ComposeGun({ preselected }: { preselected: PublicUser | null }) {
  const router = useRouter()
  const listId = useId()
  const [subject, setSubject] = useState<PublicUser | null>(preselected)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<PublicUser[]>([])
  const [searched, setSearched] = useState(false)
  const [body, setBody] = useState('')
  const [sending, startSending] = useTransition()

  useEffect(() => {
    if (subject || query.trim().length < 1) {
      setResults([])
      setSearched(false)
      return
    }
    const t = setTimeout(async () => {
      const res = await searchUsersAction(query)
      if (res.ok) setResults(res.data)
      setSearched(true)
    }, 250)
    return () => clearTimeout(t)
  }, [query, subject])

  const length = body.trim().length
  const tooShort = length > 0 && length < GUN_MIN
  const canSend = !!subject && length >= GUN_MIN && length <= GUN_MAX && !sending

  const submit = () => {
    if (!subject) return
    startSending(async () => {
      const res = await createGunAction({ subjectUsername: subject.username, body })
      if (res.ok) {
        toast.success('Sent for approval', { description: `It will appear on ${subject.displayName}’s profile once your Kshetra admin approves it.` })
        router.push(`/gun/${res.data.id}`)
      } else toast.error(res.error)
    })
  }

  return (
    <div className="flex flex-col">
      <section className="border-b border-stone px-4 py-4">
        <label htmlFor="who" className="text-[15px] font-medium text-muted-foreground">
          About
        </label>
        {subject ? (
          <div className="mt-2 flex items-center gap-3">
            <UserAvatar name={subject.displayName} src={subject.avatarUrl} className="h-12 w-12" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-[22px] font-extrabold leading-tight">{subject.displayName}</p>
              <p className="truncate text-[14px] text-muted-foreground">
                @{subject.username}, {subject.kshetra}
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setSubject(null)} className="h-10 rounded-full text-muted-foreground">
              Change
            </Button>
          </div>
        ) : (
          <div className="relative mt-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="who"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search a friend by name or @username"
              className="h-12 rounded-full border-stone pl-9 text-[16px]"
              role="combobox"
              aria-expanded={results.length > 0}
              aria-controls={listId}
              autoComplete="off"
              autoFocus
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            {(results.length > 0 || (searched && query)) && (
              <ul id={listId} role="listbox" className="absolute z-10 mt-2 w-full overflow-hidden rounded-2xl border border-stone bg-white shadow-[0_12px_32px_-12px_rgba(43,23,18,0.35)]">
                {results.length === 0 ? (
                  <li className="px-4 py-3 text-[15px] text-muted-foreground">No one matches “{query}”. Check the spelling, or ask them for their @username.</li>
                ) : (
                  results.map((u) => (
                    <li key={u.id} role="option" aria-selected={false}>
                      <button
                        type="button"
                        onClick={() => {
                          setSubject(u)
                          setQuery('')
                        }}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-muted"
                      >
                        <UserAvatar name={u.displayName} src={u.avatarUrl} className="h-9 w-9" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{u.displayName}</span>
                          <span className="block truncate text-[14px] text-muted-foreground">
                            @{u.username}, {u.kshetra}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))
                )}
              </ul>
            )}
          </div>
        )}
      </section>

      <section className="px-4 pt-4">
        <label htmlFor="body" className="sr-only">
          The prasang
        </label>
        <textarea
          id="body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={GUN_MAX}
          rows={8}
          placeholder={subject ? `What good quality did you notice in ${subject.displayName.split(' ')[0]}?` : 'What good quality did you notice?'}
          className="w-full resize-none bg-transparent text-[19px] leading-[1.6] outline-none placeholder:text-muted-foreground/70"
        />
        <p className="max-w-[56ch] text-[15px] text-muted-foreground">
          A good Gun says what they did, when it happened, and what it taught you.
        </p>
      </section>

      <section className="mt-6 flex items-center gap-3 border-t border-stone px-4 py-3">
        <p className={cn('flex-1 text-[14px]', tooShort ? 'text-kumkum' : 'text-muted-foreground')}>
          {tooShort ? `Write at least ${GUN_MIN} characters` : `${length} / ${GUN_MAX}. A Kshetra admin reviews it before it’s shown.`}
        </p>
        <Button onClick={submit} disabled={!canSend} className="h-11 shrink-0 rounded-full px-5 text-[15px] font-semibold">
          {sending ? 'Sending…' : 'Send for approval'}
        </Button>
      </section>
    </div>
  )
}
