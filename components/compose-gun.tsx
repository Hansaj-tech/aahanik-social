'use client'

import { useEffect, useId, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { CameraIcon, GalleryIcon, MicIcon, Search, X } from '@/components/icons'
import { toast } from 'sonner'
import { InputBase, TextField } from '@/components/base/input/input'
import { Button } from '@/components/base/buttons/button'
import { UserAvatar } from '@/components/user-avatar'
import { createGunAction, listKshetraMembersAction, searchUsersAction, uploadGunPhotoAction } from '@/app/actions/guns'
import { callAction } from '@/lib/call-action'
import { GUN_MAX, GUN_MIN, GUN_OTHER_PERSON_NAME_MAX, GUN_OTHER_PERSON_TYPES } from '@/lib/constants'
import type { PublicUser } from '@/lib/dal/users'
import { withBhai } from '@/lib/format'
import { cn } from '@/lib/utils'

type OtherSubject = { type: (typeof GUN_OTHER_PERSON_TYPES)[number]; name: string }

// Backed by a private Vercel Blob (lib/dal/uploads.ts) — never a public Firebase Storage URL.
const PHOTO_UPLOAD_ENABLED = true

const DOWNSCALE_MAX_DIM = 1600
const DOWNSCALE_QUALITY = 0.82

/** Re-encodes a picked photo as a smaller JPEG before it ever leaves the browser — a
 * straight-from-camera photo can be several MB, more than a server action should carry in
 * one request. Falls back to the original file if decoding fails for any reason. */
async function downscalePhoto(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, DOWNSCALE_MAX_DIM / Math.max(bitmap.width, bitmap.height))
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(bitmap, 0, 0, width, height)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', DOWNSCALE_QUALITY))
    if (!blob) return file
    return new File([blob], 'photo.jpg', { type: 'image/jpeg' })
  } catch {
    return file
  }
}

export function ComposeGun({ preselected, draftKey, hashtags }: { preselected: PublicUser | null; draftKey: string; hashtags: string[] }) {
  const router = useRouter()
  const listId = useId()
  const [subject, setSubject] = useState<PublicUser | null>(preselected)
  // "Other" — someone without an app account, picked by type + a manually-typed name
  // instead of tagging. Mutually exclusive with `subject`: setting one clears the other.
  const [other, setOther] = useState<OtherSubject | null>(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<PublicUser[]>([])
  const [searched, setSearched] = useState(false)
  const [kshetraMembers, setKshetraMembers] = useState<PublicUser[]>([])
  const [body, setBody] = useState('')
  const [hashtag, setHashtag] = useState<string | null>(null)
  const [photo, setPhoto] = useState<{ previewUrl: string; path: string | null; uploading: boolean } | null>(null)
  const galleryRef = useRef<HTMLInputElement>(null)
  const cameraRef = useRef<HTMLInputElement>(null)
  const [sending, startSending] = useTransition()

  useEffect(() => {
    if (subject || other || query.trim().length < 1) {
      setResults([])
      setSearched(false)
      return
    }
    const t = setTimeout(async () => {
      const res = await callAction(searchUsersAction(query))
      if (res.ok) setResults(res.data)
      setSearched(true)
    }, 250)
    return () => clearTimeout(t)
  }, [query, subject, other])

  // A quick pick-list of your own Kshetra's karyakars, alongside search.
  useEffect(() => {
    if (subject || other) return
    callAction(listKshetraMembersAction()).then((res) => {
      if (res.ok) setKshetraMembers(res.data)
    })
  }, [subject, other])

  // Keep an unfinished ગુણ. It is only restored for the person it was about.
  const restored = useRef(false)
  useEffect(() => {
    if (restored.current) return
    restored.current = true
    try {
      const d = JSON.parse(window.localStorage.getItem(draftKey) ?? 'null') as { body: string; subject: PublicUser | null; other?: OtherSubject | null } | null
      if (typeof d?.body !== 'string' || (preselected && d.subject && d.subject.id !== preselected.id)) return
      setBody(d.body)
      if (!preselected && d.subject?.username && d.subject.displayName) setSubject(d.subject)
      else if (!preselected && d.other && GUN_OTHER_PERSON_TYPES.includes(d.other.type) && typeof d.other.name === 'string') setOther(d.other)
    } catch {
      /* no usable draft */
    }
  }, [draftKey, preselected])
  const saveDraft = (nextBody: string, nextSubject: PublicUser | null, nextOther: OtherSubject | null = other) => {
    try {
      if (nextBody.trim()) window.localStorage.setItem(draftKey, JSON.stringify({ body: nextBody, subject: nextSubject, other: nextOther }))
      else window.localStorage.removeItem(draftKey)
    } catch {
      /* storage blocked */
    }
  }

  // Voice input: the browser's own speech-to-text (Web Speech API), no server round trip.
  // Not every browser has it (notably Firefox) — the mic button only shows where it exists.
  const [listening, setListening] = useState(false)
  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const dictatedBase = useRef('')
  // Looked up after mount: the server can't know, and a different first render is an error.
  const [canDictate, setCanDictate] = useState(false)
  useEffect(() => setCanDictate(!!(window.SpeechRecognition ?? window.webkitSpeechRecognition)), [])

  useEffect(() => () => recognitionRef.current?.stop(), [])

  const toggleListening = () => {
    if (listening) {
      recognitionRef.current?.stop()
      return
    }
    const SpeechRecognitionCtor = window.SpeechRecognition ?? window.webkitSpeechRecognition
    if (!SpeechRecognitionCtor) {
      toast.error('Voice input isn’t supported in this browser')
      return
    }
    const recognition = new SpeechRecognitionCtor()
    recognition.lang = navigator.language || 'en-IN'
    recognition.continuous = true
    recognition.interimResults = true
    dictatedBase.current = body
    recognition.onresult = (e) => {
      let finalText = ''
      let interim = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const transcript = e.results[i][0].transcript
        if (e.results[i].isFinal) finalText += transcript
        else interim += transcript
      }
      if (finalText) dictatedBase.current = `${dictatedBase.current} ${finalText}`.trim()
      setBody(`${dictatedBase.current} ${interim}`.trim().slice(0, GUN_MAX))
    }
    recognition.onerror = (e) => {
      if (e.error !== 'no-speech' && e.error !== 'aborted') toast.error('Couldn’t hear you — check microphone permission')
    }
    recognition.onend = () => {
      setListening(false)
      saveDraft(dictatedBase.current, subject)
    }
    recognitionRef.current = recognition
    recognition.start()
    setListening(true)
  }

  // iOS draws the keyboard over the page, so lift the send bar by its height. But
  // `innerHeight - visualViewport.height` also changes whenever the browser's own
  // address bar hides/shows on ordinary scroll — nothing to do with a keyboard — which
  // made the bar visibly jump up and down while just scrolling. Only trust that delta
  // while a text field is actually focused, since that's the only time a keyboard can
  // be the cause.
  const [keyboard, setKeyboard] = useState(0)
  const [fieldFocused, setFieldFocused] = useState(false)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv || !fieldFocused) {
      setKeyboard(0)
      return
    }
    const update = () => setKeyboard(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)))
    update()
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
    }
  }, [fieldFocused])

  const pick = (u: PublicUser) => {
    setSubject(u)
    setOther(null)
    saveDraft(body, u, null)
    setQuery('')
  }

  const toggleOther = (checked: boolean) => {
    if (checked) {
      setSubject(null)
      const next = { type: GUN_OTHER_PERSON_TYPES[0], name: '' }
      setOther(next)
      saveDraft(body, null, next)
    } else {
      setOther(null)
      saveDraft(body, null, null)
    }
  }

  // Matches lib/dal/uploads.ts's own cap, itself set to stay under Vercel's 4.5MB hard limit
  // on a Function's request body — this check just avoids the round trip for an oversized file.
  const MAX_PHOTO_BYTES = 4 * 1024 * 1024
  const pickPhoto = async (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image')
      return
    }
    // Phone cameras routinely produce multi-MB photos, well past what a server action can
    // carry in one request — shrink it in the browser first so a real photo always goes through.
    const upload = await downscalePhoto(file)
    if (upload.size > MAX_PHOTO_BYTES) {
      toast.error('Photo is too large (max 4MB)')
      return
    }
    if (photo) URL.revokeObjectURL(photo.previewUrl)
    const previewUrl = URL.createObjectURL(upload)
    setPhoto({ previewUrl, path: null, uploading: true })
    const fd = new FormData()
    fd.set('photo', upload)
    callAction(uploadGunPhotoAction(fd)).then((res) => {
      if (res.ok) setPhoto((p) => (p?.previewUrl === previewUrl ? { previewUrl, path: res.data.path, uploading: false } : p))
      else {
        toast.error(res.error)
        setPhoto((p) => (p?.previewUrl === previewUrl ? null : p))
      }
    })
  }
  const removePhoto = () => {
    if (photo) URL.revokeObjectURL(photo.previewUrl)
    setPhoto(null)
  }

  const length = body.trim().length
  const tooShort = length > 0 && length < GUN_MIN
  const photoReady = !photo || (!!photo.path && !photo.uploading)
  const hasSubject = !!subject || (!!other && other.name.trim().length > 0)
  const canSend = hasSubject && length >= GUN_MIN && length <= GUN_MAX && !sending && photoReady

  const submit = () => {
    if (!subject && !other) return
    startSending(async () => {
      const res = await callAction(
        createGunAction(
          other
            ? { otherSubject: { type: other.type, name: other.name.trim() }, body, photoPath: photo?.path ?? null, hashtag }
            : { subjectUsername: subject!.username, body, photoPath: photo?.path ?? null, hashtag },
        ),
      )
      if (res.ok) {
        saveDraft('', null, null)
        removePhoto()
        setHashtag(null)
        toast.success('Sent for approval', {
          description: other ? 'It will appear once a moderator approves it.' : `It will appear on ${withBhai(subject!.displayName)}’s profile once a moderator approves it.`,
        })
        router.replace(`/gun/${res.data.id}`)
      } else toast.error(res.error)
    })
  }

  return (
    <div className="flex flex-col gap-3 p-4 pb-[100px]">
      <section className="rounded-3xl border border-orange-100 bg-white p-4 shadow-card dark:border-hairline dark:bg-background">
        <label htmlFor="who" className="text-body font-medium text-orange-400 dark:text-muted-foreground">
          About
        </label>
        {subject ? (
          // A plain chip, not a banner — the post itself is where the "ગુણ for" moment
          // belongs; here it's just confirming who's picked.
          <div className="mt-3 flex items-center gap-2.5 rounded-2xl border border-orange-100 bg-orange-50/60 px-3 py-2.5 dark:border-hairline dark:bg-surface-elevated">
            <UserAvatar name={subject.displayName} src={subject.avatarUrl} className="h-10 w-10 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-heading leading-tight text-orange-900 dark:text-ink">{withBhai(subject.displayName)}</p>
              <p className="truncate text-caption text-muted-foreground">
                @{subject.username}, {subject.kshetra}
              </p>
            </div>
            <Button color="tertiary" size="sm" onPress={() => setSubject(null)}>
              Change
            </Button>
          </div>
        ) : other ? (
          <div className="mt-3 flex flex-col gap-2.5">
            <div className="flex flex-wrap gap-2">
              {GUN_OTHER_PERSON_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    const next = { ...other, type: t }
                    setOther(next)
                    saveDraft(body, null, next)
                  }}
                  aria-pressed={other.type === t}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-caption font-medium transition-colors',
                    other.type === t
                      ? 'bg-orange-500 text-white dark:bg-genda'
                      : 'bg-orange-50 text-orange-600 hover:bg-orange-100 dark:bg-surface-elevated dark:text-muted-foreground',
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
            <TextField
              id="other-name"
              aria-label="Their name"
              value={other.name}
              onChange={(v) => {
                const next = { ...other, name: v.slice(0, GUN_OTHER_PERSON_NAME_MAX) }
                setOther(next)
                saveDraft(body, null, next)
              }}
              onFocus={() => setFieldFocused(true)}
              onBlur={() => setFieldFocused(false)}
              size="lg"
            >
              <InputBase placeholder="Their name" wrapperClassName="min-h-12 rounded-full" autoComplete="off" />
            </TextField>
            <label className="flex items-center gap-2 text-caption text-muted-foreground">
              <input type="checkbox" checked onChange={(e) => toggleOther(e.target.checked)} className="h-4 w-4 rounded" />
              Other (not on Aahanik) — write their name instead of tagging
            </label>
          </div>
        ) : (
          <div className="relative mt-2">
            <label className="mb-2 flex items-center gap-2 text-caption text-muted-foreground">
              <input type="checkbox" checked={false} onChange={(e) => toggleOther(e.target.checked)} className="h-4 w-4 rounded" />
              Other (not on Aahanik) — write their name instead of tagging
            </label>
            <TextField
              id="who"
              aria-label="Search a friend"
              value={query}
              onChange={setQuery}
              onFocus={() => setFieldFocused(true)}
              onBlur={() => setFieldFocused(false)}
              autoFocus
              size="lg"
            >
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
                className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-orange-400 hover:bg-orange-50 dark:text-muted-foreground dark:hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            {(results.length > 0 || (searched && query)) && (
              <ul id={listId} role="listbox" className="absolute z-10 mt-2 w-full overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-[0_12px_32px_-12px_rgba(28,28,30,0.35)] dark:border-hairline dark:bg-background">
                {results.length === 0 ? (
                  <li className="px-4 py-3 text-body text-muted-foreground">No one matches “{query}”. Check the spelling, or ask them for their @username.</li>
                ) : (
                  results.map((u) => (
                    <li key={u.id} role="option" aria-selected={false}>
                      <button type="button" onClick={() => pick(u)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-orange-50 dark:hover:bg-muted">
                        <UserAvatar name={u.displayName} src={u.avatarUrl} className="h-9 w-9" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium text-orange-900 dark:text-ink">{withBhai(u.displayName)}</span>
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
            {!query && kshetraMembers.length > 0 && (
              <div className="mt-3">
                <p className="text-caption text-orange-400 dark:text-muted-foreground">Your Kshetra</p>
                <div className="mt-2 flex gap-3 overflow-x-auto pb-1">
                  {kshetraMembers.map((u) => (
                    <button key={u.id} type="button" onClick={() => pick(u)} className="flex w-16 shrink-0 flex-col items-center gap-1 text-center">
                      <UserAvatar name={u.displayName} src={u.avatarUrl} className="h-12 w-12" />
                      <span className="line-clamp-2 text-caption leading-tight text-ink">{withBhai(u.displayName)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-orange-100 bg-white p-4 shadow-card dark:border-hairline dark:bg-background">
        <label htmlFor="body" className="sr-only">
          The prasang
        </label>
        <div className="relative">
          <span aria-hidden className="pointer-events-none absolute left-3 top-1 font-serif text-3xl font-bold text-orange-200 dark:text-genda-soft">
            &ldquo;
          </span>
          <textarea
            id="body"
            value={body}
            readOnly={listening}
            onChange={(e) => {
              setBody(e.target.value)
              saveDraft(e.target.value, subject, other)
            }}
            onFocus={() => setFieldFocused(true)}
            onBlur={() => setFieldFocused(false)}
            maxLength={GUN_MAX}
            rows={6}
            placeholder={
              listening
                ? 'Listening…'
                : subject
                  ? `What good quality did you notice in ${withBhai(subject.displayName.split(' ')[0])}?`
                  : other?.name.trim()
                    ? `What good quality did you notice in ${withBhai(other.name.trim().split(' ')[0])}?`
                    : 'What good quality did you notice?'
            }
            className={cn(
              'w-full resize-none rounded-2xl border border-orange-100 bg-white py-3 pl-7 pr-12 text-body leading-[1.6] outline-none placeholder:text-muted-foreground/70 focus:border-orange-400 dark:border-hairline dark:bg-background dark:focus:border-genda',
              listening && 'text-muted-foreground',
            )}
          />
          {canDictate && (
            <button
              type="button"
              onClick={toggleListening}
              aria-label={listening ? 'Stop voice input' : 'Write by speaking'}
              aria-pressed={listening}
              className={cn(
                'absolute bottom-3 right-3 flex h-8 w-8 items-center justify-center rounded-full transition-colors',
                listening ? 'animate-pulse bg-orange-500 text-white dark:bg-genda' : 'text-orange-400 hover:bg-orange-50 dark:text-muted-foreground dark:hover:bg-muted',
              )}
            >
              <MicIcon weight={listening ? 'fill' : 'regular'} className="h-4.5 w-4.5" />
            </button>
          )}
        </div>
        <p className="max-w-[56ch] text-body text-muted-foreground">
          A good ગુણ says what they did, when it happened, and what it taught you. A Kshetra admin reviews it before it’s shown.
        </p>

        {PHOTO_UPLOAD_ENABLED && (
          <>
            <input
              ref={galleryRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                pickPhoto(e.target.files?.[0])
                e.target.value = ''
              }}
            />
            <input
              ref={cameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                pickPhoto(e.target.files?.[0])
                e.target.value = ''
              }}
            />

            {photo ? (
              <div className="relative mt-3 w-28">
                {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview */}
                <img src={photo.previewUrl} alt="" className="h-28 w-28 rounded-2xl object-cover" />
                {photo.uploading && (
                  // A scrim over the photo itself (not the page) — stays dark regardless of light/dark theme.
                  <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/40 text-caption text-white">Uploading…</div>
                )}
                <button
                  type="button"
                  onClick={removePhoto}
                  aria-label="Remove photo"
                  className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white shadow-card"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="mt-3 flex gap-2">
                <Button color="secondary" size="sm" className="gap-1.5 rounded-full" onPress={() => cameraRef.current?.click()} iconLeading={CameraIcon}>
                  Take photo
                </Button>
                <Button color="secondary" size="sm" className="gap-1.5 rounded-full" onPress={() => galleryRef.current?.click()} iconLeading={GalleryIcon}>
                  Gallery
                </Button>
              </div>
            )}
          </>
        )}

        {hashtags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {hashtags.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setHashtag((cur) => (cur === h ? null : h))}
                aria-pressed={hashtag === h}
                className={cn(
                  'rounded-full px-3 py-1.5 text-caption font-medium transition-colors',
                  hashtag === h
                    ? 'bg-orange-500 text-white dark:bg-genda'
                    : 'bg-orange-50 text-orange-600 hover:bg-orange-100 dark:bg-surface-elevated dark:text-muted-foreground',
                )}
              >
                #{h}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* position: sticky only pins once there's scrollable content below it to stick against —
          on a short, mostly-empty form there isn't any, so it rendered in normal flow instead of
          anchored to the screen's bottom. fixed keeps it pinned regardless of how much content is
          above it, on the bottom edge: app-shell.tsx leaves the tab bar out on this page, since
          the two together covered the text box on a phone; the outer container's own
          pb-[100px] reserves the room for it instead of a separate spacer div. */}
      <section
        className="fixed inset-x-0 z-20 mx-auto flex max-w-lg items-center gap-3 border-t border-orange-100 bg-white px-4 pt-3 dark:border-hairline dark:bg-surface"
        style={keyboard > 80 ? { bottom: keyboard, paddingBottom: 12 } : { bottom: 0, paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}
      >
        <p className={cn('flex-1 text-body', hasSubject && tooShort ? 'text-orange-600 dark:text-genda' : 'text-muted-foreground')}>
          {!hasSubject
            ? 'Choose who this is about to send it.'
            : tooShort
              ? `Write at least ${GUN_MIN} characters`
              : photo?.uploading
                ? 'Uploading photo…'
                : `${length} / ${GUN_MAX}`}
        </p>
        <Button onPress={submit} isDisabled={!canSend} className="h-11 shrink-0 rounded-full px-5 text-body font-medium">
          {sending ? 'Sending…' : 'Send for approval'}</Button>
      </section>
    </div>
  )
}
