import Image from 'next/image'
import { SignIn } from '@clerk/nextjs'

export default function SignInPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 right-0 h-96 w-96 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -bottom-40 left-0 h-96 w-96 rounded-full bg-accent/20 blur-3xl" />
      </div>
      <div className="relative z-10 flex w-full max-w-md flex-col items-center">
        <div className="mb-8 text-center">
          <Image src="/baps-logo.png" alt="BAPS Swaminarayan logo" width={88} height={88} className="mx-auto mb-5 object-contain" priority />
          <h1 className="text-4xl font-bold tracking-tight text-foreground">Aahanik</h1>
          <p className="mt-2 text-muted-foreground">Track your daily Aahanik · share the Gun you see in others</p>
        </div>
        <SignIn />
      </div>
    </div>
  )
}
