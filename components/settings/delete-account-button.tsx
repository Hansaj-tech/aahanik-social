'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { signOut } from 'firebase/auth'
import { toast } from 'sonner'
import { auth } from '@/lib/firebase'
import { Trash } from '@/components/icons'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { deleteAccountAction } from '@/app/actions/profile'

export function DeleteAccountButton() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, start] = useTransition()

  const confirm = () => {
    start(async () => {
      const res = await deleteAccountAction()
      if (!res.ok) {
        toast.error(res.error)
        return
      }
      await fetch('/api/auth/session', { method: 'DELETE' })
      await signOut(auth).catch(() => {})
      router.push('/sign-in')
      router.refresh()
    })
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-12 w-full items-center gap-3 rounded-2xl px-3 text-left text-body font-medium text-destructive transition-[background-color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.98] active:bg-surface"
      >
        <Trash className="h-[18px] w-[18px]" />
        Delete account
      </button>
      <ConfirmDialog
        isOpen={open}
        title="Delete your account?"
        body="Your profile and all your activity history are permanently deleted, and your username is freed up. Any ગુણ you wrote or received stays visible to others, just without your name attached. This can't be undone."
        confirmLabel="Delete account"
        pending={pending}
        onConfirm={confirm}
        onCancel={() => setOpen(false)}
      />
    </>
  )
}
