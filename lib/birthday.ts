const isLeap = (year: number) => new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1

/** The date someone's birthday falls on in a year. Born on 29 February: the 28th when there is no 29th. */
export const birthdayIn = (year: number, monthDay: string) => `${year}-${monthDay === '02-29' && !isLeap(year) ? '02-28' : monthDay}`

/** The birthdays ('MM-DD') celebrated on a date. */
export function birthdaysOn(date: string): string[] {
  const monthDay = date.slice(5)
  return monthDay === '02-28' && !isLeap(Number(date.slice(0, 4))) ? [monthDay, '02-29'] : [monthDay]
}
