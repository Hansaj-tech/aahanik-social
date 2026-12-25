'use client'

import { useEffect, useState } from 'react'
import { Download, X } from '@/components/icons'
import { Button } from '@/components/base/buttons/button'

const DISMISSED_KEY = 'install-prompt-dismissed'

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function isStandalone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
}

/** Android/Chrome's native install banner, deferred and re-triggered from our own button —
 * shown only once the browser actually offers it, and never again once dismissed or installed. */
export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)

  useEffect(() => {
    if (isStandalone() || window.localStorage.getItem(DISMISSED_KEY)) return
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setDeferred(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    const onInstalled = () => setDeferred(null)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (!deferred) return null

  const dismiss = () => {
    window.localStorage.setItem(DISMISSED_KEY, '1')
    setDeferred(null)
  }

  const install = async () => {
    await deferred.prompt()
    await deferred.userChoice
    // Whether they accepted or canceled the native dialog, don't ask again —
    // a deferred prompt is one-shot anyway, and re-nagging after a decline is worse.
    window.localStorage.setItem(DISMISSED_KEY, '1')
    setDeferred(null)
  }

  return (
    <div className="mx-4 mt-3 flex items-center gap-3 rounded-2xl bg-background px-4 py-3 shadow-card">
      <Download aria-hidden className="h-5 w-5 shrink-0 text-brand-700" />
      <p className="min-w-0 flex-1 text-body">Install Aahanik for quicker access</p>
      <Button color="secondary" size="sm" onPress={install}>Install</Button>
      <Button color="tertiary" size="sm" className="-mr-1" onPress={dismiss} aria-label="Dismiss" iconLeading={X} />
    </div>
  )
}
