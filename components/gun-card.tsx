'use client'

import { useRef, useState, useTransition } from 'react'
import { formatDistanceToNowStrict } from 'date-fns'
import { ArrowRight, CommentIcon, Heart, Share } from '@/components/icons'
import { toast } from 'sonner'
import { Button } from '@/components/base/buttons/button'
import { TextArea } from '@/components/base/textarea/textarea'
import { GunComments } from '@/components/gun-comments'
import { PhotoLightbox } from '@/components/photo-lightbox'
import { PraiseHeart } from '@/components/praise-heart'
import { TapLink } from '@/components/tap-link'
import { UserAvatar } from '@/components/user-avatar'
import { editGunAction, praiseAction } from '@/app/actions/guns'
import { GUN_MAX, GUN_MIN } from '@/lib/constants'
import { shareImage } from '@/lib/share-image'
import { politeName } from '@/lib/format'
import type { GunView } from '@/lib/dal/guns'
import { cn } from '@/lib/utils'

/** How long a tap on a post waits for a second one before it opens the post or the photo. */
const DOUBLE_TAP_MS = 300

const STATUS_NOTE: Record<GunView['status'], string | null> = {
  approved: null,
  pending: 'Waiting for a moderator to approve it. Until then, only you and the moderators can see it.',
  rejected: 'Sent back by a moderator.',
  hidden: 'Hidden from your profile and the feed. Only you, the writer and the moderators can see it.',
}

export function GunCard({
  gun,
  viewerUsername,
}: {
  gun: GunView
  viewerUsername: string
}) {
  const [praised, setPraised] = useState(gun.praisedByMe)
  // Plays only for the tap that praises, never on load.
  const [burst, setBurst] = useState(false)
  // The big double-tap heart, at the spot that was tapped — its own state, since its animation
  // runs longer than the footer heart's pop (see heart-burst in globals.css).
  const [tapBurst, setTapBurst] = useState<{ x: number; y: number } | null>(null)
  const tapTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [count, setCount] = useState(gun.praiseCount)
  const [commentCount, setCommentCount] = useState(gun.commentCount)
  const [commenting, setCommenting] = useState(false)
  const [status, setStatus] = useState(gun.status)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [body, setBody] = useState(gun.body)
  const [editing, setEditing] = useState(false)
  const [editDraft, setEditDraft] = useState(gun.body)
  const [pending, startTransition] = useTransition()
  const isAuthor = viewerUsername === gun.author.username
  const when = gun.approvedAt ?? gun.createdAt

  const onPraise = () => {
    const next = !praised
    setPraised(next)
    setBurst(next)
    setCount((c) => c + (next ? 1 : -1))
    startTransition(async () => {
      const res = await praiseAction(gun.id, next)
      if (res.ok) setCount(res.data.praiseCount)
      else {
        setPraised(!next)
        setCount((c) => c + (next ? -1 : 1))
        toast.error(res.error)
      }
    })
  }

  // Double-tap always praises (never un-praises) and always plays the burst, same as a
  // photo app's double-tap-to-like — the footer button is still there for the toggle.
  // The first tap is held back, or it would open the post or the photo before the second one lands.
  const onTap = (e: React.MouseEvent<HTMLDivElement>) => {
    // Keyboard clicks, and our own held-back click below, have no click count: let them through.
    if (e.detail === 0 || e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    e.stopPropagation()
    const isSecond = tapTimer.current !== undefined
    const target = (e.target as Element).closest<HTMLElement>('a, button')
    clearTimeout(tapTimer.current)
    tapTimer.current = setTimeout(() => {
      tapTimer.current = undefined
      // After a double tap there is nothing to open; the wait only swallows a fast third tap.
      if (!isSecond && target?.isConnected) target.click()
    }, DOUBLE_TAP_MS)
    if (!isSecond) return
    if (!praised) onPraise()
    const box = e.currentTarget.getBoundingClientRect()
    // Half the heart's width in from the sides, so it never hangs off the card.
    const spot = { x: Math.min(Math.max(e.clientX - box.left, 32), box.width - 32), y: e.clientY - box.top }
    // A heart already on its way finishes, rather than jumping.
    setTapBurst((playing) => playing ?? spot)
  }

  const onCopy = async () => {
    const shared = await shareImage(`/api/share-card/gun/${gun.id}`, 'aahanik-gun.png', `A ગુણ about ${politeName(gun.subject)}`)
    if (shared) return
    // The image share failed outright (not just a dismissed share sheet) — fall back to a plain link.
    const url = `${window.location.origin}/gun/${gun.id}`
    try {
      if (navigator.share) await navigator.share({ title: `A ગુણ about ${politeName(gun.subject)}`, url })
      else {
        await navigator.clipboard.writeText(url)
        toast.success('Link copied')
      }
    } catch {
      /* share sheet dismissed */
    }
  }

  const onSaveEdit = () => {
    const trimmed = editDraft.trim()
    if (trimmed.length < GUN_MIN || trimmed.length > GUN_MAX) {
      toast.error(`A ગુણ should be ${GUN_MIN}-${GUN_MAX} characters`)
      return
    }
    startTransition(async () => {
      const res = await editGunAction({ id: gun.id, body: trimmed })
      if (res.ok) {
        setBody(trimmed)
        setEditing(false)
        setStatus(res.data)
        toast.success('Sent for approval again')
      } else toast.error(res.error)
    })
  }

  const press = 'transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.96]'

  return (
    <article className="rounded-2xl border border-hairline bg-background px-4 pb-1 pt-4 shadow-card">
      <header className="flex items-center gap-3">
        <TapLink href={`/u/${gun.author.username}`} className="shrink-0">
          <UserAvatar name={gun.author.displayName} src={gun.author.avatarUrl} className="h-8 w-8" />
        </TapLink>
        <div className="min-w-0 flex-1">
          {/* Who wrote it, and about whom. */}
          <p className="flex flex-wrap items-center gap-x-1 break-words font-display text-body font-semibold text-ink">
            <TapLink href={`/u/${gun.author.username}`} className="max-w-full">
              {politeName(gun.author)}
            </TapLink>
            <ArrowRight aria-hidden className="h-4 w-4 shrink-0 text-brand-600" />
            <span className="sr-only">saw a ગુણ in</span>
            {gun.subject.otherType ? (
              // Someone without an account: no profile to open.
              <span className="max-w-full">
                {gun.subject.displayName} <span className="font-sans text-caption font-normal text-muted-foreground">({gun.subject.otherType})</span>
              </span>
            ) : (
              <TapLink href={`/u/${gun.subject.username}`} className="max-w-full">
                {politeName(gun.subject)}
              </TapLink>
            )}
          </p>
          {/* The age can tick over between the server's render and the browser's; that is not an error. */}
          <p suppressHydrationWarning className="text-caption text-muted-foreground">
            {formatDistanceToNowStrict(new Date(when), { addSuffix: true })}
          </p>
        </div>
      </header>

      {editing ? (
        <div className="mt-4">
          <TextArea aria-label="Edit your ગુણ" value={editDraft} onChange={setEditDraft} rows={3} maxLength={GUN_MAX} autoFocus />
          <div className="mt-2 flex justify-end gap-2">
            <Button size="sm" color="secondary" onPress={() => setEditing(false)} isDisabled={pending}>
              Cancel
            </Button>
            <Button size="sm" color="primary" onPress={onSaveEdit} isDisabled={pending}>
              {pending ? 'Sending…' : 'Send again'}
            </Button>
          </div>
        </div>
      ) : (
        <>
          {/* Double-tap to praise, same as a photo app — the explicit button
              below still works too, for anyone who didn't know that gesture. */}
          <div
            onClickCapture={status === 'approved' ? onTap : undefined}
            // A double click would otherwise select a word.
            onMouseDown={(e) => status === 'approved' && e.detail > 1 && e.preventDefault()}
            className="relative mt-4 touch-manipulation"
          >
            <TapLink href={`/gun/${gun.id}`} className="block whitespace-pre-wrap break-words text-subhead text-ink">
              {body}
            </TapLink>
            {gun.photoPath && (
              <button type="button" aria-label="Open photo" onClick={() => setLightboxOpen(true)} className="mt-4 block w-full overflow-hidden rounded-lg bg-surface-elevated">
                {/* eslint-disable-next-line @next/next/no-img-element -- served from our own private-blob proxy, not worth an allowlist */}
                <img src={`/api/gun-photo/${gun.id}`} alt="" className="aspect-[4/3] w-full object-cover" loading="lazy" />
              </button>
            )}
            {tapBurst && (
              <span
                aria-hidden
                onAnimationEnd={(e) => e.animationName === 'heart-out' && setTapBurst(null)}
                style={{ left: tapBurst.x, top: tapBurst.y }}
                className="heart-burst pointer-events-none absolute -ml-8 -mt-8 text-(--praise)"
              >
                <Heart weight="fill" className="h-16 w-16 drop-shadow-lg" />
              </span>
            )}
          </div>
          {gun.photoPath && <PhotoLightbox src={`/api/gun-photo/${gun.id}`} isOpen={lightboxOpen} onOpenChange={setLightboxOpen} />}
        </>
      )}
      {STATUS_NOTE[status] && (
        <div className="mt-4 rounded-lg bg-surface-elevated p-3 text-subhead">
          <p>
            {STATUS_NOTE[status]}
            {status === 'rejected' && gun.rejectReason ? ` What to change: ${gun.rejectReason}` : ''}
          </p>
          {status === 'rejected' && isAuthor && !editing && (
            <Button
              size="sm"
              color="secondary"
              className="mt-3"
              onPress={() => {
                setEditDraft(body)
                setEditing(true)
              }}
            >
              Edit and send again
            </Button>
          )}
        </div>
      )}

      {status === 'approved' ? (
        // The icons' tap areas are 48 wide; the negative margins put the icons themselves on the card's edges.
        <footer className="-mx-3 mt-1 flex items-center text-caption font-medium tabular-nums text-ink">
          <button
            type="button"
            onClick={onPraise}
            disabled={pending}
            aria-pressed={praised}
            aria-label={`Praise, ${count}`}
            className={cn('inline-flex h-12 items-center gap-1 px-3', press)}
          >
            <PraiseHeart on={praised} burst={burst} onDone={() => setBurst(false)} />
            {count > 0 && count}
          </button>
          <button type="button" onClick={() => setCommenting(true)} aria-label={`Comments, ${commentCount}`} className={cn('inline-flex h-12 items-center gap-1 px-3', press)}>
            <CommentIcon className="h-6 w-6" />
            {commentCount > 0 && commentCount}
          </button>
          <button type="button" onClick={onCopy} aria-label="Share" className={cn('ml-auto inline-flex h-12 items-center px-3', press)}>
            <Share className="h-6 w-6" />
          </button>
        </footer>
      ) : (
        <div className="h-3" />
      )}
      <GunComments gunId={gun.id} isOpen={commenting} onClose={() => setCommenting(false)} onCount={(n) => setCommentCount((c) => c + n)} />
    </article>
  )
}
