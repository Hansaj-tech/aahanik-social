'use client'

/**
 * Shares a server-rendered PNG (from /api/share-card/*) via the Web Share API when the
 * device supports sharing files, falling back to opening it in a new tab so the user can
 * save it manually. Returns false only when nothing happened (e.g. the share sheet was
 * dismissed) so the caller can decide whether to also offer a plain link.
 */
export async function shareImage(url: string, filename: string, shareTitle: string): Promise<boolean> {
  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error('Could not build the image')
    const blob = await res.blob()
    const file = new File([blob], filename, { type: blob.type || 'image/png' })

    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: shareTitle })
      return true
    }
    if (navigator.share) {
      await navigator.share({ title: shareTitle, url })
      return true
    }
    window.open(url, '_blank')
    return true
  } catch {
    return false
  }
}
