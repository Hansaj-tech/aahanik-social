'use client'

import { useState, useTransition } from 'react'
import { formatDistanceToNowStrict } from 'date-fns'
import { Eye, EyeOff, StreakIcon, Share } from '@/components/icons'
import { toast } from 'sonner'
import { PraiseHeart } from '@/components/praise-heart'
import { TapLink } from '@/components/tap-link'
import { UserAvatar } from '@/components/user-avatar'
import { hideGunAction, praiseAction } from '@/app/actions/guns'
import { shareImage } from '@/lib/share-image'
import type { GunView } from '@/lib/dal/guns'
import { cn } from '@/lib/utils'

const STATUS_NOTE: Record<GunView['status'], string | null> = {
  approved: null,
  pending: 'Waiting for your Kshetra admin to approve it. Only you and the person it’s about can see it.',
  rejected: 'Your Kshetra admin did not approve this ગુણ.',
  hidden: 'Hidden from your profile and the feed. Only you and the writer can see it.',
}

export function GunCard({ gun, viewerUsername }: { gun: GunView; viewerUsername: string }) {
  const [praised, setPraised] = useState(gun.praisedByMe)
  // Plays only for the tap that praises, never on load.
  const [burst, setBurst] = useState(false)
  const [count, setCount] = useState(gun.praiseCount)
  const [status, setStatus] = useState(gun.status)
  const [pending, startTransition] = useTransition()
  const isSubject = viewerUsername === gun.subject.username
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
    const shared = await shareImage(`/api/share-card/gun/${gun.id}`, 'aahanik-gun.png', `A ગુણ about ${gun.subject.displayName}`)
    if (shared) return
    // The image share failed outright (not just a dismissed share sheet) — fall back to a plain link.
    const url = `${window.location.origin}/gun/${gun.id}`
    try {
      if (navigator.share) await navigator.share({ title: `A ગુણ about ${gun.subject.displayName}`, url })
      else {
        await navigator.clipboard.writeText(url)
        toast.success('Link copied')
      }
    } catch {
      /* share sheet dismissed */
    }
  }

  const press = 'transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.96]'

  return (
    <article className="rounded-[20px] bg-background px-4 pb-2 pt-4 shadow-card">
      <header className="flex items-center gap-3">
        <TapLink href={`/u/${gun.author.username}`} className="shrink-0">
          <UserAvatar name={gun.author.displayName} src={gun.author.avatarUrl} streak={gun.author.streak} className="h-11 w-11" />
        </TapLink>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <TapLink href={`/u/${gun.author.username}`} className="truncate font-display text-body leading-tight">
              {gun.author.displayName}
            </TapLink>
            {gun.author.streak > 0 && (
              <span className="inline-flex shrink-0 items-center gap-1 text-caption font-medium tabular-nums text-ink-soft" title={`${gun.author.streak}-day streak`}>
                <StreakIcon className="h-3.5 w-3.5 text-genda" />
                {gun.author.streak}
              </span>
            )}
          </div>
          {/* The age can tick over between the server's render and the browser's; that is not an error. */}
          <p suppressHydrationWarning className="text-caption text-muted-foreground">
            <span className="font-mono">{gun.kshetra}</span> · {formatDistanceToNowStrict(new Date(when), { addSuffix: true })}
          </p>
        </div>
      </header>

      <TapLink href={`/gun/${gun.id}`} className="mt-3 block">
        <p className="whitespace-pre-wrap break-words text-body leading-[1.6]">{gun.body}</p>
        {gun.photoUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- Firebase Storage URL, not worth an allowlist
          <img src={gun.photoUrl} alt="" className="mt-3 max-h-80 w-full rounded-2xl object-cover" loading="lazy" />
        )}
      </TapLink>

      {STATUS_NOTE[status] && (
        <p className="mt-3 rounded-2xl bg-surface px-3 py-2 text-body">
          {STATUS_NOTE[status]}
          {status === 'rejected' && gun.rejectReason ? ` Reason: ${gun.rejectReason}` : ''}
        </p>
      )}

      <footer className="mt-2 flex items-center gap-1">
        <TapLink href={`/u/${gun.subject.username}`} className="flex min-h-11 min-w-0 flex-1 flex-col justify-center text-caption leading-tight text-muted-foreground">
          Noticed for
          <span className="break-words font-medium text-ink">{gun.subject.displayName}</span>
        </TapLink>
        {isSubject && (status === 'approved' || status === 'hidden') && (
          <button
            type="button"
            onClick={onHide}
            disabled={pending}
            aria-label={status === 'approved' ? 'Hide from my profile' : 'Show on my profile again'}
            className={cn('flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground active:bg-surface', press)}
          >
            {status === 'approved' ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
          </button>
        )}
        {status === 'approved' && (
          <button
            type="button"
            onClick={onCopy}
            aria-label="Share"
            className={cn('flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground active:bg-surface', press)}
          >
            <Share className="h-[18px] w-[18px]" />
          </button>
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
            praised ? 'text-rose-600' : 'text-muted-foreground',
          )}
        >
          <PraiseHeart on={praised} burst={burst} onDone={() => setBurst(false)} />
          {count}
        </button>
      </footer>
    </article>
  )
}
