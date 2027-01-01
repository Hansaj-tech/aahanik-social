'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Input } from '@/components/base/input/input'
import { Button } from '@/components/base/buttons/button'
import { AtSign } from '@/components/icons'
import { LockNote } from '@/components/lock-note'
import { Select } from '@/components/base/select/select'
import { updateProfileAction } from '@/app/actions/profile'
import { callAction } from '@/lib/call-action'
import { KSHETRAS, type Kshetra } from '@/lib/constants'

interface Props {
  initial: { username: string; displayName: string; kshetra: string; birthDate: string | null }
}

export function ProfileForm({ initial }: Props) {
  const router = useRouter()
  const [displayName, setDisplayName] = useState(initial.displayName)
  const [kshetra, setKshetra] = useState(initial.kshetra)
  const [birthDate, setBirthDate] = useState(initial.birthDate ?? '')
  const [saving, startSave] = useTransition()

  const save = () =>
    startSave(async () => {
      const res = await callAction(updateProfileAction({ displayName, kshetra: kshetra as Kshetra, birthDate }))
      if (res.ok) {
        toast.success('Changes saved')
        router.replace(`/u/${initial.username}`)
      } else toast.error(res.error)
    })

  return (
    <form
      className="flex max-w-md flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
    >
        <Input label="Username" id="username" icon={AtSign} value={initial.username} isReadOnly wrapperClassName="bg-surface-elevated shadow-none" inputClassName="text-muted-foreground" hint={<LockNote>You can’t change this.</LockNote>} />
        <Input label="Name" id="name" value={displayName} onChange={(v) => setDisplayName(v)} maxLength={60} />
        <Input
          label="Birthday"
          id="birthDate"
          type="date"
          value={birthDate}
          onChange={setBirthDate}
          hint="Your Kshetra will see it on the day, so they can wish you."
        />
        <Select
          label="Kshetra"
          selectedKey={kshetra}
          onSelectionChange={(key) => setKshetra(String(key))}
          items={[...KSHETRAS.map((k) => ({ id: k, label: k }))]}
        >
          {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
        </Select>
        <Button type="submit" isDisabled={saving || !birthDate} className="h-11 self-start rounded-full px-6">
          {saving ? 'Saving…' : 'Save changes'}</Button>
    </form>
  )
}
