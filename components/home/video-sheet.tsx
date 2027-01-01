'use client'

import { Sheet } from '@/components/sheet'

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
    <Sheet title={taskName} isOpen={isOpen} onClose={() => onOpenChange(false)}>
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
    </Sheet>
  )
}
