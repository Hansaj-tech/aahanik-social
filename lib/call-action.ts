import { unstable_isUnrecognizedActionError as isOutdatedPage } from 'next/navigation'
import type { Result } from '@/lib/dal/result'

/**
 * Awaits a server action from a form. If the request itself fails (no signal, or the app was
 * updated while this page was open) the action rejects, and inside a transition that replaces
 * the whole page with the error screen. This turns it into an ordinary message instead, so the
 * form stays as it was and can be sent again.
 */
export async function callAction<T>(action: Promise<Result<T>>): Promise<Result<T>> {
  try {
    return await action
  } catch (e) {
    console.error(e)
    return {
      ok: false,
      error: isOutdatedPage(e)
        ? 'Aahanik was just updated. Refresh the page and try again.'
        : 'That didn’t go through. Check your connection and try again.',
    }
  }
}
