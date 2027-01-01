'use client'

import { useEffect, useState, useTransition } from 'react'
import { Button } from '@/components/base/buttons/button'
import { Sheet } from '@/components/sheet'
import { Bone } from '@/components/skeletons'
import { ExternalLink } from '@/components/icons'
import { getLinkPreviewAction, type LinkPreview } from '@/app/actions/link-preview'

/** A small bottom sheet shown instead of navigating straight out — fetches the link's Open
 * Graph title/image server-side (once per link, cached a day) so members see what they're
 * about to open before leaving the app. */
export function LinkPreviewSheet({ taskName, url, isOpen, onOpenChange }: { taskName: string; url: string; isOpen: boolean; onOpenChange: (v: boolean) => void }) {
  const [preview, setPreview] = useState<LinkPreview | null>(null)
  const [pending, start] = useTransition()

  useEffect(() => {
    if (!isOpen || preview) return
    start(async () => {
      const res = await getLinkPreviewAction(url)
      setPreview(res.ok ? res.data : { url, title: null, image: null })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  return (
    <Sheet
      title={taskName}
      isOpen={isOpen}
      onClose={() => onOpenChange(false)}
      action={
        <Button size="lg" href={url} target="_blank" rel="noopener noreferrer" iconTrailing={ExternalLink} onPress={() => onOpenChange(false)} className="w-full">
          Open
        </Button>
      }
    >
      {pending || !preview ? (
        <Bone className="h-36 w-full rounded-2xl" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-hairline">
          {preview.image && (
            // eslint-disable-next-line @next/next/no-img-element -- arbitrary external host, not worth an allowlist for a rarely-shown preview
            <img src={preview.image} alt="" className="h-36 w-full object-cover" />
          )}
          <p className="truncate p-3 text-body font-medium">{preview.title ?? url}</p>
        </div>
      )}
    </Sheet>
  )
}
