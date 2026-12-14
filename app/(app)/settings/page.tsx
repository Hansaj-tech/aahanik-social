import Link from 'next/link'
import { SignOutButton } from '@clerk/nextjs'
import { ChevronLeft, LogOut } from 'lucide-react'
import { requireUserPage } from '@/lib/dal/session'
import { ProfileForm } from '@/components/profile-form'

export default async function SettingsPage() {
  const me = await requireUserPage()
  return (
    <>
      <Link
        href={`/u/${me.username}`}
        className="flex h-12 items-center gap-1 border-b border-hairline px-3 text-[15px] text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="h-5 w-5" />
        Profile
      </Link>
      <div className="flex flex-col gap-6 px-4 py-6">
        <h1 className="text-[28px] font-extrabold">Edit profile</h1>
        <section className="rounded-[24px] bg-white p-5 shadow-[0_1px_2px_rgba(31,25,21,0.05)]">
          <ProfileForm initial={{ username: me.username, displayName: me.displayName, bio: me.bio, kshetra: me.kshetra }} />
        </section>
        <section className="rounded-[24px] bg-white p-2 shadow-[0_1px_2px_rgba(31,25,21,0.05)]">
          <h2 className="sr-only">Account</h2>
          <SignOutButton redirectUrl="/sign-in">
            <button className="flex h-12 w-full items-center gap-3 rounded-[18px] px-3 text-left text-[15px] font-medium text-kumkum transition-[background-color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.98] active:bg-surface">
              <LogOut className="h-[18px] w-[18px]" />
              Sign out
            </button>
          </SignOutButton>
        </section>
      </div>
    </>
  )
}
