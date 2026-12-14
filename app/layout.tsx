import type { Metadata, Viewport } from 'next'
import { DM_Sans, Noto_Sans_Gujarati, Raleway } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { ClerkProvider } from '@clerk/nextjs'
import { Toaster } from '@/components/ui/sonner'
import './globals.css'

// Raleway (heavy) for headings and bold text, DM Sans for everything else.
// Neither has Gujarati glyphs, so Noto Sans Gujarati sits behind both in the
// stack for Chaturmas readings.
const raleway = Raleway({
  subsets: ['latin'],
  weight: ['700', '800', '900'],
  variable: '--font-raleway',
})

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-dm-sans',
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
  // One colour on purpose: the app has a single (light) theme and the status
  // bar should match the kesar header.
  themeColor: '#e2561b',
  width: 'device-width',
  initialScale: 1,
  // Lets env(safe-area-inset-*) work (notch, home indicator); never disable zoom.
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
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
          fontFamily: 'var(--font-dm-sans), var(--font-gujarati), system-ui, sans-serif',
        },
        elements: {
          cardBox: 'shadow-none border border-stone',
          headerTitle: 'font-display text-[22px] font-extrabold',
        },
      }}
    >
      <html lang="en" className={`${raleway.variable} ${dmSans.variable} ${gujarati.variable}`}>
        <body className="font-sans antialiased">
          {children}
          <Toaster position="top-center" />
          {process.env.NODE_ENV === 'production' && <Analytics />}
        </body>
      </html>
    </ClerkProvider>
  )
}
