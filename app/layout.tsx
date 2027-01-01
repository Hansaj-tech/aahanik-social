import type { Metadata, Viewport } from 'next'
import { Inter, Noto_Sans_Gujarati, Reddit_Mono } from 'next/font/google'
import localFont from 'next/font/local'
import { Analytics } from '@vercel/analytics/next'
import { Toaster } from 'sonner'
import { RouteProvider } from '@/providers/router-provider'
import { ThemeScript, ThemeSync } from '@/components/theme-toggle'
import './globals.css'

// Inter for the interface, Haffer for headings. Reddit Mono stays for handles, Kshetra tags
// and tabular numbers. None has Gujarati glyphs, so Noto Sans Gujarati sits behind them in the
// stack for ગુણ and Chaturmas readings.
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

// TRIAL files, for this computer only (not in git). Swap in the licensed ones before any deploy.
const haffer = localFont({
  src: [
    { path: './fonts/Haffer-TRIAL-Regular.otf', weight: '400' },
    { path: './fonts/Haffer-TRIAL-SemiBold.otf', weight: '600' },
    { path: './fonts/Haffer-TRIAL-Bold.otf', weight: '700' },
  ],
  variable: '--font-haffer',
})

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
  // The page background, light and dark — matches whichever the <html> class picks.
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f2f2f7' },
    { media: '(prefers-color-scheme: dark)', color: '#000000' },
  ],
  width: 'device-width',
  initialScale: 1,
  // Lets env(safe-area-inset-*) work (notch, home indicator); never disable zoom.
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${haffer.variable} ${redditMono.variable} ${gujarati.variable}`} suppressHydrationWarning>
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
