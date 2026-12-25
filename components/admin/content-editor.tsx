'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/base/buttons/button'
import { Input } from '@/components/base/input/input'
import { TextArea } from '@/components/base/textarea/textarea'
import { saveConfigAction } from '@/app/actions/admin'
import type { AppConfigData } from '@/db'

export function ContentEditor({ config }: { config: AppConfigData }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const v = config.vanchan ?? {}
  const [f, setF] = useState({
    dailyQuote: config.dailyQuote ?? '',
    motivations: (config.motivations ?? []).join('\n'),
    motivationHours: String(config.motivationHours ?? 24),
    guruImages: (config.guruImages ?? []).join('\n'),
    vachnamrut: v.vachnamrut ?? '',
    vachnamrutLink: v.vachnamrutLink ?? '',
    swaminiVato: v.swaminiVato ?? '',
    swaminiVatoLink: v.swaminiVatoLink ?? '',
    achievementStages: (config.achievementStages ?? []).join(', '),
    perfectDayBonus: String(config.perfectDayBonus ?? 0),
  })
  const bind = (k: keyof typeof f) => ({
    id: `cfg-${k}`,
    value: f[k],
    onChange: (v: string) => setF((x) => ({ ...x, [k]: v })),
  })

  const save = () =>
    start(async () => {
      const res = await saveConfigAction(f)
      if (res.ok) {
        toast.success('Home screen updated')
        router.refresh()
      } else toast.error(res.error)
    })

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
    >
      <div>
        <h2 className="text-heading font-display">Home screen content</h2>
        <p className="mt-1 text-muted-foreground">What everyone sees above and beside their tasks.</p>
      </div>

      <fieldset className="flex flex-col gap-3 rounded-[20px] bg-background p-5 shadow-card">
        <legend className="mb-1 text-heading font-display">This week’s Vanchan</legend>
        <TextArea label="Vachnamrut reading" {...bind('vachnamrut')} rows={2} placeholder="e.g. Gadhada Pratham 1 to 5" />
        <Input label="Vachnamrut link" {...bind('vachnamrutLink')} placeholder="https://" />
        <TextArea label="Swamini Vato reading" {...bind('swaminiVato')} rows={2} />
        <Input label="Swamini Vato link" {...bind('swaminiVatoLink')} placeholder="https://" />
      </fieldset>

      <fieldset className="flex flex-col gap-3 rounded-[20px] bg-background p-5 shadow-card">
        <legend className="mb-1 text-heading font-display">Quote and motivations</legend>
        <TextArea label="Quote (shown when there are no motivations)" {...bind('dailyQuote')} rows={2} />
        <TextArea label="Motivations, one per line (they take turns)" {...bind('motivations')} rows={4} />
        <div className="sm:w-56"><Input label="Hours before the next one" {...bind('motivationHours')} type="number" /></div>
      </fieldset>

      <fieldset className="flex flex-col gap-3 rounded-[20px] bg-background p-5 shadow-card">
        <legend className="mb-1 text-heading font-display">Guru image and badges</legend>
        <TextArea label="Image links, one per line (the first is shown next to the greeting)" {...bind('guruImages')} rows={3} placeholder="https://" />
        <Input label="Badge milestones in Rajipo, comma separated" {...bind('achievementStages')} />
      </fieldset>

      <fieldset className="flex flex-col gap-3 rounded-[20px] bg-background p-5 shadow-card">
        <legend className="mb-1 text-heading font-display">Scoring</legend>
        <div className="sm:w-56">
          <Input label="Perfect-day bonus Rajipo" {...bind('perfectDayBonus')} type="number" />
        </div>
        <p className="text-caption text-muted-foreground">Extra Rajipo awarded once a day, on top of each task's own points, when every active main task is ticked.</p>
      </fieldset>

      <Button type="submit" isDisabled={pending} className="h-11 self-start rounded-full px-6">
        {pending ? 'Saving…' : 'Save home screen'}</Button>
    </form>
  )
}
