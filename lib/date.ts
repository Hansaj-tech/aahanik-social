import { format } from 'date-fns'

/** The user's local calendar date (yyyy-MM-dd). The server checks it is plausibly "today". */
export function todayKey(d: Date = new Date()): string {
  return format(d, 'yyyy-MM-dd')
}
