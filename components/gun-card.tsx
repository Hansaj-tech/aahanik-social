'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { formatDistanceToNowStrict } from 'date-fns'
import { CommentIcon, Eye, EyeOff, Heart, Pencil, StreakIcon, Share, Trash } from '@/components/icons'
import { toast } from 'sonner'
import { Button } from '@/components/base/buttons/button'
import { Dropdown } from '@/components/base/dropdown/dropdown'
import { TextArea } from '@/components/base/textarea/textarea'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { PhotoLightbox } from '@/components/photo-lightbox'
import { PraiseHeart } from '@/components/praise-heart'
import { TapLink } from '@/components/tap-link'
import { UserAvatar } from '@/components/user-avatar'
import { deleteGunAction, editGunAction, hideGunAction, praiseAction } from '@/app/actions/guns'
import { GUN_MAX, GUN_MIN } from '@/lib/constants'
import { shareImage } from '@/lib/share-image'
import { withBhai } from '@/lib/format'
import type { GunView } from '@/lib/dal/guns'
import { cn } from '@/lib/utils'

const STATUS_NOTE: Record<GunView['status'], string | null> = {
  approved: null,
  pending: 'Waiting for a moderator to approve it. Until then, only you and the moderators can see it.',
  rejected: 'Sent back by a moderator.',
  hidden: 'Hidden from your profile and the feed. Only you, the writer and the moderators can see it.',
}

export function GunCard({
  gun,
  viewerUsername,
  isDetailPage,
}: {
  gun: GunView
  viewerUsername: string
  /** On its own page (not a list), there's nothing left to show once deleted — go back to the feed instead of leaving a blank card. */
  isDetailPage?: boolean
}) {
  const router = useRouter()
  const [praised, setPraised] = useState(gun.praisedByMe)
  // Plays only for the tap that praises, never on load.
  const [burst, setBurst] = useState(false)
  // The big double-tap heart overlay — its own flag, since its animation runs longer
  // than the footer heart's pop (see heart-burst in globals.css).
  const [tapBurst, setTapBurst] = useState(false)
  const [count, setCount] = useState(gun.praiseCount)
  const [status, setStatus] = useState(gun.status)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [body, setBody] = useState(gun.body)
  const [editedAt, setEditedAt] = useState(gun.editedAt)
  const [editing, setEditing] = useState(false)
  const [editDraft, setEditDraft] = useState(gun.body)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleted, setDeleted] = useState(false)
  const [pending, startTransition] = useTransition()
  const isSubject = viewerUsername === gun.subject.username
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
  const onDoubleTapPraise = () => {
    if (!praised) onPraise()
    setTapBurst(true)
  }

  const onHide = () => {
    const hide = status === 'approved'
    startTransition(async () => {
      const res = await hideGunAction(gun.id, hide)
      if (res.ok) {
        setStatus(hide ? 'hidden' : 'approved')
        toast.success(hide ? 'Hidden from your profile' : 'Shown on your profile again')
      } else toast.error(res.error)
    })
  }

  const onCopy = async () => {
    const shared = await shareImage(`/api/share-card/gun/${gun.id}`, 'aahanik-gun.png', `A ગુણ about ${withBhai(gun.subject.displayName)}`)
    if (shared) return
    // The image share failed outright (not just a dismissed share sheet) — fall back to a plain link.
    const url = `${window.location.origin}/gun/${gun.id}`
    try {
      if (navigator.share) await navigator.share({ title: `A ગુણ about ${withBhai(gun.subject.displayName)}`, url })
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
        if (status === 'rejected') {
          setStatus(res.data)
          toast.success('Sent for approval again')
        } else if (status === 'approved') {
          setStatus(res.data)
          toast.success('Edited — sent for approval again')
        } else setEditedAt(new Date().toISOString())
      } else toast.error(res.error)
    })
  }

  const onDelete = () => {
    startTransition(async () => {
      const res = await deleteGunAction(gun.id)
      if (res.ok) {
        setConfirmingDelete(false)
        if (isDetailPage) router.push('/feed')
        else setDeleted(true)
      } else toast.error(res.error)
    })
  }

  const press = 'transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.96]'

  if (deleted) return null

  return (
    <article className="rounded-3xl border border-orange-100 bg-white px-4 pb-3 pt-4 shadow-card dark:border-hairline dark:bg-background">
      {/* Author — the one who posted, same as any ordinary post. */}
      <header className="flex items-center gap-3">
        <TapLink href={`/u/${gun.author.username}`} className="shrink-0">
          <UserAvatar name={gun.author.displayName} src={gun.author.avatarUrl} streak={gun.author.streak} className="h-11 w-11" />
        </TapLink>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <TapLink href={`/u/${gun.author.username}`} className="truncate font-display text-body leading-tight text-orange-900 dark:text-ink">
              {withBhai(gun.author.displayName)}
            </TapLink>
            {gun.author.streak > 0 && (
              <span className="inline-flex shrink-0 items-center gap-1 text-caption font-medium tabular-nums text-orange-500 dark:text-genda" title={`${gun.author.streak}-day streak`}>
                <StreakIcon className="h-3.5 w-3.5" />
                {gun.author.streak}
              </span>
            )}
          </div>
          {/* The age can tick over between the server's render and the browser's; that is not an error. */}
          <p suppressHydrationWarning className="text-caption text-orange-400 dark:text-muted-foreground">
            <span className="font-mono">{gun.kshetra}</span> · {formatDistanceToNowStrict(new Date(when), { addSuffix: true })}
            {editedAt && ' · edited'}
          </p>
        </div>
        {isAuthor && !editing && (
          <Dropdown.Root>
            <Dropdown.DotsButton aria-label="Post options" className="-mr-1.5 h-9 w-9 shrink-0 self-start" />
            <Dropdown.Popover placement="bottom end" className="w-40">
              <Dropdown.Menu
                aria-label="Post options"
                onAction={(key) => {
                  if (key === 'edit') {
                    setEditDraft(body)
                    setEditing(true)
                  } else if (key === 'delete') setConfirmingDelete(true)
                }}
              >
                <Dropdown.Item id="edit" label="Edit" icon={Pencil} />
                <Dropdown.Item id="delete" label="Delete" icon={Trash} />
              </Dropdown.Menu>
            </Dropdown.Popover>
          </Dropdown.Root>
        )}
      </header>

      {/* Who this is about — a single restrained mention line, not a boxed banner.
          The sentence still reads naturally even without it. */}
      <p className="mt-1 text-caption text-orange-400 dark:text-muted-foreground">
        took ગુણ of{' '}
        {gun.subject.otherType ? (
          <span className="font-semibold text-orange-600 dark:text-genda">
            {withBhai(gun.subject.displayName)} <span className="font-normal">({gun.subject.otherType})</span>
          </span>
        ) : (
          <TapLink href={`/u/${gun.subject.username}`} className="font-semibold text-orange-600 dark:text-genda">
            {withBhai(gun.subject.displayName)}
          </TapLink>
        )}
        {gun.subject.streak > 0 && (
          <span className="ml-1.5 inline-flex items-center gap-0.5 tabular-nums">
            <StreakIcon className="inline h-3 w-3 -translate-y-px" />
            {gun.subject.streak}
          </span>
        )}
      </p>

      {gun.hashtag && (
        <TapLink
          href={`/feed?tag=${gun.hashtag}`}
          className="mt-1.5 inline-block rounded-full bg-orange-50 px-2.5 py-1 text-caption font-medium text-orange-600 dark:bg-surface-elevated dark:text-genda"
        >
          #{gun.hashtag}
        </TapLink>
      )}

      {editing ? (
        <div className="mt-2">
          <TextArea aria-label="Edit your ગુણ" value={editDraft} onChange={setEditDraft} rows={3} maxLength={GUN_MAX} autoFocus />
          <div className="mt-2 flex justify-end gap-2">
            <Button size="sm" color="secondary" onPress={() => setEditing(false)} isDisabled={pending}>
              Cancel
            </Button>
            <Button size="sm" color="primary" onPress={onSaveEdit} isDisabled={pending}>
              {status === 'rejected' ? (pending ? 'Sending…' : 'Send again') : pending ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </div>
      ) : (
        <>
          {/* Double-tap the text to praise, same as a photo app — the explicit button
              below still works too, for anyone who didn't know that gesture. */}
          <div onDoubleClick={status === 'approved' ? onDoubleTapPraise : undefined} className="relative mt-2">
            <TapLink href={`/gun/${gun.id}`} className="block">
              <p className="whitespace-pre-wrap break-words text-body leading-[1.6] text-ink">
                <span aria-hidden className="mr-0.5 font-serif text-[1.4em] font-bold leading-[0] text-orange-200 dark:text-genda-soft">&ldquo;</span>
                {body}
              </p>
              {gun.photoPath && (
                // eslint-disable-next-line @next/next/no-img-element -- served from our own private-blob proxy, not worth an allowlist
                <img
                  src={`/api/gun-photo/${gun.id}`}
                  alt=""
                  onClick={(e) => {
                    // The photo opens the full view instead of following the card's link to the detail page.
                    e.preventDefault()
                    e.stopPropagation()
                    setLightboxOpen(true)
                  }}
                  className="mt-3 max-h-80 w-full rounded-2xl object-cover"
                  loading="lazy"
                />
              )}
            </TapLink>
            {tapBurst && (
              <span
                aria-hidden
                onAnimationEnd={() => setTapBurst(false)}
                className="heart-burst pointer-events-none absolute left-1/2 top-1/2 text-rose-600"
              >
                <Heart weight="fill" className="h-16 w-16 drop-shadow-lg" />
              </span>
            )}
          </div>
          {gun.photoPath && <PhotoLightbox src={`/api/gun-photo/${gun.id}`} isOpen={lightboxOpen} onOpenChange={setLightboxOpen} />}
        </>
      )}
      <ConfirmDialog
        isOpen={confirmingDelete}
        title="Delete this ગુણ?"
        body="This removes it for everyone — it can't be undone."
        confirmLabel={pending ? 'Deleting…' : 'Delete'}
        pending={pending}
        onConfirm={onDelete}
        onCancel={() => setConfirmingDelete(false)}
      />

      {STATUS_NOTE[status] && (
        <div className="mt-3 rounded-2xl bg-orange-50 px-3 py-2 text-body dark:bg-surface-elevated">
          <p>
            {STATUS_NOTE[status]}
            {status === 'rejected' && gun.rejectReason ? ` What to change: ${gun.rejectReason}` : ''}
          </p>
          {status === 'rejected' && isAuthor && !editing && (
            <Button
              size="sm"
              color="secondary"
              className="my-2"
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

      <footer className="mt-2 flex items-center gap-1">
        {isSubject && (status === 'approved' || status === 'hidden') && (
          <button
            type="button"
            onClick={onHide}
            disabled={pending}
            aria-label={status === 'approved' ? 'Hide from my profile' : 'Show on my profile again'}
            className={cn('flex h-11 w-11 items-center justify-center rounded-full text-orange-400 active:bg-orange-50 dark:text-muted-foreground dark:active:bg-surface', press)}
          >
            {status === 'approved' ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
          </button>
        )}
        {status === 'approved' && (
          <button
            type="button"
            onClick={onCopy}
            aria-label="Share"
            className={cn('flex h-11 w-11 items-center justify-center rounded-full text-orange-400 active:bg-orange-50 dark:text-muted-foreground dark:active:bg-surface', press)}
          >
            <Share className="h-[18px] w-[18px]" />
          </button>
        )}
        <span className="flex-1" />
        {status === 'approved' && (
          <TapLink
            href={`/gun/${gun.id}#comments`}
            aria-label={`${gun.commentCount} comment${gun.commentCount === 1 ? '' : 's'}`}
            className={cn('inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-body font-medium tabular-nums text-orange-400 dark:text-muted-foreground', press)}
          >
            <CommentIcon className="h-[18px] w-[18px]" />
            {gun.commentCount > 0 && gun.commentCount}
          </TapLink>
        )}
        <button
          type="button"
          onClick={onPraise}
          disabled={pending || status !== 'approved'}
          aria-pressed={praised}
          aria-label={praised ? 'Remove praise' : 'Praise'}
          className={cn(
            'inline-flex h-11 items-center -mr-3 gap-1.5 rounded-full px-3 text-body font-medium tabular-nums',
            press,
            praised ? 'text-rose-600' : 'text-orange-400 dark:text-muted-foreground',
          )}
        >
          <PraiseHeart on={praised} burst={burst} onDone={() => setBurst(false)} />
          {count}
        </button>
      </footer>
    </article>
  )
}
