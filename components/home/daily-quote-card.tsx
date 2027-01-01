import { Instrument_Serif } from 'next/font/google'
import { cn } from '@/lib/utils'

// For the quote only, so it is loaded here and not in the root layout.
const instrumentSerif = Instrument_Serif({ subsets: ['latin'], weight: '400', variable: '--font-instrument-serif' })

/** A large yellow mark right beside the first or last word. It takes no width, so only the words are
 * centred, and no height, so it does not push the lines apart. */
const Mark = ({ children, className }: { children: string; className: string }) => (
  <span aria-hidden className={cn('inline-flex w-0 select-none align-[-0.3em] text-[calc(34*var(--pt))] leading-[0] text-[#ffb800]', className)}>
    {children}
  </span>
)

/** The day's quote, centred under the guru picture in the same card. The space at the sides is where
 * the marks hang. */
export function DailyQuoteCard({ quote }: { quote: string | null }) {
  if (!quote) return null
  return (
    <blockquote className={cn(instrumentSerif.variable, 'text-balance px-5 pb-1 pt-3 text-center font-[family-name:var(--font-instrument-serif),var(--font-gujarati),serif] text-body leading-relaxed text-ink')}>
      <Mark className="-translate-x-1 justify-end">“</Mark>
      {quote}
      <Mark className="translate-x-1">”</Mark>
    </blockquote>
  )
}
