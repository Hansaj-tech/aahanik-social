'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Input } from '@/components/base/input/input'
import { Button } from '@/components/base/buttons/button'
import { GenderField } from '@/components/gender-field'
import { fillDetailsAction } from '@/app/actions/profile'
import { callAction } from '@/lib/call-action'
import type { Gender } from '@/lib/constants'

/** What an older member wasn't asked at sign-up. Only the missing ones are shown. */
export function FillDetailsForm({ ask }: { ask: { gender: boolean; birthDate: boolean } }) {
  const router = useRouter()
  const [gender, setGender] = useState<Gender | null>(null)
  const [birthDate, setBirthDate] = useState('')
  const [pending, startTransition] = useTransition()

  const submit = () =>
    startTransition(async () => {
      const res = await callAction(fillDetailsAction({ gender: gender ?? undefined, birthDate: birthDate || undefined }))
      if (res.ok) router.replace('/')
      else toast.error(res.error)
    })

  return (
    <div className="flex flex-col gap-6">
      {ask.gender && <GenderField value={gender} onChange={setGender} />}
      {ask.birthDate && (
        <Input
          label="Birthday"
          id="birthDate"
          name="birthDate"
          type="date"
          value={birthDate}
          onChange={setBirthDate}
          isRequired
          hint="Your Kshetra will see it on the day, so they can wish you."
        />
      )}
      <Button size="lg" isDisabled={pending || (ask.gender && !gender) || (ask.birthDate && !birthDate)} onPress={submit}>
        {pending ? 'Saving…' : 'Save'}
      </Button>
    </div>
  )
}
