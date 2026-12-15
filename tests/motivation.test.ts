import { describe, expect, it } from 'vitest'
import { currentMotivation } from '@/lib/motivation'

describe('currentMotivation', () => {
  it('returns null when nothing is configured', () => {
    expect(currentMotivation({ dailyQuote: undefined, motivations: undefined, motivationHours: undefined })).toBeNull()
    expect(currentMotivation({ dailyQuote: '', motivations: [], motivationHours: undefined })).toBeNull()
  })

  it('falls back to the single daily quote when no rotation is set', () => {
    expect(currentMotivation({ dailyQuote: 'Jai Swaminarayan', motivations: undefined, motivationHours: undefined })).toBe('Jai Swaminarayan')
  })

  it('rotates through motivations by the configured hour window, the same for everyone at a given time', () => {
    const config = { dailyQuote: undefined, motivations: ['A', 'B', 'C'], motivationHours: 8 }
    const t0 = new Date('2026-01-01T00:00:00Z')
    const t1 = new Date('2026-01-01T07:59:00Z') // still inside the first 8h window
    const t2 = new Date('2026-01-01T08:00:00Z') // next window
    expect(currentMotivation(config, t0)).toBe(currentMotivation(config, t1))
    expect(currentMotivation(config, t1)).not.toBe(currentMotivation(config, t2))
  })

  it('ignores dailyQuote once motivations are set', () => {
    const config = { dailyQuote: 'fallback', motivations: ['Only this one'], motivationHours: 24 }
    expect(currentMotivation(config, new Date('2026-01-01T00:00:00Z'))).toBe('Only this one')
  })
})
