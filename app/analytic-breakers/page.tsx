import { DataStamp } from '@/components/data/data-stamp'
import type { Metadata } from 'next'
import { PlayerHistory } from '@/components/breakers/player-history'
import { PROFILES } from '@/lib/breakers/data'
import { AnalyticBreakers } from '@/components/breakers/analytic-breakers'

export const metadata: Metadata = {
  title: 'The Analytic Breakers | A Basketball Omnia',
  description: 'Cinematic player banners, verified historic achievements and career eras for the NBA players who broke the numbers.',
}

export default function AnalyticBreakersPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-6">
        <p className="text-sm font-medium text-[var(--team-accent)]">A Basketball Omnia · Signature series</p>
        <h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">The Analytic Breakers</h1>
        <p className="mt-3 max-w-3xl text-slate-300">The players who broke the numbers: cinematic banners, the verified feats behind every headline, and their careers era by era.</p>
      </header>
      <DataStamp ids={['breakers']} className="mb-6" />
      <AnalyticBreakers history={Object.fromEntries(PROFILES.map((p) => [p.player.slug, <PlayerHistory key={p.player.slug} profile={p} />]))} stats={Object.fromEntries(PROFILES.map((p) => [p.player.slug, p.seasons]))} />
    </main>
  )
}
