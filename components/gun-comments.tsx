'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { formatDistanceToNowStrict } from 'date-fns'
import { toast } from 'sonner'
import { UserAvatar } from '@/components/user-avatar'
import { TapLink } from '@/components/tap-link'
import { Sheet } from '@/components/sheet'
import { Bone } from '@/components/skeletons'
import { ArrowUp, Trash } from '@/components/icons'
import { addCommentAction, deleteCommentAction, getCommentsAction } from '@/app/actions/guns'
import { GUN_COMMENT_MAX } from '@/lib/constants'
import { politeName } from '@/lib/format'
import type { GunComment } from '@/lib/dal/guns'

/** A post's comments in the drawer, with the input at the bottom. */
export function GunComments({ gunId, isOpen, onClose, onCount }: { gunId: string; isOpen: boolean; onClose: () => void; onCount: (change: number) => void }) {
  const [comments, setComments] = useState<GunComment[] | null>(null)
  const [canDelete, setCanDelete] = useState(false)
  const [body, setBody] = useState('')
  const [pending, startTransition] = useTransition()
  const [deleting, setDeleting] = useState<string | null>(null)
  const end = useRef<HTMLDivElement>(null)

  // Read again on every opening, so new comments show.
  useEffect(() => {
    if (!isOpen) return
    let current = true
    getCommentsAction(gunId).then((res) => {
      if (!current) return
      if (res.ok) {
        setComments(res.data.comments)
        setCanDelete(res.data.canDelete)
      } else {
        toast.error(res.error)
        onClose()
      }
    })
    return () => {
      current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, gunId])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const text = body.trim()
    if (!text || pending) return
    startTransition(async () => {
      const res = await addCommentAction({ id: gunId, body: text })
      if (res.ok) {
        setComments((c) => [...(c ?? []), res.data])
        setBody('')
        onCount(1)
        requestAnimationFrame(() => end.current?.scrollIntoView({ block: 'end' }))
      } else toast.error(res.error)
    })
  }

  const remove = (commentId: string) => {
    if (!confirm('Remove this comment?')) return
    setDeleting(commentId)
    startTransition(async () => {
      const res = await deleteCommentAction(gunId, commentId)
      setDeleting(null)
      if (res.ok) {
        setComments((c) => c && c.filter((x) => x.id !== commentId))
        onCount(-1)
      } else toast.error(res.error)
    })
  }

  return (
    <Sheet
      title="Comments"
      isOpen={isOpen}
      onClose={onClose}
      withX
      action={
        <form onSubmit={submit} className="flex items-end gap-2">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={1}
            maxLength={GUN_COMMENT_MAX}
            aria-label="Add a comment"
            placeholder="Add a comment…"
            className="field-sizing-content max-h-28 min-h-12 min-w-0 flex-1 resize-none rounded-3xl bg-surface-elevated px-4 py-3 text-body text-ink outline-none placeholder:text-muted-foreground"
          />
          <button
            type="submit"
            aria-label="Post comment"
            disabled={pending || !comments || !body.trim()}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-700 text-white transition-[scale,opacity] duration-150 active:scale-95 disabled:opacity-40"
          >
            <ArrowUp className="h-5 w-5" />
          </button>
        </form>
      }
    >
      {!comments ? (
        <div className="flex flex-col gap-6 pt-2">
          <Bone className="h-10 w-3/4" />
          <Bone className="h-10 w-2/3" />
        </div>
      ) : comments.length === 0 ? (
        <p className="pt-2 text-subhead text-muted-foreground">No comments yet.</p>
      ) : (
        <ul className="flex flex-col gap-6 pt-2">
          {comments.map((c) => (
            <li key={c.id} className="flex items-start gap-3">
              <TapLink href={`/u/${c.author.username}`} className="shrink-0">
                <UserAvatar name={c.author.displayName} src={c.author.avatarUrl} className="h-8 w-8" />
              </TapLink>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <TapLink href={`/u/${c.author.username}`} className="text-subhead font-semibold text-ink">
                    {politeName(c.author)}
                  </TapLink>
                  <span className="text-caption text-muted-foreground">{Date.now() - +new Date(c.createdAt) < 60_000 ? 'just now' : formatDistanceToNowStrict(new Date(c.createdAt), { addSuffix: true })}</span>
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words text-subhead text-ink">{c.body}</p>
              </div>
              {canDelete && (
                <button
                  type="button"
                  onClick={() => remove(c.id)}
                  disabled={deleting === c.id}
                  aria-label="Remove comment"
                  className="-my-2 -mr-3 flex h-11 w-11 shrink-0 items-center justify-center text-muted-foreground disabled:opacity-40"
                >
                  <Trash className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {/* The margin keeps a new comment clear of the fade above the input. */}
      <div ref={end} className="scroll-mb-4" />
    </Sheet>
  )
}
