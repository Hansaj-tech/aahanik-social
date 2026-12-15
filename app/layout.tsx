import type { Metadata, Viewport } from 'next'
import { Noto_Sans_Gujarati, PT_Sans, Roboto } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { ClerkProvider } from '@clerk/nextjs'
import { Toaster } from 'sonner'
import { RouteProvider } from '@/providers/router-provider'
import './globals.css'

// PT Sans (bold) for headings and bold text, Roboto for everything else.
// Neither has Gujarati glyphs, so Noto Sans Gujarati sits behind both in the
// stack for ગુણ and Chaturmas readings.
const ptSans = PT_Sans({
  subsets: ['latin'],
  weight: ['700'],
  variable: '--font-pt-sans',
})

const roboto = Roboto({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-roboto',
})

const gujarati = Noto_Sans_Gujarati({
  subsets: ['gujarati'],
  weight: ['400', '600'],
  variable: '--font-gujarati',
  // Large, and only some screens use it: the browser fetches it when Gujarati text appears.
  preload: false,
})

export const metadata: Metadata = {
  title: 'Aahanik — Daily sadhana & ગુણ',
  description: 'Track your daily Aahanik, and share the good qualities (ગુણ) you notice in your friends.',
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
  // One colour on purpose: the app has a single (light) theme and a white header.
  themeColor: '#ffffff',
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
          colorPrimary: '#b91c1c',
          colorForeground: '#1c1c1e',
          colorMutedForeground: '#636366',
          colorBackground: '#ffffff',
          borderRadius: '0.875rem',
          fontFamily: 'var(--font-roboto), var(--font-gujarati), system-ui, sans-serif',
        },
        elements: {
          cardBox: 'shadow-none border border-hairline',
          headerTitle: 'font-display text-heading',
        },
      }}
    >
      <html lang="en" className={`${ptSans.variable} ${roboto.variable} ${gujarati.variable}`}>
        <body className="font-sans antialiased">
          <RouteProvider>{children}</RouteProvider>
          <Toaster position="top-center" toastOptions={{ className: 'font-sans text-body' }} />
          {process.env.NODE_ENV === 'production' && <Analytics />}
        </body>
      </html>
    </ClerkProvider>
  )
}
