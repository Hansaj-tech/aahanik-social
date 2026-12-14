'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { formatDistanceToNowStrict } from 'date-fns'
import { Eye, EyeOff, Flame, HandHeart, Share } from 'lucide-react'
import { toast } from 'sonner'
import { UserAvatar } from '@/components/user-avatar'
import { hideGunAction, praiseAction } from '@/app/actions/guns'
import type { GunView } from '@/lib/dal/guns'
import { cn } from '@/lib/utils'

const STATUS_NOTE: Record<GunView['status'], string | null> = {
  approved: null,
  pending: 'Waiting for your Kshetra admin to approve it. Only you and the person it’s about can see it.',
  rejected: 'Your Kshetra admin did not approve this Gun.',
  hidden: 'Hidden from your profile and the feed. Only you and the writer can see it.',
}

export function GunCard({ gun, viewerUsername }: { gun: GunView; viewerUsername: string }) {
  const [praised, setPraised] = useState(gun.praisedByMe)
  const [count, setCount] = useState(gun.praiseCount)
  const [status, setStatus] = useState(gun.status)
  const [pending, startTransition] = useTransition()
  const isSubject = viewerUsername === gun.subject.username
  const when = gun.approvedAt ?? gun.createdAt

  const onPraise = () => {
    const next = !praised
    setPraised(next)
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
    const url = `${window.location.origin}/gun/${gun.id}`
    try {
      if (navigator.share) await navigator.share({ title: `A Gun about ${gun.subject.displayName}`, url })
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
    <article className="rounded-[24px] bg-white p-4 shadow-[0_1px_2px_rgba(31,25,21,0.05)]">
      <header className="flex items-center gap-3">
        <Link href={`/u/${gun.subject.username}`} className="shrink-0">
          <UserAvatar name={gun.subject.displayName} src={gun.subject.avatarUrl} className="h-11 w-11" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Link href={`/u/${gun.subject.username}`} className="truncate font-display text-[17px] font-extrabold leading-tight">
              {gun.subject.displayName}
            </Link>
            {gun.subject.streak > 0 && (
              <span className="inline-flex shrink-0 items-center gap-0.5 text-[13px] font-semibold tabular-nums text-ink-soft" title={`${gun.subject.streak}-day streak`}>
                <Flame className="h-3.5 w-3.5 fill-genda text-genda" />
                {gun.subject.streak}
              </span>
            )}
          </div>
          <p className="text-[13px] text-muted-foreground">
            {gun.kshetra} · {formatDistanceToNowStrict(new Date(when), { addSuffix: true })}
          </p>
        </div>
      </header>

      <Link href={`/gun/${gun.id}`} className="mt-3 block">
        <p className="whitespace-pre-wrap break-words text-[16px] leading-[1.6]">{gun.body}</p>
      </Link>

      {STATUS_NOTE[status] && (
        <p className="mt-3 rounded-[14px] bg-surface px-3 py-2 text-[14px]">
          {STATUS_NOTE[status]}
          {status === 'rejected' && gun.rejectReason ? ` Reason: ${gun.rejectReason}` : ''}
        </p>
      )}

      <footer className="mt-4 flex items-center gap-2">
        <Link href={`/u/${gun.author.username}`} className="flex min-w-0 flex-1 items-center gap-2 text-[13px] text-muted-foreground">
          <UserAvatar name={gun.author.displayName} src={gun.author.avatarUrl} className="h-6 w-6 text-[10px]" />
          <span className="truncate">
            Noticed by <span className="font-medium text-foreground">{gun.author.displayName}</span>
          </span>
        </Link>
        {isSubject && (status === 'approved' || status === 'hidden') && (
          <button
            type="button"
            onClick={onHide}
            disabled={pending}
            aria-label={status === 'approved' ? 'Hide from my profile' : 'Show on my profile again'}
            className={cn('flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground active:bg-surface', press)}
          >
            {status === 'approved' ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
          </button>
        )}
        {status === 'approved' && (
          <button
            type="button"
            onClick={onCopy}
            aria-label="Share"
            className={cn('flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground active:bg-surface', press)}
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
            'inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold tabular-nums disabled:opacity-50',
            press,
            praised ? 'bg-kumkum/10 text-kumkum' : 'bg-surface text-ink',
          )}
        >
          <HandHeart className={cn('h-[18px] w-[18px] text-kumkum transition-[fill] duration-150', praised && 'fill-kumkum/25')} />
          {count}
        </button>
      </footer>
    </article>
  )
}
