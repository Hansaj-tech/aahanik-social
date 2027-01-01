'use client'

import { useEffect, useState } from 'react'
import { motion, MotionConfig } from 'framer-motion'
import { getChaturmasDayNumber, pick, type ChaturmasSeasonConfig, type ChaturmasText, type Lang } from '@/lib/chaturmas'
import { useReading, useChaturmasProgress } from '@/lib/chaturmas-hooks'
import { chaturmasStrings } from '@/lib/chaturmas-i18n'
import { Select } from '@/components/base/select/select'
import { ReadingView } from './reading-view'
import { LanguageToggle } from './language-toggle'
import { SeasonProgress } from './season-progress'
import { DayPicker } from './day-picker'
import { MarkAsReadButton } from './mark-as-read-button'
import { FeedbackForm } from './feedback-form'

const LANG_STORAGE_KEY = 'chaturmas-lang'

export function ChaturmasApp({ config, texts }: { config: ChaturmasSeasonConfig | null; texts: ChaturmasText[] }) {
  const [lang, setLang] = useState<Lang>('en')
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null)
  const [selectedDay, setSelectedDay] = useState<number | null>(null)

  const currentDay = config ? getChaturmasDayNumber(new Date(), config) : null

  useEffect(() => {
    const stored = window.localStorage.getItem(LANG_STORAGE_KEY)
    if (stored === 'en' || stored === 'gu') setLang(stored)
  }, [])

  useEffect(() => {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang)
  }, [lang])

  useEffect(() => {
    if (!selectedTextId && texts.length > 0) setSelectedTextId(texts[0].id)
  }, [texts, selectedTextId])

  useEffect(() => {
    if (selectedDay === null && currentDay) setSelectedDay(currentDay)
  }, [currentDay, selectedDay])

  const selectedText = texts.find((t) => t.id === selectedTextId) ?? null
  const { reading, loading: readingLoading } = useReading(selectedTextId, selectedDay)
  const { completedDays, refresh } = useChaturmasProgress(selectedTextId)

  const t = chaturmasStrings[lang]

  if (!config || texts.length === 0) {
    return <p className="py-12 text-center text-muted-foreground">{t.comingSoon}</p>
  }

  const seasonHasNotStarted = new Date() < config.startDate

  return (
    <>
        <MotionConfig reducedMotion="user">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="mb-4 flex items-start justify-between gap-3"
        >
          <div>
            <h1 className="text-display font-display">{t.title}</h1>
            <p className="mt-1 text-muted-foreground">{t.subtitle}</p>
          </div>
          <LanguageToggle value={lang} onChange={setLang} />
        </motion.div>
        </MotionConfig>

        <div className="mb-4">
          <SeasonProgress currentDay={currentDay} totalDays={config.totalDays} label={t.seasonProgress} dayLabel={t.day} inactiveLabel={t.notActive} />
        </div>

        {!currentDay ? (
          <section className="overflow-hidden rounded-[24px] bg-background shadow-card">
            <div className="px-6 py-8 text-center text-muted-foreground">
              {seasonHasNotStarted ? t.notStarted : t.seasonOver}
            </div>
          </section>
        ) : (
          <>
            <div className="mb-4 flex flex-col gap-2">
              <Select
                aria-label={t.book}
                selectedKey={selectedTextId ?? ''}
                onSelectionChange={(key) => setSelectedTextId(String(key))}
                items={texts.map((x) => ({ id: x.id, label: pick({ en: x.name, gu: x.nameGu }, lang) }))}
              >
                {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
              </Select>
              <DayPicker selectedDay={selectedDay ?? currentDay} maxDay={currentDay} onSelectDay={setSelectedDay} strings={t} />
            </div>

            {readingLoading ? (
              <section className="overflow-hidden rounded-[24px] bg-background shadow-card">
                <div className="px-6 py-12 text-center text-muted-foreground">{t.loading}</div>
              </section>
            ) : reading ? (
              <ReadingView
                reading={reading}
                lang={lang}
                strings={t}
                footer={
                  selectedText &&
                  selectedDay && (
                    <MarkAsReadButton
                      day={selectedDay}
                      textId={selectedText.id}
                      isRead={completedDays.includes(selectedDay)}
                      strings={t}
                      onMarked={refresh}
                    />
                  )
                }
              />
            ) : (
              <section className="overflow-hidden rounded-[24px] bg-background shadow-card">
                <div className="px-6 py-12 text-center text-muted-foreground">{t.comingSoon}</div>
              </section>
            )}

            <div className="mt-6">
              <FeedbackForm day={selectedDay} strings={t} />
            </div>
          </>
        )}
    </>
  )
}
