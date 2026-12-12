'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { todayKey } from '@/lib/date'
import { getChaturmasDayNumber, type ChaturmasSeasonConfig, type ChaturmasText, type Lang } from '@/lib/chaturmas'
import { useReading, useChaturmasProgress } from '@/lib/chaturmas-hooks'
import { chaturmasStrings } from '@/lib/chaturmas-i18n'
import { TextTabs } from './text-tabs'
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

  const [dateKey] = useState(() => todayKey())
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
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{t.title} 🙏</h1>
            <p className="mt-1 text-muted-foreground">{t.subtitle}</p>
          </div>
          <LanguageToggle value={lang} onChange={setLang} />
        </motion.div>

        <Card className="mb-6">
          <CardContent className="py-4">
            <SeasonProgress currentDay={currentDay} totalDays={config.totalDays} label={t.seasonProgress} />
          </CardContent>
        </Card>

        {!currentDay ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              {seasonHasNotStarted ? t.notStarted : t.seasonOver}
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="mb-4">
              <TextTabs texts={texts} value={selectedTextId ?? ''} onChange={setSelectedTextId} lang={lang} />
            </div>

            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <DayPicker selectedDay={selectedDay ?? currentDay} maxDay={currentDay} onSelectDay={setSelectedDay} />
              {selectedText && selectedDay && (
                <MarkAsReadButton
                  dateKey={dateKey}
                  day={selectedDay}
                  textId={selectedText.id}
                  isRead={completedDays.includes(selectedDay)}
                  strings={t}
                  onMarked={refresh}
                />
              )}
            </div>

            {readingLoading ? (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">Loading...</CardContent>
              </Card>
            ) : reading ? (
              <ReadingView reading={reading} lang={lang} strings={t} />
            ) : (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">{t.comingSoon}</CardContent>
              </Card>
            )}

            <div className="mt-6">
              <FeedbackForm day={selectedDay} dateKey={dateKey} strings={t} />
            </div>
          </>
        )}
    </>
  )
}
