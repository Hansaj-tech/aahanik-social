import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { Mala } from '@/components/mala'

/** Today's main-task progress at a glance, at the top of the feed. */
export function TodayStrip({ done }: { done: boolean[] }) {
  const count = done.filter(Boolean).length
  const all = count === done.length && done.length > 0
  return (
    <Link href="/" className="flex items-center gap-4 border-b border-stone px-4 py-3 hover:bg-muted/60">
      <Mala done={done} size={52} />
      <div className="min-w-0 flex-1">
        <p className="font-display text-[18px] font-extrabold leading-tight">
          {all ? 'Today’s Aahanik is complete' : count === 0 ? 'Start today’s Aahanik' : `${count} of ${done.length} done today`}
        </p>
        <p className="text-[14px] text-muted-foreground">{all ? 'Add some Bonus Rajipo' : `Finish the remaining ${done.length - count}`}</p>
      </div>
      <ChevronRight className="h-5 w-5 text-muted-foreground" />
    </Link>
  )
}
