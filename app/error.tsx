'use client'

import { useEffect } from 'react'
import { Button } from '@/components/base/buttons/button'
import { FlowerLotusIcon } from '@phosphor-icons/react/dist/ssr'

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <FlowerLotusIcon weight="duotone" className="h-12 w-12 text-fg-brand-primary" />
      <div>
        <h1 className="font-display text-heading">Something went wrong</h1>
        <p className="mt-1 text-body text-muted-foreground">Give it another try.</p>
      </div>
      <Button onPress={reset}>Try again</Button>
    </div>
  )
}
