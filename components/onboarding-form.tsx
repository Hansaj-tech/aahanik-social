'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { ChevronLeft } from '@/components/icons'
import { Input } from '@/components/base/input/input'
import { Button } from '@/components/base/buttons/button'
import { Select } from '@/components/base/select/select'
import { GenderField } from '@/components/gender-field'
import { LockNote } from '@/components/lock-note'
import { KSHETRAS, type Gender } from '@/lib/constants'
import { completeOnboardingAction } from '@/app/actions/onboarding'
import { cn } from '@/lib/utils'

const STEPS = [
  { title: 'Personal info', sub: 'Jai Swaminarayan! Tell us about you.' },
  { title: 'Your Kshetra', sub: 'The group you’ll do Aahanik with.' },
]

/** Sign-up in two short steps. Nothing is saved until the last one; the username comes from the name. */
export function OnboardingForm({ suggestedName }: { suggestedName: string }) {
  const [state, formAction, pending] = useActionState(completeOnboardingAction, undefined)
  const [step, setStep] = useState(0)
  const [back, setBack] = useState(false)
  const [displayName, setDisplayName] = useState(suggestedName)
  const [kshetra, setKshetra] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [gender, setGender] = useState<Gender | null>(null)
  const [timezone, setTimezone] = useState('Asia/Kolkata')
  useEffect(() => setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone), [])
  const heading = useRef<HTMLHeadingElement>(null)

  const ready = [!!displayName.trim() && !!gender && !!birthDate, !!kshetra][step]
  const last = step === STEPS.length - 1

  const go = (to: number) => {
    setBack(to < step)
    setStep(to)
  }
  // A screen reader starts each step at its title. Not on the first one, which is a normal page load.
  const moved = useRef(false)
  useEffect(() => {
    if (moved.current) heading.current?.focus({ preventScroll: true })
    moved.current = true
  }, [step])

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (last && ready) return
        e.preventDefault()
        if (ready) go(step + 1)
      }}
      className="flex flex-1 flex-col"
    >
      {/* Every answer, whichever step is on screen. */}
      {Object.entries({ displayName, gender: gender ?? '', birthDate, kshetra, timezone }).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}

      <div className="flex h-11 items-center gap-2">
        {step > 0 && (
          <button type="button" aria-label="Back" disabled={pending} onClick={() => go(step - 1)} className="-ml-2.5 flex h-11 w-11 shrink-0 items-center justify-center text-ink active:opacity-60">
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}
        <div role="img" aria-label={`Step ${step + 1} of ${STEPS.length}`} className="flex flex-1 gap-1">
          {STEPS.map((s, n) => (
            <span key={s.title} className={cn('h-1 flex-1 rounded-full transition-colors duration-200', n <= step ? 'bg-brand-600' : 'bg-ink/15')} />
          ))}
        </div>
      </div>

      <div key={step} className={cn('pt-8', back ? 'step-back' : step > 0 && 'step-next')}>
        <h1 ref={heading} tabIndex={-1} className="text-display text-ink outline-none">{STEPS[step].title}</h1>
        <p className="mt-2 text-body text-muted-foreground">{STEPS[step].sub}</p>

        <div className="mt-8 flex flex-col gap-6">
          {step === 0 && (
            <>
              <Input label="Name" id="displayName" value={displayName} onChange={setDisplayName} autoComplete="name" maxLength={60} />
              <GenderField value={gender} onChange={setGender} />
              <Input
                label="Birthday"
                id="birthDate"
                type="date"
                value={birthDate}
                onChange={setBirthDate}
                hint="Your Kshetra will see it on the day, so they can wish you."
              />
            </>
          )}
          {step === 1 && (
            <Select
              label="Kshetra"
              placeholder="Select your Kshetra"
              hint={<LockNote>You can change this once every 30 days.</LockNote>}
              selectedKey={kshetra}
              onSelectionChange={(key) => setKshetra(String(key))}
              items={KSHETRAS.map((k) => ({ id: k, label: k }))}
            >
              {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
            </Select>
          )}
        </div>
      </div>

      <div className="mt-auto pt-8">
        {last && state?.error && <p role="alert" className="mb-4 rounded-2xl bg-destructive/10 p-3 text-body text-destructive">{state.error}</p>}
        <Button type="submit" size="lg" className="w-full" isDisabled={pending || !ready}>
          {!last ? 'Next' : pending ? 'Creating your profile…' : 'Create profile'}
        </Button>
      </div>
    </form>
  )
}
