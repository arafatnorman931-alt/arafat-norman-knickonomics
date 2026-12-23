import type { Metadata } from 'next'
import { Ask } from '@/components/ask/ask'

export const metadata: Metadata = { title: 'Ask ABO | A Basketball Omnia', description: 'Ask a basketball question in plain English and get a calculated answer: statistics, salaries, comparisons, champions, awards and what-ifs.' }
export default function Page() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-6"><p className="text-sm font-medium text-[var(--team-accent)]">A Basketball Omnia</p><h1 className="mt-2 text-balance text-4xl font-bold tracking-tight md:text-6xl">Ask ABO</h1><p className="mt-3 text-slate-300 md:text-lg">Discover basketball beyond the numbers.</p></header>
      <Ask />
    </main>
  )
}
