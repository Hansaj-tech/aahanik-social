'use client'

import Image from 'next/image'
import { ChevronLeft, ChevronRight } from '@/components/icons'
import { Carousel } from '@/components/application/carousel/carousel-base'
import { cn } from '@/lib/utils'
import { pick, type ChaturmasReading, type Lang } from '@/lib/chaturmas'
import type { ChaturmasStrings } from '@/lib/chaturmas-i18n'

interface StoryCardCarouselProps {
  reading: ChaturmasReading
  lang: Lang
  strings: ChaturmasStrings
}

const isPlaceholder = (url: string) => !url || url.endsWith('/placeholder.svg')

export function StoryCardCarousel({ reading, lang, strings }: StoryCardCarouselProps) {
  const slides = [
    {
      title: pick(reading.storyCard.title, lang),
      body: pick(reading.storyCard.summary, lang),
      image: isPlaceholder(reading.storyCard.imageUrl) ? null : reading.storyCard.imageUrl,
    },
    {
      title: strings.reflection,
      body: pick(reading.keyTeaching, lang),
      image: null,
    },
  ]

  const arrow =
    'flex h-11 w-11 items-center justify-center rounded-full bg-background text-ink shadow-card ring-1 ring-hairline transition-opacity disabled:opacity-40'

  return (
    <Carousel.Root>
      <Carousel.Content className="gap-4">
        {slides.map((slide, i) => (
          <Carousel.Item key={i} className="basis-full">
            <section className="overflow-hidden rounded-2xl bg-surface">
              {slide.image && (
                <div className="relative h-48 w-full bg-muted">
                  <Image src={slide.image} alt={slide.title} fill className="object-cover" />
                </div>
              )}
              <div className="px-6 pb-6 pt-4">
                <h3 className="mb-2 text-heading text-foreground">{slide.title}</h3>
                <p className="text-body leading-relaxed text-muted-foreground">{slide.body}</p>
              </div>
            </section>
          </Carousel.Item>
        ))}
      </Carousel.Content>
      <div className="mt-4 flex items-center justify-between">
        <Carousel.PrevTrigger className={arrow}>
          <ChevronLeft className="h-5 w-5" />
        </Carousel.PrevTrigger>
        <Carousel.IndicatorGroup className="flex gap-2">
          {({ index }) => (
            <Carousel.Indicator
              key={index}
              index={index}
              className={({ isSelected }) => cn('h-2 rounded-full transition-[width,background-color]', isSelected ? 'w-6 bg-brand-700' : 'w-2 bg-hairline')}
            />
          )}
        </Carousel.IndicatorGroup>
        <Carousel.NextTrigger className={arrow}>
          <ChevronRight className="h-5 w-5" />
        </Carousel.NextTrigger>
      </div>
    </Carousel.Root>
  )
}
