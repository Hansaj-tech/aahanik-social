import 'server-only'

/**
 * Keeps the result of a read for a few minutes on this server, for data everyone shares and
 * admins rarely change. Each server keeps its own copy, so an admin's change can take up to
 * `ms` to reach everyone.
 */
export function remember<T>(ms: number, load: () => Promise<T>) {
  let kept: { at: number; value: Promise<T> } | null = null
  const read = (): Promise<T> => {
    if (kept && Date.now() - kept.at < ms) return kept.value
    const entry = { at: Date.now(), value: load() }
    kept = entry
    // A failed read isn't worth keeping.
    entry.value.catch(() => {
      if (kept === entry) kept = null
    })
    return entry.value
  }
  return { read, forget: () => void (kept = null) }
}
