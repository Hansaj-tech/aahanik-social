'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { saveConfigAction } from '@/app/actions/admin'
import type { AppConfigData } from '@/db/schema'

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
  })
  const bind = (k: keyof typeof f) => ({
    id: `cfg-${k}`,
    value: f[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value })),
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
        <h2 className="text-[24px] font-extrabold">Home screen content</h2>
        <p className="mt-1 text-muted-foreground">What everyone sees above and beside their tasks.</p>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-[18px] font-extrabold">This week’s Vanchan</legend>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cfg-vachnamrut">Vachnamrut reading</Label>
          <Textarea {...bind('vachnamrut')} rows={2} placeholder="e.g. Gadhada Pratham 1 to 5" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cfg-vachnamrutLink">Vachnamrut link</Label>
          <Input {...bind('vachnamrutLink')} placeholder="https://" className="h-11" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cfg-swaminiVato">Swamini Vato reading</Label>
          <Textarea {...bind('swaminiVato')} rows={2} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cfg-swaminiVatoLink">Swamini Vato link</Label>
          <Input {...bind('swaminiVatoLink')} placeholder="https://" className="h-11" />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-[18px] font-extrabold">Quote and motivations</legend>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cfg-dailyQuote">Quote (shown when there are no motivations)</Label>
          <Textarea {...bind('dailyQuote')} rows={2} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cfg-motivations">Motivations, one per line (they take turns)</Label>
          <Textarea {...bind('motivations')} rows={4} />
        </div>
        <div className="flex flex-col gap-1.5 sm:w-56">
          <Label htmlFor="cfg-motivationHours">Hours before the next one</Label>
          <Input {...bind('motivationHours')} type="number" min={1} max={168} className="h-11" />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-[18px] font-extrabold">Guru image and badges</legend>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cfg-guruImages">Image links, one per line (the first is shown next to the greeting)</Label>
          <Textarea {...bind('guruImages')} rows={3} placeholder="https://" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cfg-achievementStages">Badge milestones in Rajipo, comma separated</Label>
          <Input {...bind('achievementStages')} className="h-11" />
        </div>
      </fieldset>

      <Button type="submit" disabled={pending} className="h-11 self-start rounded-full px-6">
        {pending ? 'Saving…' : 'Save home screen'}
      </Button>
    </form>
  )
}
