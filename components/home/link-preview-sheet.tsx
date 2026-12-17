'use client'

import { useEffect, useState, useTransition } from 'react'
import { Heading } from 'react-aria-components'
import { Dialog, Modal, ModalOverlay } from '@/components/application/modals/modal'
import { Button } from '@/components/base/buttons/button'
import { Bone } from '@/components/skeletons'
import { ExternalLink } from '@/components/icons'
import { getLinkPreviewAction, type LinkPreview } from '@/app/actions/link-preview'
import { cn } from '@/lib/utils'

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
    <ModalOverlay isOpen={isOpen} onOpenChange={onOpenChange} isDismissable className="px-0 pb-0 [--modal-pb:0px] sm:px-8 sm:pb-(--modal-pb) sm:[--modal-pb:32px]">
      <Modal className={(s) => cn('rounded-b-none rounded-t-[28px] sm:max-w-lg sm:rounded-[28px]', s.isEntering && 'max-sm:slide-in-from-bottom', s.isExiting && 'max-sm:slide-out-to-bottom')}>
        <Dialog aria-label={`Open link for ${taskName}`} className="pb-[env(safe-area-inset-bottom)]">
          <span aria-hidden className="mx-auto mt-3 block h-1 w-10 rounded-full bg-hairline" />
          <header className="px-4 pb-2 pt-4 text-left">
            <Heading slot="title" className="font-display text-heading">{taskName}</Heading>
          </header>
          <div className="px-4 pb-8">
            {pending || !preview ? (
              <Bone className="h-36 w-full rounded-2xl" />
            ) : (
              <div className="overflow-hidden rounded-2xl ring-1 ring-hairline">
                {preview.image && (
                  // eslint-disable-next-line @next/next/no-img-element -- arbitrary external host, not worth an allowlist for a rarely-shown preview
                  <img src={preview.image} alt="" className="h-36 w-full object-cover" />
                )}
                <p className="truncate px-3 py-2.5 text-body font-medium">{preview.title ?? url}</p>
              </div>
            )}
            <div className="mt-6 flex flex-col gap-2">
              <Button href={url} target="_blank" rel="noopener noreferrer" size="lg" iconTrailing={ExternalLink} onPress={() => onOpenChange(false)}>
                Open
              </Button>
            </div>
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
