'use client'

import { useEffect, useId, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Search, X } from '@/components/icons'
import { toast } from 'sonner'
import { InputBase, TextField } from '@/components/base/input/input'
import { Button } from '@/components/base/buttons/button'
import { UserAvatar } from '@/components/user-avatar'
import { createGunAction, searchUsersAction } from '@/app/actions/guns'
import { GUN_MAX, GUN_MIN } from '@/lib/constants'
import type { PublicUser } from '@/lib/dal/users'
import { cn } from '@/lib/utils'

export function ComposeGun({ preselected, draftKey }: { preselected: PublicUser | null; draftKey: string }) {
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

  // Keep an unfinished ગુણ. It is only restored for the person it was about.
  const restored = useRef(false)
  useEffect(() => {
    if (restored.current) return
    restored.current = true
    try {
      const d = JSON.parse(window.localStorage.getItem(draftKey) ?? 'null') as { body: string; subject: PublicUser | null } | null
      if (typeof d?.body !== 'string' || (preselected && d.subject && d.subject.id !== preselected.id)) return
      setBody(d.body)
      if (!preselected && d.subject?.username && d.subject.displayName) setSubject(d.subject)
    } catch {
      /* no usable draft */
    }
  }, [draftKey, preselected])
  const saveDraft = (nextBody: string, nextSubject: PublicUser | null) => {
    try {
      if (nextBody.trim()) window.localStorage.setItem(draftKey, JSON.stringify({ body: nextBody, subject: nextSubject }))
      else window.localStorage.removeItem(draftKey)
    } catch {
      /* storage blocked */
    }
  }

  // iOS draws the keyboard over the page, so lift the send bar by its height.
  const [keyboard, setKeyboard] = useState(0)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const update = () => setKeyboard(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)))
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
    }
  }, [])

  const length = body.trim().length
  const tooShort = length > 0 && length < GUN_MIN
  const canSend = !!subject && length >= GUN_MIN && length <= GUN_MAX && !sending

  const submit = () => {
    if (!subject) return
    startSending(async () => {
      const res = await createGunAction({ subjectUsername: subject.username, body })
      if (res.ok) {
        saveDraft('', null)
        toast.success('Sent for approval', { description: `It will appear on ${subject.displayName}’s profile once your Kshetra admin approves it.` })
        router.replace(`/gun/${res.data.id}`)
      } else toast.error(res.error)
    })
  }

  return (
    <div className="flex flex-col">
      <section className="border-b border-hairline px-4 py-4">
        <label htmlFor="who" className="text-body font-medium text-muted-foreground">
          About
        </label>
        {subject ? (
          <div className="mt-2 flex items-center gap-3">
            <UserAvatar name={subject.displayName} src={subject.avatarUrl} className="h-12 w-12" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-heading leading-tight">{subject.displayName}</p>
              <p className="truncate text-caption text-muted-foreground">
                @{subject.username}, {subject.kshetra}
              </p>
            </div>
            <Button color="tertiary" size="sm" onPress={() => setSubject(null)}>
              Change
            </Button>
          </div>
        ) : (
          <div className="relative mt-2">
            <TextField id="who" aria-label="Search a friend" value={query} onChange={setQuery} autoFocus size="lg">
              <InputBase
                icon={Search}
                placeholder="Name or @username"
                wrapperClassName="min-h-12 rounded-full"
                inputClassName="pr-12"
                role="combobox"
                aria-expanded={results.length > 0}
                aria-controls={listId}
                autoComplete="off"
              />
            </TextField>
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            {(results.length > 0 || (searched && query)) && (
              <ul id={listId} role="listbox" className="absolute z-10 mt-2 w-full overflow-hidden rounded-2xl border border-hairline bg-white shadow-[0_12px_32px_-12px_rgba(28,28,30,0.35)]">
                {results.length === 0 ? (
                  <li className="px-4 py-3 text-body text-muted-foreground">No one matches “{query}”. Check the spelling, or ask them for their @username.</li>
                ) : (
                  results.map((u) => (
                    <li key={u.id} role="option" aria-selected={false}>
                      <button
                        type="button"
                        onClick={() => {
                          setSubject(u)
                          saveDraft(body, u)
                          setQuery('')
                        }}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted"
                      >
                        <UserAvatar name={u.displayName} src={u.avatarUrl} className="h-9 w-9" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{u.displayName}</span>
                          <span className="block truncate text-caption text-muted-foreground">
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
          onChange={(e) => {
            setBody(e.target.value)
            saveDraft(e.target.value, subject)
          }}
          maxLength={GUN_MAX}
          rows={6}
          placeholder={subject ? `What good quality did you notice in ${subject.displayName.split(' ')[0]}?` : 'What good quality did you notice?'}
          className="w-full resize-none bg-transparent text-body leading-[1.6] outline-none placeholder:text-muted-foreground/70"
        />
        <p className="max-w-[56ch] text-body text-muted-foreground">
          A good ગુણ says what they did, when it happened, and what it taught you.
        </p>
      </section>

      <section
        className="sticky z-20 mt-6 flex items-center gap-3 border-t border-hairline bg-surface px-4 py-3"
        style={{ bottom: keyboard > 80 ? keyboard : 'calc(64px + env(safe-area-inset-bottom))' }}
      >
        <p className={cn('flex-1 text-body', subject && tooShort ? 'text-brand-700' : 'text-muted-foreground')}>
          {!subject ? 'Choose who this is about to send it.' : tooShort ? `Write at least ${GUN_MIN} characters` : `${length} / ${GUN_MAX}. A Kshetra admin reviews it before it’s shown.`}
        </p>
        <Button onPress={submit} isDisabled={!canSend} className="h-11 shrink-0 rounded-full px-5 text-body font-medium">
          {sending ? 'Sending…' : 'Send for approval'}</Button>
      </section>
    </div>
  )
}
