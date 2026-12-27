import { ReturnKeeper } from '@/components/records/return'
import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import localFont from 'next/font/local'
import './globals.css'
import { SiteNav } from '@/components/site-nav'
import { SITE, SITE_NAME } from '@/lib/site.mjs'

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
// SIL Open Font License, kept in app/fonts so no outside request is needed. Used on the all-time lists.
const condensed = localFont({ src: [{ path: './fonts/barlow-condensed-latin-500-normal.woff2', weight: '500' }, { path: './fonts/barlow-condensed-latin-600-normal.woff2', weight: '600' }, { path: './fonts/barlow-condensed-latin-700-normal.woff2', weight: '700' }], preload: false, variable: '--font-condensed' })
// The accented letters (Dončić, Jokić), as a second family that fills in what the first lacks.
const condensedExt = localFont({ src: [{ path: './fonts/barlow-condensed-latin-ext-500-normal.woff2', weight: '500' }, { path: './fonts/barlow-condensed-latin-ext-600-normal.woff2', weight: '600' }, { path: './fonts/barlow-condensed-latin-ext-700-normal.woff2', weight: '700' }], preload: false, variable: '--font-condensed-ext' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  // './' is the page's own path, so every page names itself on the official domain, without filters in the address.
  alternates: { canonical: './' },
  title: SITE_NAME,
  description:
    'A Basketball Omnia (ABO): Everything Basketball. Beyond the Numbers. Explore 30 NBA championship rosters, salaries, inflation-adjusted payrolls, team revenue, operating income, franchise valuations and an interactive team P&L simulator.',
  applicationName: 'A Basketball Omnia',
  // No title or description here: each page shares its own.
  openGraph: { type: 'website', siteName: SITE_NAME, url: './', locale: 'en_US' },
  twitter: { card: 'summary_large_image' },
  icons: { icon: { url: '/icon.svg', type: 'image/svg+xml' } },
}

/** Tells Google the name to print above the site's results. */
const WEBSITE = JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, alternateName: ['A Basketball Omnia', 'ABO'], url: `${SITE}/` })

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
    <html lang="en" className={`dark ${geistSans.variable} ${geistMono.variable} ${condensed.variable} ${condensedExt.variable}`}>
      <body className="antialiased">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: WEBSITE }} />
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-slate-950">
          Skip to content
        </a>
        <div className="flex min-h-dvh flex-col">
          <SiteNav />
          <div id="main" className="flex-1">{children}</div>
          <ReturnKeeper />
          <footer className="border-t border-white/10">
            <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-slate-400 md:flex-row md:justify-between md:px-8">
              <p>
                <span className="font-medium text-slate-200">A Basketball Omnia (ABO)</span> · Built by Arafat Norman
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
