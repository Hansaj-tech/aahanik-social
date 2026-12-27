import Image from 'next/image'
import { Carousel } from '@/components/application/carousel/carousel-base'
import { cn } from '@/lib/utils'

/** Ported from the sibling app's components/dashboard/guru-carousel.tsx — same classes
 * (fixed h-36, rounded-2xl, dots in their own row below the image, not overlaid on it),
 * our own Carousel primitive instead of embla (avoids a second carousel dependency), and a
 * plain gradient-only placeholder instead of porting its BAPS-logo fallback — this app
 * only ships a BAPS PNG, not the sibling's own <BapsLogo> SVG component. */
export function GuruStrip({ images }: { images: string[] }) {
  const items = images.length > 0 ? images : ['placeholder']

  if (items[0] === 'placeholder') {
    return (
      <div className="flex h-36 w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600">
        <p className="text-xs font-semibold tracking-wide text-white/90">Jai Swaminarayan</p>
      </div>
    )
  }

  return (
    <Carousel.Root className="relative w-full">
      {/* The rounded clip sits on an inner wrapper, not on Root itself — otherwise it'd
          clip the indicator dots below, which need to render outside it, same as the
          sibling's own separate embla-wrapper-then-dots-row structure. */}
      <div className="h-36 overflow-hidden rounded-2xl">
        <Carousel.Content className="h-full">
          {items.map((src, i) => (
            <Carousel.Item key={src + i} className="h-full">
              <div className="relative h-full w-full bg-muted">
                <Image src={src} alt="" fill className="object-cover" sizes="100vw" priority={i === 0} />
              </div>
            </Carousel.Item>
          ))}
        </Carousel.Content>
      </div>
      {items.length > 1 && (
        <Carousel.IndicatorGroup className="mt-2 flex justify-center gap-1.5">
          {({ index }) => (
            <Carousel.Indicator
              key={index}
              index={index}
              className={({ isSelected }) => cn('h-1.5 rounded-full transition-all', isSelected ? 'w-4 bg-genda' : 'w-1.5 bg-genda-soft')}
            />
          )}
        </Carousel.IndicatorGroup>
      )}
    </Carousel.Root>
  )
}
