import type { Metadata, Viewport } from 'next'
import { Noto_Sans_Gujarati, Reddit_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { Toaster } from 'sonner'
import { RouteProvider } from '@/providers/router-provider'
import { ThemeScript, ThemeSync } from '@/components/theme-toggle'
import './globals.css'

// The native system UI font for both headings and body — no webfont load, matches how
// the device's own apps look. Reddit Mono stays for handles, Kshetra tags and tabular
// numbers. Neither has Gujarati glyphs, so Noto Sans Gujarati sits behind both in the
// stack for ગુણ and Chaturmas readings.
const redditMono = Reddit_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-reddit-mono',
})

const gujarati = Noto_Sans_Gujarati({
  subsets: ['gujarati'],
  weight: ['400', '500', '600', '700'],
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
  // Luxe Silk (light) / Obsidian (dark) — matches whichever the <html> class picks.
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F8F5F0' },
    { media: '(prefers-color-scheme: dark)', color: '#0A0B0E' },
  ],
  width: 'device-width',
  initialScale: 1,
  // Lets env(safe-area-inset-*) work (notch, home indicator); never disable zoom.
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${redditMono.variable} ${gujarati.variable}`} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="font-sans antialiased">
        <ThemeSync />
        <RouteProvider>{children}</RouteProvider>
        <Toaster position="top-center" toastOptions={{ className: 'font-sans text-body' }} />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
