'use client'

import { Heading } from 'react-aria-components'
import { Dialog, Modal, ModalOverlay } from '@/components/application/modals/modal'
import { cn } from '@/lib/utils'

/** youtube.com/watch?v=, youtu.be/, and already-embed links — the only shapes admin-set task links use. */
function youtubeEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url)
    const id = u.hostname.includes('youtu.be')
      ? u.pathname.slice(1)
      : u.pathname.startsWith('/embed/')
        ? u.pathname.slice('/embed/'.length)
        : u.searchParams.get('v')
    return id ? `https://www.youtube.com/embed/${id}?autoplay=1&rel=0` : null
  } catch {
    return null
  }
}

/** Plays a task's aarti/vanchan video right inside the app, instead of handing the person
 * off to YouTube — same bottom-sheet shell as LinkPreviewSheet, a player instead of a preview. */
export function VideoSheet({ taskName, url, isOpen, onOpenChange }: { taskName: string; url: string; isOpen: boolean; onOpenChange: (v: boolean) => void }) {
  const embedUrl = youtubeEmbedUrl(url)
  return (
    <ModalOverlay isOpen={isOpen} onOpenChange={onOpenChange} isDismissable className="px-0 pb-0 [--modal-pb:0px] sm:px-8 sm:pb-(--modal-pb) sm:[--modal-pb:32px]">
      <Modal className={(s) => cn('rounded-b-none rounded-t-[28px] sm:max-w-lg sm:rounded-[28px]', s.isEntering && 'max-sm:slide-in-from-bottom', s.isExiting && 'max-sm:slide-out-to-bottom')}>
        <Dialog aria-label={`Play ${taskName}`} className="pb-[env(safe-area-inset-bottom)]">
          <span aria-hidden className="mx-auto mt-3 block h-1 w-10 rounded-full bg-hairline" />
          <header className="px-4 pb-2 pt-4 text-left">
            <Heading slot="title" className="font-display text-heading">{taskName}</Heading>
          </header>
          <div className="px-4 pb-8">
            <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black">
              {embedUrl ? (
                <iframe
                  src={embedUrl}
                  title={taskName}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <a href={url} target="_blank" rel="noopener noreferrer" className="flex h-full w-full items-center justify-center text-body text-white underline">
                  Open video
                </a>
              )}
            </div>
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
