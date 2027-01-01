'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Input } from '@/components/base/input/input'
import { TextArea } from '@/components/base/textarea/textarea'
import { Button } from '@/components/base/buttons/button'
import { AtSign } from '@/components/icons'
import { Select } from '@/components/base/select/select'
import { GenderField } from '@/components/gender-field'
import { updateProfileAction } from '@/app/actions/profile'
import { callAction } from '@/lib/call-action'
import { KSHETRAS, type Gender, type Kshetra } from '@/lib/constants'

interface Props {
  initial: { username: string; displayName: string; bio: string | null; kshetra: string; birthDate: string | null; gender: Gender | null }
}

export function ProfileForm({ initial }: Props) {
  const router = useRouter()
  const [username, setUsername] = useState(initial.username)
  const [displayName, setDisplayName] = useState(initial.displayName)
  const [bio, setBio] = useState(initial.bio ?? '')
  const [kshetra, setKshetra] = useState(initial.kshetra)
  const [birthDate, setBirthDate] = useState(initial.birthDate ?? '')
  const [gender, setGender] = useState(initial.gender)
  const [saving, startSave] = useTransition()

  const save = () => {
    if (!gender) return
    startSave(async () => {
      const res = await callAction(updateProfileAction({ username, displayName, bio, kshetra: kshetra as Kshetra, birthDate, gender }))
      if (res.ok) {
        toast.success('Changes saved')
        router.replace(`/u/${res.data.username}`)
      } else toast.error(res.error)
    })
  }

  return (
    <form
      className="flex max-w-md flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
    >
        <Input label="Username" id="username" icon={AtSign} value={username} onChange={(v) => setUsername(v.toLowerCase())} maxLength={20} />
        <Input label="Name" id="name" value={displayName} onChange={(v) => setDisplayName(v)} maxLength={60} />
        <TextArea label="Bio" id="bio" value={bio} onChange={(v) => setBio(v)} maxLength={280} rows={3} placeholder="A line about you" />
        <GenderField value={gender} onChange={setGender} />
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
        <Button type="submit" isDisabled={saving || !birthDate || !gender} className="h-11 self-start rounded-full px-6">
          {saving ? 'Saving…' : 'Save changes'}</Button>
    </form>
  )
}
