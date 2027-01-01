/** A title on the page, over a flat card of divided task rows — "Today's Aahanik" or "Bonus Rajipo".
 * What a task earns is said once under the title, instead of on every row. */
export function TaskListCard({ title, points, action, children }: { title: string; points: number[]; action?: React.ReactNode; children: React.ReactNode }) {
  const [least, most] = [Math.min(...points), Math.max(...points)]
  return (
    <section className="pt-2">
      <header className="flex items-start justify-between gap-3 pb-3">
        <div className="min-w-0">
          <h3 className="text-title font-bold text-ink">{title}</h3>
          {points.length > 0 && (
            <p className="text-caption text-muted-foreground">
              {least === most ? `+${most}` : `+${least} to +${most}`} Rajipo each
            </p>
          )}
        </div>
        {action}
      </header>
      <ul className="divide-y divide-divider overflow-hidden rounded-2xl border border-hairline bg-background shadow-card">{children}</ul>
    </section>
  )
}
