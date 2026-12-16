'use client'

import { useActionState, useEffect, useState } from 'react'
import { AtSign } from '@/components/icons'
import { Input } from '@/components/base/input/input'
import { Button } from '@/components/base/buttons/button'
import { Select } from '@/components/base/select/select'
import { KSHETRAS, USERNAME_RE } from '@/lib/constants'
import { checkUsernameAction, completeOnboardingAction } from '@/app/actions/onboarding'

export function OnboardingForm({ suggestedUsername, suggestedName }: { suggestedUsername: string; suggestedName: string }) {
  const [state, formAction, pending] = useActionState(completeOnboardingAction, undefined)
  const [username, setUsername] = useState(suggestedUsername)
  const [kshetra, setKshetra] = useState('')
  const [timezone, setTimezone] = useState('Asia/Kolkata')
  useEffect(() => setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone), [])
  const [availability, setAvailability] = useState<{ available: boolean; error?: string } | null>(null)

  useEffect(() => {
    const value = username.trim().toLowerCase()
    if (!USERNAME_RE.test(value)) {
      setAvailability(value ? { available: false, error: 'Use 3–20 lowercase letters, numbers or _' } : null)
      return
    }
    setAvailability(null)
    let cancelled = false
    const t = setTimeout(() => {
      checkUsernameAction(value).then((res) => {
        if (!cancelled) setAvailability(res)
      })
    }, 350)
    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [username])

  const missing = [availability?.available !== true && 'a free username', !kshetra && 'your Kshetra'].filter(Boolean)

  return (
        <form action={formAction} className="flex flex-col gap-6">
          <Input
            label="Username"
            id="username"
            name="username"
            icon={AtSign}
            value={username}
            onChange={(v) => setUsername(v.toLowerCase())}
            autoComplete="off"
            maxLength={20}
            isRequired
            isInvalid={availability?.available === false}
            hint={
              availability?.error ??
              (availability?.available === false
                ? 'That username is taken'
                : availability?.available
                  ? 'This username is free'
                  : 'Friends use this to find you and write about you.')
            }
          />

          <Input label="Name" id="displayName" name="displayName" defaultValue={suggestedName} maxLength={60} isRequired />

          <input type="hidden" name="kshetra" value={kshetra} />
          <input type="hidden" name="timezone" value={timezone} />
          <Select
            label="Kshetra"
            placeholder="Select your Kshetra"
            selectedKey={kshetra}
            onSelectionChange={(key) => setKshetra(String(key))}
            items={[...KSHETRAS.map((k) => ({ id: k, label: k }))]}
          >
            {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
          </Select>

          {state?.error && <p className="rounded-2xl bg-destructive/10 p-3 text-body text-destructive">{state.error}</p>}

          <Button type="submit" className="h-12 rounded-full text-body font-medium" isDisabled={pending || !kshetra || availability?.available !== true}>
            {pending ? 'Creating your profile…' : 'Create profile'}</Button>
          {missing.length > 0 && <p className="-mt-3 text-center text-caption text-muted-foreground">Still needed: {missing.join(', ')}</p>}
        </form>
  )
}
