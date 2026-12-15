import type { AppConfigData } from '@/db/schema'

/**
 * The line to show in the home-page guru banner: rotates through the admin's
 * `motivations` list, each shown for `motivationHours` hours, so everyone
 * sees the same one at a given moment (no per-user randomness to reason
 * about). Falls back to the single `dailyQuote` when no rotation is set, and
 * to nothing when neither is configured.
 */
export function currentMotivation(config: Pick<AppConfigData, 'dailyQuote' | 'motivations' | 'motivationHours'>, now: Date = new Date()): string | null {
  const pool = config.motivations?.length ? config.motivations : config.dailyQuote ? [config.dailyQuote] : []
  if (!pool.length) return null
  const hours = config.motivationHours && config.motivationHours > 0 ? config.motivationHours : 24
  const slot = Math.floor(now.getTime() / (hours * 3600_000))
  return pool[((slot % pool.length) + pool.length) % pool.length]
}
