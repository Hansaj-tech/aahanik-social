'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Toggle } from '@/components/base/toggle/toggle'
import { subscribePushAction, unsubscribePushAction } from '@/app/actions/push'

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const base64Safe = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64Safe)
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)))
}

export function PushToggle() {
  const [supported, setSupported] = useState(false)
  const [enabled, setEnabled] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return
    setSupported(true)
    navigator.serviceWorker.register('/sw.js').then(async (reg) => {
      const sub = await reg.pushManager.getSubscription()
      setEnabled(!!sub)
    })
  }, [])

  if (!supported) return null

  const toggle = async (on: boolean) => {
    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
    if (on && !vapidKey) {
      toast.error('Notifications aren’t set up yet')
      return
    }
    setBusy(true)
    try {
      const reg = await navigator.serviceWorker.ready
      if (on) {
        if (Notification.permission === 'default') await Notification.requestPermission()
        if (Notification.permission !== 'granted') {
          toast.error('Notifications were blocked')
          return
        }
        const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(vapidKey!) })
        const json = sub.toJSON()
        const res = await subscribePushAction({ endpoint: json.endpoint!, keys: { p256dh: json.keys!.p256dh, auth: json.keys!.auth } })
        if (!res.ok) throw new Error(res.error)
        setEnabled(true)
      } else {
        const sub = await reg.pushManager.getSubscription()
        if (sub) {
          await unsubscribePushAction(sub.endpoint)
          await sub.unsubscribe()
        }
        setEnabled(false)
      }
    } catch {
      toast.error('Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-body font-medium">Notifications</p>
        <p className="text-caption text-muted-foreground">Weekly recap, monthly report, and your reminders</p>
      </div>
      <Toggle size="md" isSelected={enabled} isDisabled={busy} onChange={toggle} />
    </div>
  )
}
