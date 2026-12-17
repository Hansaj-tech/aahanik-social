import type { Metadata, Viewport } from 'next'
import { Instrument_Sans, Noto_Sans_Gujarati, Spline_Sans_Mono, Wix_Madefor_Display } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { Toaster } from 'sonner'
import { RouteProvider } from '@/providers/router-provider'
import './globals.css'

// Wix Madefor Display (headings, bold text), Instrument Sans for everything else,
// Spline Sans Mono for tabular/technical labels. None have Gujarati glyphs, so
// Noto Sans Gujarati sits behind all three in the stack for ગુણ and Chaturmas readings.
const wixMadefor = Wix_Madefor_Display({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-wix-madefor',
})

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-instrument-sans',
})

const splineMono = Spline_Sans_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-spline-mono',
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
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Aahanik',
  },
}

export const viewport: Viewport = {
  // One colour on purpose: the app has a single (light) theme and a warm cream header.
  themeColor: '#fff3e0',
  width: 'device-width',
  initialScale: 1,
  // Lets env(safe-area-inset-*) work (notch, home indicator); never disable zoom.
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${wixMadefor.variable} ${instrumentSans.variable} ${splineMono.variable} ${gujarati.variable}`}>
      <body className="font-sans antialiased">
        <RouteProvider>{children}</RouteProvider>
        <Toaster position="top-center" toastOptions={{ className: 'font-sans text-body' }} />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
