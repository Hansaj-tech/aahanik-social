import { Flame, Gem, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'

function Chip({ icon, value, label, tone }: { icon: React.ReactNode; value: string; label: string; tone: string }) {
  return (
    <div className={cn('flex min-w-0 flex-1 items-center gap-1.5 rounded-2xl border-2 border-b-4 bg-white px-2.5 py-2', tone)}>
      {icon}
      <div className="min-w-0 leading-tight">
        <p className="truncate font-display text-[19px] font-extrabold tabular-nums text-foreground">{value}</p>
        <p className="truncate text-[12px] text-muted-foreground">{label}</p>
      </div>
    </div>
  )
}

export function StatChips({ streak, rajipo, today }: { streak: number; rajipo: number; today: number }) {
  return (
    <div className="flex gap-2">
      <Chip
        tone="border-[#f3d9a8]"
        icon={<Flame className={cn('h-6 w-6 shrink-0', streak > 0 ? 'fill-genda text-[#e8900c]' : 'text-stone')} />}
        value={String(streak)}
        label="streak"
      />
      <Chip tone="border-[#f5c9b4]" icon={<Gem className="h-6 w-6 shrink-0 fill-kesar/15 text-kesar" />} value={rajipo.toLocaleString('en-IN')} label="Rajipo" />
      <Chip tone="border-stone" icon={<Plus className="h-6 w-6 shrink-0 text-kumkum" strokeWidth={3} />} value={String(today)} label="today" />
    </div>
  )
}
