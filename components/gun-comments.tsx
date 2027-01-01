'use client'

import { useState, useTransition } from 'react'
import { formatDistanceToNowStrict } from 'date-fns'
import { toast } from 'sonner'
import { UserAvatar } from '@/components/user-avatar'
import { TapLink } from '@/components/tap-link'
import { Trash } from '@/components/icons'
import { addCommentAction, deleteCommentAction } from '@/app/actions/guns'
import { GUN_COMMENT_MAX } from '@/lib/constants'
import { withBhai } from '@/lib/format'
import type { GunComment } from '@/lib/dal/guns'

export function GunComments({ gunId, initial, canComment, canDelete }: { gunId: string; initial: GunComment[]; canComment: boolean; canDelete: boolean }) {
  const [comments, setComments] = useState(initial)
  const [body, setBody] = useState('')
  const [pending, startTransition] = useTransition()
  const [deleting, setDeleting] = useState<string | null>(null)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const text = body.trim()
    if (!text || pending) return
    startTransition(async () => {
      const res = await addCommentAction({ id: gunId, body: text })
      if (res.ok) {
        setComments((c) => [...c, res.data])
        setBody('')
      } else toast.error(res.error)
    })
  }

  const remove = (commentId: string) => {
    if (!confirm('Remove this comment?')) return
    setDeleting(commentId)
    startTransition(async () => {
      const res = await deleteCommentAction(gunId, commentId)
      setDeleting(null)
      if (res.ok) setComments((c) => c.filter((x) => x.id !== commentId))
      else toast.error(res.error)
    })
  }

  return (
    <section id="comments" className="mt-3 rounded-3xl border border-orange-100 bg-white px-4 py-4 shadow-card dark:border-hairline dark:bg-background">
      <h2 className="text-caption font-semibold uppercase tracking-wide text-orange-400 dark:text-muted-foreground">
        {comments.length ? `${comments.length} comment${comments.length === 1 ? '' : 's'}` : 'Comments'}
      </h2>

      {comments.length > 0 && (
        <ul className="mt-3 flex flex-col gap-4">
          {comments.map((c) => (
            <li key={c.id} className="flex items-start gap-2.5">
              <TapLink href={`/u/${c.author.username}`} className="shrink-0">
                <UserAvatar name={c.author.displayName} src={c.author.avatarUrl} className="h-8 w-8" />
              </TapLink>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-1.5 text-caption">
                  <TapLink href={`/u/${c.author.username}`} className="font-semibold text-orange-900 dark:text-ink">
                    {withBhai(c.author.displayName)}
                  </TapLink>
                  <span suppressHydrationWarning className="text-orange-400 dark:text-muted-foreground">
                    {formatDistanceToNowStrict(new Date(c.createdAt), { addSuffix: true })}
                  </span>
                </p>
                <p className="whitespace-pre-wrap break-words text-body leading-[1.5] text-ink">{c.body}</p>
              </div>
              {canDelete && (
                <button
                  type="button"
                  onClick={() => remove(c.id)}
                  disabled={deleting === c.id}
                  aria-label="Remove comment"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-orange-300 hover:bg-orange-50 hover:text-orange-500 disabled:opacity-40 dark:text-muted-foreground dark:hover:bg-muted"
                >
                  <Trash className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {comments.length === 0 && <p className="mt-2 text-body text-muted-foreground">No comments yet.</p>}

      {canComment && (
        <form onSubmit={submit} className="mt-4 flex items-end gap-2 border-t border-orange-100 pt-4 dark:border-hairline">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={1}
            maxLength={GUN_COMMENT_MAX}
            placeholder="Add a comment…"
            className="min-h-11 flex-1 resize-none rounded-2xl border border-orange-100 bg-white px-3 py-2.5 text-body leading-snug text-ink outline-none placeholder:text-muted-foreground/70 focus:border-orange-400 dark:border-hairline dark:bg-background dark:focus:border-genda"
          />
          <button
            type="submit"
            disabled={pending || !body.trim()}
            className="h-11 shrink-0 rounded-full bg-orange-500 px-5 text-body font-medium text-white disabled:opacity-40 dark:bg-genda"
          >
            Post
          </button>
        </form>
      )}
    </section>
  )
}
