import { cn } from '@/lib/utils'

/** A large yellow mark right beside the first or last word. It takes no width, so only the words are
 * centred, and no height, so it does not push the lines apart. */
const Mark = ({ children, className }: { children: string; className: string }) => (
  <span aria-hidden className={cn('inline-flex w-0 select-none align-[-0.3em] text-[calc(34*var(--pt))] leading-[0] text-[#ffb800]', className)}>
    {children}
  </span>
)

/** The day's quote, centred under the guru picture in the same card. The space at the sides is where
 * the marks hang. "Daily Inspiration" mirrors the sibling app's daily-quote.tsx label above its quote. */
export function DailyQuoteCard({ quote }: { quote: string | null }) {
  if (!quote) return null
  return (
    <div className="px-5 pb-1 pt-3 text-center">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-tint">Daily Inspiration</p>
      <blockquote className="mt-1 text-balance font-sans text-body italic leading-relaxed text-tint">
        <Mark className="-translate-x-1 justify-end">“</Mark>
        {quote}
        <Mark className="translate-x-1">”</Mark>
      </blockquote>
    </div>
  )
}
