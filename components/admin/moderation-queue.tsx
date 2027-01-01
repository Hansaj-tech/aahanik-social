'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { formatDistanceToNowStrict } from 'date-fns'
import { Check, ChevronLeft } from '@/components/icons'
import { toast } from 'sonner'
import { Badge } from '@/components/base/badges/badges'
import { Button } from '@/components/base/buttons/button'
import { Input } from '@/components/base/input/input'
import { UserAvatar } from '@/components/user-avatar'
import { reviewGunAction } from '@/app/actions/guns'
import { politeName } from '@/lib/format'
import type { GunView } from '@/lib/dal/guns'

export function ModerationQueue({ initial, scope }: { initial: GunView[]; scope: string }) {
  const [items, setItems] = useState(initial)
  const [reasons, setReasons] = useState<Record<string, string>>({})
  const [rejecting, setRejecting] = useState<string | null>(null)
  const [pending, start] = useTransition()

  const review = (id: string, approve: boolean) =>
    start(async () => {
      const res = await reviewGunAction({ id, approve, reason: reasons[id] ?? null })
      if (res.ok) {
        setItems((xs) => xs.filter((g) => g.id !== id))
        setRejecting(null)
        toast.success(approve ? 'Approved. It’s in the feed now.' : 'Sent back to the writer')
      } else toast.error(res.error)
    })

  return (
    <section className="overflow-hidden rounded-[24px] bg-background shadow-card">
      <header className="flex flex-col gap-1 px-6 pt-6">
        <h2 className="font-display text-heading">ગુણ approvals</h2>
        <p className="text-body text-muted-foreground">Pending ગુણ about people in {scope}. Approve to publish, or send back with what to change.</p>
      </header>
      <div className="px-6 py-6 flex flex-col gap-3">
        {items.length === 0 ? (
          <p className="py-6 text-center text-caption text-muted-foreground">All caught up 🙏</p>
        ) : (
          items.map((g) => (
            <div
              key={g.id}
              className="flex flex-col gap-3 rounded-2xl bg-background p-4 shadow-[0_1px_2px_rgba(28,28,30,0.04),0_4px_14px_rgba(28,28,30,0.06)] ring-1 ring-hairline transition-shadow hover:shadow-[0_1px_2px_rgba(28,28,30,0.05),0_8px_20px_rgba(28,28,30,0.09)]"
            >
              <div className="flex flex-wrap items-center gap-2 text-body">
                <Link href={`/u/${g.author.username}`} className="flex items-center gap-1.5 font-medium hover:underline">
                  <UserAvatar name={g.author.displayName} src={g.author.avatarUrl} className="h-6 w-6" />
                  @{g.author.username}
                </Link>
                <span className="text-muted-foreground">about</span>
                {g.subject.otherType ? (
                  <span className="flex items-center gap-1.5 font-medium">
                    <UserAvatar name={g.subject.displayName} src={g.subject.avatarUrl} className="h-6 w-6" />
                    {politeName(g.subject)} <span className="text-muted-foreground">({g.subject.otherType})</span>
                  </span>
                ) : (
                  <Link href={`/u/${g.subject.username}`} className="flex items-center gap-1.5 font-medium hover:underline">
                    <UserAvatar name={g.subject.displayName} src={g.subject.avatarUrl} className="h-6 w-6" />
                    @{g.subject.username}
                  </Link>
                )}
                <Badge size="sm" color="brand">{g.kshetra}</Badge>
                <span suppressHydrationWarning className="ml-auto text-caption text-muted-foreground">
                  {formatDistanceToNowStrict(new Date(g.createdAt), { addSuffix: true })}
                </span>
              </div>
              <p className="whitespace-pre-wrap break-words text-body leading-relaxed">{g.body}</p>
              {g.photoPath && (
                // eslint-disable-next-line @next/next/no-img-element -- served from our own private-blob proxy, not worth an allowlist
                <img src={`/api/gun-photo/${g.id}`} alt="" className="max-h-64 w-full rounded-2xl object-cover" loading="lazy" />
              )}
              {rejecting === g.id ? (
                <div className="flex flex-col gap-2">
                  <Input
                    aria-label="What should the writer change?"
                    placeholder="What should they change?"
                    value={reasons[g.id] ?? ''}
                    onChange={(v) => setReasons((r) => ({ ...r, [g.id]: v }))}
                    maxLength={280} />
                  <div className="flex gap-2">
                  <Button color="secondary" isDisabled={pending || !reasons[g.id]?.trim()} onPress={() => review(g.id, false)}>
                    Send back</Button>
                  <Button color="tertiary" onPress={() => setRejecting(null)}>
                    Cancel</Button>
                  </div>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Button size="sm" className="gap-2" isDisabled={pending} onPress={() => review(g.id, true)} iconLeading={Check}>Approve</Button>
                  <Button size="sm" color="secondary" className="gap-2" isDisabled={pending} onPress={() => setRejecting(g.id)} iconLeading={ChevronLeft}>Send back</Button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  )
}
