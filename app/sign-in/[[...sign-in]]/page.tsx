import { SignIn } from '@clerk/nextjs'

/** Just the Google sign-in box: no email form, divider or footer links. */
export default function SignInPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface px-4 py-10">
      <SignIn
        appearance={{
          elements: {
            dividerRow: { display: 'none' },
            form: { display: 'none' },
            footer: { display: 'none' },
          },
        }}
      />
    </main>
  )
}
