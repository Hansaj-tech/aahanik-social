'use client'

import Image from 'next/image'
import { cn } from '@/lib/utils'
import { Carousel } from '@/components/application/carousel/carousel-base'
import { QuoteIcon } from '@/components/icons'

interface GuruBannerProps {
  images: string[]
  /** The quote or rotating motivation to show as a caption. Omit to show the images alone. */
  quote: string | null
  /** Skip this banner's own card/border/margin — for stacking inside a parent card
   * (today-view.tsx puts this above the stat tiles in one shared card, matching the
   * sibling app's single StatsCard). Default renders its own standalone card. */
  bare?: boolean
}

/**
 * A quiet banner above the main Rajipo card: admin-set guru images and a
 * quote/motivation line. Not a second focal element — no arrows, no stats,
 * just an image strip (swipe to see more) and a caption, or just the caption
 * alone when there are no images. Renders nothing when neither is set.
 */
export function GuruBanner({ images, quote, bare = false }: GuruBannerProps) {
  if (images.length === 0 && !quote) return null

  if (images.length === 0) {
    return (
      <div className={cn('flex flex-col gap-1 bg-brand-700 p-5 text-white', bare ? 'rounded-t-[24px]' : 'mb-3 rounded-[24px] border border-transparent shadow-card')}>
        <p className="text-caption font-semibold uppercase tracking-widest text-white">Daily Inspiration</p>
        <p className="font-display text-body font-semibold text-white">{quote}</p>
      </div>
    )
  }

  return (
    <div className={cn('overflow-hidden bg-background', bare ? 'rounded-t-[24px]' : 'mb-3 rounded-[24px] border border-hairline shadow-card')}>
      {images.length > 0 && (
        // A fixed aspect ratio on the carousel itself (not just each slide) gives every
        // descendant a real height to size against, so the dot indicators can't drift off
        // the image and overlap the quote below it.
        <Carousel.Root className="aspect-[1600/435] w-full">
          <Carousel.Content className="h-full">
            {images.map((src, i) => (
              <Carousel.Item key={src + i} className="h-full">
                <div className="relative h-full w-full bg-muted">
                  <Image src={src} alt="" fill className="object-cover" sizes="100vw" priority={i === 0} />
                </div>
              </Carousel.Item>
            ))}
          </Carousel.Content>
          {images.length > 1 && (
            <Carousel.IndicatorGroup className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
              {({ index }) => (
                <Carousel.Indicator
                  key={index}
                  index={index}
                  className={({ isSelected }) =>
                    cn('pointer-events-auto h-1.5 rounded-full transition-[width,background-color]', isSelected ? 'w-4 bg-white' : 'w-1.5 bg-white/50')
                  }
                />
              )}
            </Carousel.IndicatorGroup>
          )}
        </Carousel.Root>
      )}
      {quote && (
        <p className="flex items-start gap-2 border-t border-hairline px-4 py-3 text-caption italic text-brand-700">
          <QuoteIcon aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600/60" />
          <span>{quote}</span>
        </p>
      )}
    </div>
  )
}
