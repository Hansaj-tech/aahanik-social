// Keys for the lazily-reset monthly/weekly leaderboard aggregates stored on
// each user doc (monthlyRajipo/monthlyRajipoMonth, weeklyRajipo/weeklyRajipoWeek)
// — same "stamp the period, reset when stale" approach as activeDateFor's day
// rollover in lib/policy.ts, just at a month/week grain instead of a day.

/** 'YYYY-MM' for a 'YYYY-MM-DD' date key. */
export function monthKey(dateKey: string): string {
  return dateKey.slice(0, 7)
}

/** Date key of the Monday that starts the week containing `dateKey`. */
export function weekKey(dateKey: string): string {
  const d = new Date(`${dateKey}T00:00:00Z`)
  const day = d.getUTCDay() // 0=Sun..6=Sat
  const delta = day === 0 ? -6 : 1 - day
  d.setUTCDate(d.getUTCDate() + delta)
  return d.toISOString().slice(0, 10)
}

/** Same lazy-reset-when-stale monthly/weekly rollover as the tracker's own scoring, for a
 * plain Rajipo award outside the daily tracker (sharing/commenting/praising a ગુણ). Doesn't
 * touch the `rajipo` field itself — the caller applies that with FieldValue.increment. */
export function rajipoAwardPatch(
  me: { monthlyRajipo: number; monthlyRajipoMonth: string; weeklyRajipo: number; weeklyRajipoWeek: string },
  date: string,
  delta: number,
) {
  const mk = monthKey(date)
  const wk = weekKey(date)
  return {
    // Floored at 0: taking points back in a later week/month must not show a negative period total.
    monthlyRajipo: Math.max(0, (me.monthlyRajipoMonth === mk ? me.monthlyRajipo : 0) + delta),
    monthlyRajipoMonth: mk,
    weeklyRajipo: Math.max(0, (me.weeklyRajipoWeek === wk ? me.weeklyRajipo : 0) + delta),
    weeklyRajipoWeek: wk,
  }
}
