'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { formatDistanceToNowStrict } from 'date-fns'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Flame, HandHeart, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/user-avatar'
import { hideGunAction, praiseAction } from '@/app/actions/guns'
import type { GunView } from '@/lib/dal/guns'
import { cn } from '@/lib/utils'

const STATUS_LABEL: Record<GunView['status'], string | null> = {
  approved: null,
  pending: 'Awaiting Kshetra approval',
  rejected: 'Not approved',
  hidden: 'Hidden from your profile',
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
      if (res.ok) {
        setCount(res.data.praiseCount)
      } else {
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
        toast.success(hide ? 'Hidden from public view' : 'Visible again')
      } else toast.error(res.error)
    })
  }

  const onShare = async () => {
    const url = `${window.location.origin}/gun/${gun.id}`
    try {
      if (navigator.share) await navigator.share({ title: `A Gun about ${gun.subject.displayName}`, url })
      else {
        await navigator.clipboard.writeText(url)
        toast.success('Link copied')
      }
    } catch {
      /* user cancelled */
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="overflow-hidden">
        <CardContent className="flex flex-col gap-3 p-4">
          <div className="flex items-center gap-3">
            <Link href={`/u/${gun.subject.username}`}>
              <UserAvatar name={gun.subject.displayName} src={gun.subject.avatarUrl} className="h-11 w-11" />
            </Link>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">
                <Link href={`/u/${gun.subject.username}`} className="font-semibold text-foreground hover:underline">
                  {gun.subject.displayName}
                </Link>
                {gun.subject.streak > 0 && (
                  <span className="ml-1.5 inline-flex items-center text-xs text-orange-600">
                    <Flame className="h-3 w-3" />
                    {gun.subject.streak}
                  </span>
                )}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                Gun noticed by{' '}
                <Link href={`/u/${gun.author.username}`} className="font-medium hover:underline">
                  @{gun.author.username}
                </Link>{' '}
                · {formatDistanceToNowStrict(new Date(when), { addSuffix: true })}
              </p>
            </div>
            <Badge variant="secondary" className="shrink-0">
              {gun.kshetra}
            </Badge>
          </div>

          <Link href={`/gun/${gun.id}`} className="block">
            <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-foreground">{gun.body}</p>
          </Link>

          {STATUS_LABEL[status] && (
            <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
              {STATUS_LABEL[status]}
              {status === 'rejected' && gun.rejectReason ? ` — ${gun.rejectReason}` : ''}
            </p>
          )}

          <div className="flex items-center gap-2">
            <Button
              variant={praised ? 'default' : 'outline'}
              size="sm"
              onClick={onPraise}
              disabled={pending || status !== 'approved'}
              aria-pressed={praised}
              className={cn('gap-1.5 rounded-full', praised && 'shadow-sm')}
            >
              <HandHeart className="h-4 w-4" />
              {praised ? 'Praised' : 'Praise'}
              <span className="tabular-nums">{count}</span>
            </Button>
            {status === 'approved' && (
              <Button variant="ghost" size="sm" onClick={onShare} className="gap-1.5 rounded-full text-muted-foreground">
                <Share2 className="h-4 w-4" />
                Share
              </Button>
            )}
            {isSubject && (status === 'approved' || status === 'hidden') && (
              <Button variant="ghost" size="sm" onClick={onHide} disabled={pending} className="ml-auto gap-1.5 rounded-full text-muted-foreground">
                {status === 'approved' ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                {status === 'approved' ? 'Hide' : 'Show'}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}
