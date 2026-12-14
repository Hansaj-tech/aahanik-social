'use client'

import { useActionState, useEffect, useState } from 'react'
import { Check, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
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
    const t = setTimeout(() => checkUsernameAction(value).then(setAvailability), 350)
    return () => clearTimeout(t)
  }, [username])

  return (
        <form action={formAction} className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <Label htmlFor="username">Username</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">@</span>
              <Input
                id="username"
                name="username"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                autoComplete="off"
                autoCapitalize="none"
                maxLength={20}
                className="h-12 pl-7 pr-9 text-[16px]"
                required
              />
              {availability && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2">
                  {availability.available ? <Check className="h-4 w-4 text-green-600" /> : <X className="h-4 w-4 text-destructive" />}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {availability?.error ?? (availability?.available === false ? 'That username is taken' : 'Friends use this to find you and write about you.')}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="displayName">Name</Label>
            <Input id="displayName" name="displayName" defaultValue={suggestedName} maxLength={60} required className="h-12 text-[16px]" />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="kshetra">Kshetra</Label>
            <input type="hidden" name="kshetra" value={kshetra} />
            <input type="hidden" name="timezone" value={timezone} />
            <Select value={kshetra} onValueChange={setKshetra}>
              <SelectTrigger id="kshetra" className="h-12 text-[16px]">
                <SelectValue placeholder="Select your Kshetra" />
              </SelectTrigger>
              <SelectContent>
                {KSHETRAS.map((k) => (
                  <SelectItem key={k} value={k}>
                    {k}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {state?.error && <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{state.error}</p>}

          <Button type="submit" className="h-12 rounded-full text-[16px] font-semibold" disabled={pending || !kshetra || availability?.available !== true}>
            {pending ? 'Creating your profile…' : 'Create profile'}
          </Button>
        </form>
  )
}
