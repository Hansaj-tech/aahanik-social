/** Ported from the sibling app's components/dashboard/daily-quote.tsx — same classes
 * (literal orange-500→amber-500, not our genda token, and the sibling's literal sizes),
 * just the already-resolved `quote` string instead of its client-side motivation rotation
 * (today-view.tsx resolves that server-side the same way it already did for GuruBanner). */
export function DailyQuoteCard({ quote }: { quote: string | null }) {
  if (!quote) return null
  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-orange-500 to-amber-500 px-5 py-5">
      <span aria-hidden className="pointer-events-none absolute -left-1 -top-2 select-none font-serif text-8xl leading-none text-white/10">
        “
      </span>
      <p className="relative mb-2 text-xs font-semibold uppercase tracking-widest text-white/70">Daily Inspiration</p>
      <p className="relative text-sm font-medium leading-relaxed text-white">“{quote}”</p>
    </div>
  )
}
