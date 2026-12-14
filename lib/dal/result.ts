import 'server-only'
import { ZodError } from 'zod'

/** Throw this for an error whose message should reach the user. */
export class UserError extends Error {
  name = 'UserError'
}

export type Result<T = undefined> = { ok: true; data: T } | { ok: false; error: string }

/** Errors whose message is safe to show the user. Anything else is logged and genericized. */
const SAFE = new Set(['AuthError', 'GunError', 'TrackerError', 'UserError'])

export async function run<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await fn() }
  } catch (e) {
    if (e instanceof ZodError) return { ok: false, error: e.issues[0]?.message ?? 'Invalid input' }
    const err = e as Error
    if (SAFE.has(err.constructor?.name) || SAFE.has(err.name)) return { ok: false, error: err.message }
    if (err.message === 'Not authorized') return { ok: false, error: 'Not authorized' }
    // Re-throw Next.js control-flow errors (redirect/notFound).
    if ((e as { digest?: string }).digest?.startsWith('NEXT_')) throw e
    console.error('[action]', e)
    return { ok: false, error: 'Something went wrong. Please try again.' }
  }
}
