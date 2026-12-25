'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { saveReadingAction } from '@/app/actions/chaturmas'
import { Select } from '@/components/base/select/select'
import { Input } from '@/components/base/input/input'
import { TextArea } from '@/components/base/textarea/textarea'
import { Button } from '@/components/base/buttons/button'
import type { ChaturmasText } from '@/lib/chaturmas'
import { useReading } from '@/lib/chaturmas-hooks'

const emptyForm = {
  unitLabelEn: '',
  unitLabelGu: '',
  originalEn: '',
  originalGu: '',
  keyTeachingEn: '',
  keyTeachingGu: '',
  memorablePassageEn: '',
  memorablePassageGu: '',
  storyTitleEn: '',
  storyTitleGu: '',
  storySummaryEn: '',
  storySummaryGu: '',
  storyImageUrl: '/placeholder.svg',
}

type FormState = typeof emptyForm

export function ContentEditor({ texts }: { texts: ChaturmasText[] }) {
  const [textId, setTextId] = useState('')
  const [day, setDay] = useState(1)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [saving, setSaving] = useState(false)
  const { reading } = useReading(textId || null, day || null)

  useEffect(() => {
    if (!textId && texts.length > 0) setTextId(texts[0].id)
  }, [texts, textId])

  useEffect(() => {
    if (reading) {
      setForm({
        unitLabelEn: reading.unitLabel.en,
        unitLabelGu: reading.unitLabel.gu,
        originalEn: reading.original.en,
        originalGu: reading.original.gu,
        keyTeachingEn: reading.keyTeaching.en,
        keyTeachingGu: reading.keyTeaching.gu,
        memorablePassageEn: reading.memorablePassage.en,
        memorablePassageGu: reading.memorablePassage.gu,
        storyTitleEn: reading.storyCard.title.en,
        storyTitleGu: reading.storyCard.title.gu,
        storySummaryEn: reading.storyCard.summary.en,
        storySummaryGu: reading.storyCard.summary.gu,
        storyImageUrl: reading.storyCard.imageUrl,
      })
    } else {
      setForm(emptyForm)
    }
  }, [reading])

  const update = (key: keyof FormState) => (v: string) => {
    setForm((prev) => ({ ...prev, [key]: v }))
  }

  const handleSave = async () => {
    if (!textId || !day) return
    setSaving(true)
    const res = await saveReadingAction({
      day,
      textId,
      unitLabel: { en: form.unitLabelEn, gu: form.unitLabelGu },
      original: { en: form.originalEn, gu: form.originalGu },
      keyTeaching: { en: form.keyTeachingEn, gu: form.keyTeachingGu },
      memorablePassage: { en: form.memorablePassageEn, gu: form.memorablePassageGu },
      storyCard: {
        title: { en: form.storyTitleEn, gu: form.storyTitleGu },
        summary: { en: form.storySummaryEn, gu: form.storySummaryGu },
        imageUrl: form.storyImageUrl || '/placeholder.svg',
      },
    })
    setSaving(false)
    if (res.ok) toast.success('Saved')
    else toast.error(res.error)
  }

  return (
    <section className="overflow-hidden rounded-[24px] bg-background shadow-card">
      <header className="flex flex-col gap-1 px-6 pt-6">
        <h2 className="font-display text-heading">Edit Daily Reading</h2>
        <p className="text-body text-muted-foreground">Choose a text and day, then fill in English and Gujarati content.</p>
      </header>
      <div className="px-6 py-6 flex flex-col gap-4">
        <div className="flex gap-4">
          <div className="flex flex-1 flex-col gap-2">
            <Select
              label="Text"
              selectedKey={textId}
              onSelectionChange={(key) => setTextId(String(key))}
              items={[...texts.map((t) => ({ id: t.id, label: t.name }))]}
            >
              {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
            </Select>
          </div>
          <div className="flex w-32 flex-col gap-2">
            <Input label="Day" type="number" value={String(day)} onChange={(v) => setDay(Number(v) || 1)} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input placeholder="Unit label (EN)" value={form.unitLabelEn} onChange={update('unitLabelEn')} />
          <Input placeholder="Unit label (GU)" value={form.unitLabelGu} onChange={update('unitLabelGu')} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextArea placeholder="Original text (EN)" value={form.originalEn} onChange={update('originalEn')} rows={6} />
          <TextArea placeholder="Original text (GU)" value={form.originalGu} onChange={update('originalGu')} rows={6} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextArea placeholder="Key teaching (EN)" value={form.keyTeachingEn} onChange={update('keyTeachingEn')} rows={3} />
          <TextArea placeholder="Key teaching (GU)" value={form.keyTeachingGu} onChange={update('keyTeachingGu')} rows={3} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextArea
            placeholder="Memorable passage (EN)"
            value={form.memorablePassageEn}
            onChange={update('memorablePassageEn')}
            rows={2} />
          <TextArea
            placeholder="Memorable passage (GU)"
            value={form.memorablePassageGu}
            onChange={update('memorablePassageGu')}
            rows={2} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input placeholder="Story title (EN)" value={form.storyTitleEn} onChange={update('storyTitleEn')} />
          <Input placeholder="Story title (GU)" value={form.storyTitleGu} onChange={update('storyTitleGu')} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextArea placeholder="Story summary (EN)" value={form.storySummaryEn} onChange={update('storySummaryEn')} rows={3} />
          <TextArea placeholder="Story summary (GU)" value={form.storySummaryGu} onChange={update('storySummaryGu')} rows={3} />
        </div>
        <Input placeholder="Story image URL" value={form.storyImageUrl} onChange={update('storyImageUrl')} />

        <Button onPress={handleSave} isDisabled={saving || !textId} className="self-end">
          {saving ? 'Saving...' : 'Save Reading'}</Button>
      </div>
    </section>
  )
}
