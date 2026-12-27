import type { ActivityGroup } from '@/lib/constants'

const NAME: Record<ActivityGroup, string> = { aarti: 'Aarti', mansi: 'Mansi', vanchan: 'Vanchan', pooja: 'Pooja', other: 'task' }

// "Chesta" and "Pooja" share a group, so name the task itself there.
const taskLabel = (t: { name: string; group: ActivityGroup }) => (t.group === 'pooja' || t.group === 'other' ? t.name : NAME[t.group])

/** The task name `encouragement()` would mention next, so the UI can style it apart from the
 * rest of the sentence. Null when the sentence (e.g. "All done") names no task. */
export function nextTaskLabel(left: { name: string; group: ActivityGroup }[]): string | null {
  return left.length ? taskLabel(left[0]) : null
}

/** One short line for the home card, from what is left to do. `left` is in list order. */
export function encouragement({ left, total, hour, day }: { left: { name: string; group: ActivityGroup }[]; total: number; hour: number; day: 'today' | 'previous' }): string {
  if (!total) return 'Nothing to tick today'
  if (!left.length) return 'All done. Jai Swaminarayan!'
  const done = total - left.length
  const next = taskLabel(left[0])
  if (left.length === 1) return `Just ${next === 'Aarti' ? 'an' : 'one'} ${next} away from 100%`
  if (day === 'previous') return done ? `${left.length} left to fill in` : 'Fill in what you did'
  if (!done) return hour >= 5 && hour < 12 ? `Let’s start the day with ${next}` : hour >= 18 || hour < 5 ? `There’s still time. Begin with ${next}` : `Let’s begin with ${next}`
  if (left.length <= 3) return `Only ${left.length} to go. ${next} is next`
  if (done * 2 === total) return `Halfway there. ${next} is next`
  if (done > total / 2) return `Over halfway. ${next} is next`
  return `Good start. ${next} is next`
}
