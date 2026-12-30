'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/base/buttons/button'
import { Input } from '@/components/base/input/input'
import { TextArea } from '@/components/base/textarea/textarea'
import { saveConfigAction, updateGunHashtagsAction } from '@/app/actions/admin'
import { swaminiVatoLink, vachnamrutLink } from '@/lib/vanchan-links'
import type { AppConfigData } from '@/db'

export function ContentEditor({ config }: { config: AppConfigData }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [hashtagsPending, startHashtags] = useTransition()
  const [hashtagsText, setHashtagsText] = useState((config.gunHashtags ?? []).map((h) => `#${h}`).join('\n'))
  const v = config.vanchan ?? {}
  const [f, setF] = useState({
    dailyQuote: config.dailyQuote ?? '',
    motivations: (config.motivations ?? []).join('\n'),
    motivationHours: String(config.motivationHours ?? 24),
    guruImages: (config.guruImages ?? []).join('\n'),
    vachnamrut: v.vachnamrut ?? '',
    vachnamrutNo: v.vachnamrutNo ? String(v.vachnamrutNo) : '',
    swaminiVato: v.swaminiVato ?? '',
    vatoPrakaran: v.vatoPrakaran ? String(v.vatoPrakaran) : '',
    vatoBeg: v.vatoBeg ? String(v.vatoBeg) : '',
    vatoIncrement: String(v.vatoIncrement ?? 5),
    achievementStages: (config.achievementStages ?? []).join(', '),
    perfectDayBonus: String(config.perfectDayBonus ?? 0),
  })
  const bind = (k: keyof typeof f) => ({
    id: `cfg-${k}`,
    value: f[k],
    onChange: (v: string) => setF((x) => ({ ...x, [k]: v })),
  })

  const vachno = Number(f.vachnamrutNo)
  const vachnamrutPreview = f.vachnamrutNo && Number.isInteger(vachno) && vachno > 0 ? vachnamrutLink(vachno) : null
  const prakaran = Number(f.vatoPrakaran)
  const beg = Number(f.vatoBeg)
  const increment = Number(f.vatoIncrement) || 5
  const swaminiVatoPreview =
    f.vatoPrakaran && f.vatoBeg && Number.isInteger(prakaran) && Number.isInteger(beg) && prakaran > 0 && beg > 0
      ? swaminiVatoLink(prakaran, beg, increment)
      : null

  const save = () =>
    start(async () => {
      const res = await saveConfigAction(f)
      if (res.ok) {
        toast.success('Home screen updated')
        router.refresh()
      } else toast.error(res.error)
    })

  const saveHashtags = () =>
    startHashtags(async () => {
      const res = await updateGunHashtagsAction(hashtagsText)
      if (res.ok) {
        toast.success('Hashtags updated')
        router.refresh()
      } else toast.error(res.error)
    })

  return (
    <div className="flex flex-col gap-5">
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
        <div className="sm:w-40">
          <Input label="Vachnamrut no." {...bind('vachnamrutNo')} type="number" placeholder="e.g. 72" />
        </div>
        {vachnamrutPreview && <p className="truncate text-caption text-muted-foreground">Link: {vachnamrutPreview}</p>}

        <TextArea label="Swamini Vato reading" {...bind('swaminiVato')} rows={2} />
        <div className="flex flex-wrap gap-3">
          <div className="w-28">
            <Input label="Prakaran" {...bind('vatoPrakaran')} type="number" placeholder="e.g. 1" />
          </div>
          <div className="w-28">
            <Input label="Start no." {...bind('vatoBeg')} type="number" placeholder="e.g. 61" />
          </div>
          <div className="w-28">
            <Input label="Increment" {...bind('vatoIncrement')} type="number" />
          </div>
        </div>
        {swaminiVatoPreview && <p className="truncate text-caption text-muted-foreground">Link: {swaminiVatoPreview}</p>}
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

      <div className="flex flex-col gap-3 rounded-[20px] bg-background p-5 shadow-card">
        <div>
          <h2 className="text-heading font-display">ગુણ hashtags</h2>
          <p className="mt-1 text-muted-foreground">
            Preset tags someone can attach to a ગુણ when writing it — not a freeform tag, just these. Leave it empty to turn the option off.
          </p>
        </div>
        <TextArea
          label="One per line (the # is optional)"
          value={hashtagsText}
          onChange={setHashtagsText}
          rows={4}
          placeholder={'#kindness\n#seva'}
        />
        <Button isDisabled={hashtagsPending} onPress={saveHashtags} className="h-11 self-start rounded-full px-6">
          {hashtagsPending ? 'Saving…' : 'Save hashtags'}
        </Button>
      </div>
    </div>
  )
}
