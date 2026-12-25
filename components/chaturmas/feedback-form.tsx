'use client'

import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { feedbackAction } from '@/app/actions/chaturmas'
import { TextArea } from '@/components/base/textarea/textarea'
import { Button } from '@/components/base/buttons/button'
import type { ChaturmasStrings } from '@/lib/chaturmas-i18n'

const feedbackSchema = z.object({
  note: z.string().trim().min(1, 'Say a little more').max(280, 'Keep it under 280 characters'),
})

type FeedbackValues = z.infer<typeof feedbackSchema>

interface FeedbackFormProps {
  day: number | null
  strings: ChaturmasStrings
}

export function FeedbackForm({ day, strings }: FeedbackFormProps) {
  const [submitting, setSubmitting] = useState(false)
  const form = useForm<FeedbackValues>({
    resolver: zodResolver(feedbackSchema),
    defaultValues: { note: '' },
  })

  const onSubmit = async (values: FeedbackValues) => {
    if (!day) return
    setSubmitting(true)
    const res = await feedbackAction({ day, note: values.note })
    setSubmitting(false)
    if (res.ok) {
      form.reset()
      toast.success(strings.feedbackThanks)
    } else toast.error(res.error)
  }

  return (
    <section className="overflow-hidden rounded-[24px] bg-background shadow-card">
      <header className="flex flex-col gap-1 px-6 pt-6">
        <h2 className="font-display text-heading">{strings.feedbackPrompt}</h2>
      </header>
      <div className="px-6 py-6">
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-3">
          <Controller
            control={form.control}
            name="note"
            render={({ field, fieldState }) => (
              <TextArea
                aria-label={strings.feedbackPrompt}
                placeholder={strings.feedbackPrompt}
                maxLength={280}
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                isInvalid={fieldState.invalid}
                hint={fieldState.error?.message}
              />
            )}
          />
          <Button type="submit" color="secondary" isDisabled={submitting || !day} className="self-end">
            {submitting ? '…' : strings.feedbackSubmit}
          </Button>
        </form>
      </div>
    </section>
  )
}
