'use client'

import Image from 'next/image'
import { cn } from '@/lib/utils'
import { Carousel } from '@/components/application/carousel/carousel-base'

interface GuruBannerProps {
  images: string[]
  /** The quote or rotating motivation to show as a caption. Omit to show the images alone. */
  quote: string | null
}

/**
 * A quiet banner above the main Rajipo card: admin-set guru images and a
 * quote/motivation line. Not a second focal element — no arrows, no stats,
 * just an image strip (swipe to see more) and a caption, or just the caption
 * alone when there are no images. Renders nothing when neither is set.
 */
export function GuruBanner({ images, quote }: GuruBannerProps) {
  if (images.length === 0 && !quote) return null

  return (
    <div className="mb-3 overflow-hidden rounded-2xl bg-surface">
      {images.length > 0 && (
        <Carousel.Root>
          <Carousel.Content>
            {images.map((src, i) => (
              <Carousel.Item key={src + i}>
                <div className="relative h-32 w-full bg-muted">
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
      {quote && <p className="px-4 py-3 text-caption text-muted-foreground">{quote}</p>}
    </div>
  )
}
