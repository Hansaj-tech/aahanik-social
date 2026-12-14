import type { Metadata, Viewport } from 'next'
import { DM_Sans, Inter, Noto_Sans_Gujarati } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { ClerkProvider } from '@clerk/nextjs'
import { Toaster } from '@/components/ui/sonner'
import './globals.css'

// DM Sans for headings, Inter for text. Neither has Gujarati glyphs, so
// Noto Sans Gujarati sits behind both in the stack for Chaturmas readings.
const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-dm-sans',
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})

const gujarati = Noto_Sans_Gujarati({
  subsets: ['gujarati'],
  weight: ['400', '600'],
  variable: '--font-gujarati',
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
          fontFamily: 'var(--font-inter), var(--font-gujarati), system-ui, sans-serif',
        },
        elements: {
          cardBox: 'shadow-none border border-stone',
          headerTitle: 'font-display text-[22px] font-bold tracking-tight',
        },
      }}
    >
      <html lang="en" className={`${dmSans.variable} ${inter.variable} ${gujarati.variable}`}>
        <body className="font-sans antialiased">
          {children}
          <Toaster position="top-center" />
          {process.env.NODE_ENV === 'production' && <Analytics />}
        </body>
      </html>
    </ClerkProvider>
  )
}
