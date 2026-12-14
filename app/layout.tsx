import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import { SiteNav } from '@/components/site-nav'

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: 'Champonomics | Arafat Analytics',
  description:
    'Champonomics by Arafat Analytics: The Finances Behind Every NBA Champion. Explore 30 NBA championship rosters, salaries, inflation-adjusted payrolls, team revenue, operating income, franchise valuations and an interactive team P&L simulator.',
  applicationName: 'Arafat Analytics',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#006bb6',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`dark ${geistSans.variable} ${geistMono.variable}`}>
      <body className="antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-slate-950">
          Skip to content
        </a>
        <div className="flex min-h-dvh flex-col">
          <SiteNav />
          <div id="main" className="flex-1">{children}</div>
          <footer className="border-t border-white/10">
            <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-slate-400 md:flex-row md:justify-between md:px-8">
              <p>
                <span className="font-medium text-slate-200">Champonomics</span> by Arafat Analytics · Built by Arafat Norman
              </p>
              <p>
                Data: Basketball-Reference, HoopsHype, Spotrac, Forbes, BLS CPI-U and linked reports. Forbes figures are
                estimates, not audited statements. Educational project; not affiliated with the NBA or any team.{' '}
                <a href="/methodology" className="underline underline-offset-4">Methodology</a>
              </p>
            </div>
          </footer>
        </div>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
