'use client'

import { chip } from '@/components/segmented'
import { Tab, TabList, TabPanel, Tabs } from '@/components/application/tabs/tabs'
import { StoryCardCarousel } from './story-card-carousel'
import { pick, type ChaturmasReading, type Lang } from '@/lib/chaturmas'
import type { ChaturmasStrings } from '@/lib/chaturmas-i18n'

interface ReadingViewProps {
  reading: ChaturmasReading
  lang: Lang
  strings: ChaturmasStrings
  /** Shown after the text, e.g. Mark as read. */
  footer?: React.ReactNode
}

export function ReadingView({ reading, lang, strings, footer }: ReadingViewProps) {
  return (
    <section className="overflow-hidden rounded-[24px] bg-background shadow-card">
      <header className="flex flex-col gap-1 px-4 pt-4">
        <h2 className="font-display text-heading">{pick(reading.unitLabel, lang)}</h2>
        <p className="text-body text-muted-foreground">{strings.day} {reading.day}</p>
      </header>
      <div className="p-4">
        <Tabs defaultSelectedKey="original">
          <TabList aria-label={strings.viewOriginal} className="scrollbar-hide -mx-4 mb-4 gap-2 overflow-x-auto px-4 py-0.5">
            <Tab id="original" label={strings.viewOriginal} className={({ isSelected }) => chip(isSelected)} />
            <Tab id="story" label={strings.viewStoryCards} className={({ isSelected }) => chip(isSelected)} />
            <Tab id="teaching" label={strings.viewKeyTeaching} className={({ isSelected }) => chip(isSelected)} />
            <Tab id="memorable" label={strings.viewMemorable} className={({ isSelected }) => chip(isSelected)} />
          </TabList>

          <TabPanel id="original">
            <p className="whitespace-pre-line leading-relaxed text-foreground">{pick(reading.original, lang)}</p>
          </TabPanel>

          <TabPanel id="story">
            <StoryCardCarousel reading={reading} lang={lang} strings={strings} />
          </TabPanel>

          <TabPanel id="teaching">
            <p className="whitespace-pre-line leading-relaxed text-foreground">{pick(reading.keyTeaching, lang)}</p>
          </TabPanel>

          <TabPanel id="memorable">
            <blockquote className="border-l-4 border-ink pl-4 italic text-foreground">
              {pick(reading.memorablePassage, lang)}
            </blockquote>
          </TabPanel>
        </Tabs>
        {footer && <div className="mt-6 flex">{footer}</div>}
      </div>
    </section>
  )
}
