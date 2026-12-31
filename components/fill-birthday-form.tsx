'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Input } from '@/components/base/input/input'
import { Button } from '@/components/base/buttons/button'
import { fillBirthdayAction } from '@/app/actions/profile'

export function FillBirthdayForm() {
  const router = useRouter()
  const [birthDate, setBirthDate] = useState('')
  const [pending, startTransition] = useTransition()

  const submit = () => {
    if (!birthDate) return
    startTransition(async () => {
      const res = await fillBirthdayAction({ birthDate })
      if (res.ok) router.replace('/feed')
      else toast.error(res.error)
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <Input label="Birthday" id="birthDate" name="birthDate" type="date" value={birthDate} onChange={setBirthDate} isRequired />
      <Button className="h-12 rounded-full text-body font-medium" isDisabled={pending || !birthDate} onPress={submit}>
        {pending ? 'Saving…' : 'Save'}
      </Button>
    </div>
  )
}
