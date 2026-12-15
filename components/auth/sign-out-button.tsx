'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { signOut } from 'firebase/auth'
import { auth } from '@/lib/firebase'
import { LogOut } from '@/components/icons'

export function SignOutButton() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function handleClick() {
    startTransition(async () => {
      await fetch('/api/auth/session', { method: 'DELETE' })
      await signOut(auth).catch(() => {})
      router.push('/sign-in')
      router.refresh()
    })
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      className="flex h-12 w-full items-center gap-3 rounded-2xl px-3 text-left text-body font-medium text-ink transition-[background-color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.98] active:bg-surface disabled:opacity-60"
    >
      <LogOut className="h-[18px] w-[18px]" />
      {pending ? 'Signing out…' : 'Sign out'}
    </button>
  )
}
