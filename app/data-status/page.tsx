import type { Metadata } from 'next'
import { DataQuality } from '@/components/data/data-quality'
import { DataStatus } from '@/components/data/data-status'

export const metadata: Metadata = {
  title: 'Data Status | A Basketball Omnia',
  description: 'Which parts of A Basketball Omnia are live, delayed, estimated, historical or unavailable, with a daily data check, sources, coverage and update history.',
}

export default function DataStatusPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-6">
        <p className="text-sm font-medium text-[var(--team-accent)]">A Basketball Omnia · Data</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-5xl">Data status</h1>
        <p className="mt-3 max-w-3xl text-slate-300">What is live, what is not, and what still needs attention.</p>
      </header>
      <div className="flex flex-col gap-6">
        <DataQuality />
        <DataStatus />
      </div>
    </main>
  )
}
