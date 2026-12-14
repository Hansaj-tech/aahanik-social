'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { formatDistanceToNowStrict } from 'date-fns'
import { Check, X } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { reviewGunAction } from '@/app/actions/guns'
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
        toast.success(approve ? 'Approved — now in the feed' : 'Rejected')
      } else toast.error(res.error)
    })

  return (
    <Card>
      <CardHeader>
        <CardTitle>ગુણ approvals</CardTitle>
        <CardDescription>Pending ગુણ about people in {scope}. Approve to publish them to the feed.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {items.length === 0 ? (
          <p className="py-6 text-center text-caption text-muted-foreground">All caught up 🙏</p>
        ) : (
          items.map((g) => (
            <div key={g.id} className="flex flex-col gap-3 rounded-lg border border-border p-4">
              <div className="flex flex-wrap items-center gap-2 text-body">
                <Link href={`/u/${g.author.username}`} className="font-medium hover:underline">
                  @{g.author.username}
                </Link>
                <span className="text-muted-foreground">about</span>
                <Link href={`/u/${g.subject.username}`} className="font-medium hover:underline">
                  @{g.subject.username}
                </Link>
                <Badge variant="secondary">{g.kshetra}</Badge>
                <span className="ml-auto text-micro text-muted-foreground">
                  {formatDistanceToNowStrict(new Date(g.createdAt), { addSuffix: true })}
                </span>
              </div>
              <p className="whitespace-pre-wrap break-words text-body">{g.body}</p>
              {rejecting === g.id ? (
                <div className="flex gap-2">
                  <Input
                    placeholder="Reason (optional, shown to the author)"
                    value={reasons[g.id] ?? ''}
                    onChange={(e) => setReasons((r) => ({ ...r, [g.id]: e.target.value }))}
                    maxLength={280}
                  />
                  <Button variant="destructive" disabled={pending} onClick={() => review(g.id, false)}>
                    Reject
                  </Button>
                  <Button variant="ghost" onClick={() => setRejecting(null)}>
                    Cancel
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Button size="sm" className="gap-1.5" disabled={pending} onClick={() => review(g.id, true)}>
                    <Check className="h-4 w-4" />
                    Approve
                  </Button>
                  <Button size="sm" variant="outline" className="gap-1.5" disabled={pending} onClick={() => setRejecting(g.id)}>
                    <X className="h-4 w-4" />
                    Reject
                  </Button>
                </div>
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}
