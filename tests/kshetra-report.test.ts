import { describe, expect, it } from 'vitest'
import { byKshetra, reportCsv, summarize, type ReportRow } from '@/lib/kshetra-report'

const row = (displayName: string, kshetra: string, streak: number, rajipo: number, superDays = 0): ReportRow => ({
  username: displayName.toLowerCase(), displayName, gender: null, avatarUrl: null, kshetra, streak, longestStreak: streak, lastRecorded: '2026-12-31', rajipo: rajipo * 10, days: 9, superDays, month: { rajipo, days: 3, superDays },
})
const rows = [row('Asha', 'K10', 4, 100, 1), row('Bina', 'K2', 0, 50), row('Chirag', 'K10', 1, 25, 2)]
const opts = { title: 'Aahanik report', date: '2026-12-31', month: 'Dec 2026', order: ['K2', 'K10'] }

describe('Kshetra report', () => {
  it('sums up any group of members, even an empty one', () => {
    expect(summarize(rows.filter((r) => r.kshetra === 'K10'))).toEqual({ members: 2, onStreak: 1, avgStreak: 2.5, rajipo: 125, superDays: 3 })
    expect(summarize([])).toEqual({ members: 0, onStreak: 0, avgStreak: 0, rajipo: 0, superDays: 0 })
  })
  it('keeps Kshetras in the app’s order, not alphabetical', () => {
    expect(byKshetra(rows, opts.order).map((g) => g.kshetra)).toEqual(['K2', 'K10'])
  })
  it('puts the summary first, a total for several Kshetras, then every member', () => {
    const lines = reportCsv(rows, opts).split('\r\n')
    expect(lines[0]).toBe('\uFEFF"Aahanik report","2026-12-31"')
    expect(lines.slice(3, 6)).toEqual(['"K2","1","0%","0","50","0"', '"K10","2","100%","2.5","125","3"', '"All","3","67%","1.7","175","3"'])
    expect(lines).toHaveLength(11)
    expect(lines.slice(8).map((l) => l.split(',')[0])).toEqual(['"Bina"', '"Asha"', '"Chirag"'])
    expect(reportCsv([rows[0]], opts)).not.toContain('"All"')
  })
  it('keeps a name from running as a formula in Excel', () => {
    expect(reportCsv([row('=HYPERLINK("x")', 'K2', 0, 0)], opts)).toContain(`"'=HYPERLINK(""x"")"`)
  })
})
