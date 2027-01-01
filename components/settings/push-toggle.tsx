'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { getToken, deleteToken } from 'firebase/messaging'
import { Toggle } from '@/components/base/toggle/toggle'
import { getMessagingInstance } from '@/lib/firebase'
import { subscribePushAction, unsubscribePushAction } from '@/app/actions/push'

/** The whole Notifications card, so nothing at all shows where a browser can't do them. */
export function PushToggle() {
  const [supported, setSupported] = useState(false)
  const [enabled, setEnabled] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    getMessagingInstance().then((m) => {
      if (!m) return // `Notification` may not exist here either
      setSupported(true)
      setEnabled(Notification.permission === 'granted')
    })
  }, [])

  if (!supported) return null

  const toggle = async (on: boolean) => {
    const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY
    if (on && !vapidKey) {
      toast.error('Notifications aren’t set up yet')
      return
    }
    setBusy(true)
    try {
      const messaging = await getMessagingInstance()
      if (!messaging) return
      if (on) {
        if (Notification.permission === 'default') await Notification.requestPermission()
        if (Notification.permission !== 'granted') {
          toast.error('Notifications are blocked. Allow them for Aahanik in your browser settings.')
          return
        }
        const reg = await navigator.serviceWorker.register('/firebase-messaging-sw.js')
        const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: reg })
        const res = await subscribePushAction(token)
        if (!res.ok) throw new Error(res.error)
        setEnabled(true)
      } else {
        const token = await getToken(messaging, { vapidKey })
        await deleteToken(messaging)
        await unsubscribePushAction(token)
        setEnabled(false)
      }
    } catch {
      toast.error('Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="flex items-center justify-between gap-3 rounded-[20px] bg-background p-6 shadow-card">
      <div>
        <p className="text-body font-medium">Notifications</p>
        <p className="text-caption text-muted-foreground">Weekly recap, monthly report, and your reminders</p>
      </div>
      <Toggle size="md" isSelected={enabled} isDisabled={busy} onChange={toggle} />
    </section>
  )
}
