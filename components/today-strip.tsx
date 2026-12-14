import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { ProgressRing } from '@/components/progress-ring'

/** Today's main-task progress at a glance, at the top of the feed. */
export function TodayStrip({ done }: { done: boolean[] }) {
  const count = done.filter(Boolean).length
  const all = count === done.length && done.length > 0
  return (
    <Link href="/" className="flex items-center gap-3 border-b border-hairline px-4 py-3 transition-colors hover:bg-surface">
      <ProgressRing value={done.length ? count / done.length : 0} size={44} stroke={5} track="var(--surface)">
        <span className="text-[12px] font-semibold tabular-nums">{count}</span>
      </ProgressRing>
      <div className="min-w-0 flex-1">
        <p className="font-display text-[16px] font-extrabold leading-tight">
          {all ? 'Today’s Aahanik is complete' : count === 0 ? 'Start today’s Aahanik' : `${count} of ${done.length} done today`}
        </p>
        <p className="text-[13px] text-muted-foreground">{all ? 'Add some Bonus Rajipo' : `${done.length - count} left to finish`}</p>
      </div>
      <ChevronRight className="h-5 w-5 text-muted-foreground" />
    </Link>
  )
}
