import type { Metadata, Viewport } from 'next'
import { Baloo_Bhai_2, Hind_Vadodara } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { ClerkProvider } from '@clerk/nextjs'
import { Toaster } from '@/components/ui/sonner'
import './globals.css'

// Both families cover Gujarati as well as Latin.
const baloo = Baloo_Bhai_2({
  subsets: ['latin', 'gujarati'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-baloo',
})

const hind = Hind_Vadodara({
  subsets: ['latin', 'gujarati'],
  weight: ['400', '500', '600'],
  variable: '--font-hind',
})

export const metadata: Metadata = {
  title: 'Aahanik — Daily sadhana & Gun',
  description: 'Track your daily Aahanik, and share the good qualities (Gun) you notice in your friends.',
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  themeColor: '#e2561b',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <ClerkProvider
      signInUrl="/sign-in"
      signUpUrl="/sign-in"
      signInFallbackRedirectUrl="/"
      signUpFallbackRedirectUrl="/onboarding"
      localization={{
        signIn: { start: { title: 'Sign in to Aahanik', subtitle: 'Use your Google account to continue' } },
        signUp: { start: { title: 'Join Aahanik', subtitle: 'Use your Google account to continue' } },
      }}
      appearance={{
        variables: {
          colorPrimary: '#e2561b',
          colorForeground: '#2b1712',
          colorMutedForeground: '#74625b',
          colorBackground: '#ffffff',
          borderRadius: '0.875rem',
          fontFamily: 'var(--font-hind), system-ui, sans-serif',
        },
        elements: {
          cardBox: 'shadow-none border border-stone',
          headerTitle: 'font-display text-[24px] font-bold',
        },
      }}
    >
      <html lang="en" className={`${baloo.variable} ${hind.variable}`}>
        <body className="font-sans antialiased">
          {children}
          <Toaster position="top-center" />
          {process.env.NODE_ENV === 'production' && <Analytics />}
        </body>
      </html>
    </ClerkProvider>
  )
}
