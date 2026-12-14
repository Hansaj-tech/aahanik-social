'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { formatDistanceToNowStrict } from 'date-fns'
import { Eye, EyeOff, Flame, HandHeart, Link2 } from 'lucide-react'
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

  return (
    <article className="border-b border-stone px-4 py-5">
      <header className="flex items-start gap-3">
        <Link href={`/u/${gun.subject.username}`} className="shrink-0">
          <UserAvatar name={gun.subject.displayName} src={gun.subject.avatarUrl} className="h-11 w-11" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <Link
              href={`/u/${gun.subject.username}`}
              className="truncate font-display text-[20px] font-extrabold leading-tight text-foreground hover:text-kesar-deep"
            >
              {gun.subject.displayName}
            </Link>
            {gun.subject.streak > 0 && (
              <span className="inline-flex shrink-0 items-center gap-0.5 text-[13px] font-semibold text-[#b86e00]" title={`${gun.subject.streak}-day streak`}>
                <Flame className="h-3.5 w-3.5 fill-genda text-genda" />
                {gun.subject.streak}
              </span>
            )}
            <span className="ml-auto shrink-0 rounded-full bg-muted px-2 py-0.5 text-[13px] font-medium text-muted-foreground">
              {gun.kshetra}
            </span>
          </div>
          <p className="text-[14px] text-muted-foreground">
            noticed by{' '}
            <Link href={`/u/${gun.author.username}`} className="font-medium text-foreground hover:underline">
              {gun.author.displayName}
            </Link>
            , {formatDistanceToNowStrict(new Date(when), { addSuffix: true })}
          </p>
        </div>
      </header>

      <Link href={`/gun/${gun.id}`} className="mt-3 block">
        <p className="whitespace-pre-wrap break-words text-[17px] leading-[1.6] text-foreground">{gun.body}</p>
      </Link>

      {STATUS_NOTE[status] && (
        <p className="mt-3 rounded-lg bg-genda-soft px-3 py-2 text-[14px] text-foreground">
          {STATUS_NOTE[status]}
          {status === 'rejected' && gun.rejectReason ? ` Reason: ${gun.rejectReason}` : ''}
        </p>
      )}

      <footer className="mt-3 flex items-center gap-1">
        <button
          type="button"
          onClick={onPraise}
          disabled={pending || status !== 'approved'}
          aria-pressed={praised}
          className={cn(
            '-ml-1 inline-flex h-10 items-center gap-2 rounded-full px-3 text-[15px] font-semibold transition-colors disabled:opacity-50',
            praised ? 'bg-kumkum text-white' : 'text-foreground hover:bg-muted',
          )}
        >
          <HandHeart className={cn('h-5 w-5', praised ? 'fill-white/25' : 'text-kumkum')} />
          {praised ? 'Praised' : 'Praise'}
          <span className={cn('tabular-nums', praised ? 'text-white/85' : 'text-muted-foreground')}>{count}</span>
        </button>
        {status === 'approved' && (
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[15px] text-muted-foreground hover:bg-muted"
          >
            <Link2 className="h-4 w-4" />
            Share
          </button>
        )}
        {isSubject && (status === 'approved' || status === 'hidden') && (
          <button
            type="button"
            onClick={onHide}
            disabled={pending}
            className="ml-auto inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[15px] text-muted-foreground hover:bg-muted"
          >
            {status === 'approved' ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {status === 'approved' ? 'Hide' : 'Show again'}
          </button>
        )}
      </footer>
    </article>
  )
}
