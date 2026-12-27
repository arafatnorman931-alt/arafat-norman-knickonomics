import type { Metadata } from 'next'
import { NewsCenter } from '@/components/news/news-center'
import { pastOf } from '@/lib/news/history'
import { STORIES } from '@/lib/news/store'

export const metadata: Metadata = { title: 'News Center | A Basketball Omnia', description: 'NBA news labeled official, reported or rumor, with links to every original source.' }

export default function NewsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-6">
        <p className="text-sm font-medium text-[var(--team-accent)]">A Basketball Omnia · News</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-5xl">ABO News Center</h1>
        <p className="mt-3 max-w-3xl text-slate-300">What is official, what is reported and what is only a rumor.</p>
      </header>
      <NewsCenter past={Object.fromEntries(STORIES.map((s) => [s.event, pastOf(s)]))} />
    </main>
  )
}
