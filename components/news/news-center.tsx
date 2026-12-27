'use client'

import { useState } from 'react'
import { DataStamp } from '@/components/data/data-stamp'
import { StoryList, when } from '@/components/news/story-list'
import type { Past } from '@/lib/news/history'
import { ACCOUNTS, NEWS_UPDATED, STORIES, type Label } from '@/lib/news/store'

const panel = 'rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6'
export function NewsCenter({ past }: { past: Record<string, Past[]> }) {
  const [label, setLabel] = useState<Label | 'All'>('All')
  const [play, setPlay] = useState(false)
  const list = STORIES.filter((s) => label === 'All' || s.label === label)
  return (
    <div className="flex flex-col gap-6">
      <DataStamp ids={['news']} />
      <section className={panel} aria-labelledby="stories-h">
        <h2 id="stories-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Selected stories</h2>
        <p className="mt-1 text-sm text-slate-300">Chosen by hand and last updated {when(NEWS_UPDATED)}. This is not a live feed.</p>
        <div role="group" aria-label="Filter by label" className="mt-3 flex flex-wrap gap-2">{(['All', 'Official', 'Reported', 'Rumor'] as const).map((l) => <button key={l} type="button" aria-pressed={label === l} onClick={() => setLabel(l)} className={`min-h-11 rounded-full border px-4 text-sm ${label === l ? 'border-[var(--team-accent)] bg-white/10' : 'border-white/20'}`}>{l}</button>)}</div>
        <StoryList stories={list} past={past} />
        <p className="text-xs text-slate-400">Official: the league or a team said it. Reported: a named outlet or reporter said it. Rumor: expectation or interest only. A reported trade never changes a roster here; an official one does. Payroll changes only when the terms are confirmed too.</p>
      </section>
      <section className={panel} aria-labelledby="video-h">
        <h2 id="video-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Latest NBA videos</h2>
        {play ? <div className="mt-3 aspect-video w-full max-w-3xl overflow-hidden rounded-xl"><iframe className="h-full w-full" src="https://www.youtube-nocookie.com/embed/videoseries?list=UUWJ2lWNubArHWmf3FIHbfcQ" title="Latest videos from the NBA YouTube channel" allow="encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div>
          : <div className="mt-3"><button type="button" onClick={() => setPlay(true)} className="min-h-11 rounded-full border border-[var(--team-accent)] px-5 text-sm font-semibold">Load the NBA’s YouTube player</button><p className="mt-2 text-xs text-slate-400">Plays from YouTube, which may set its own cookies. Nothing loads until you choose it.</p></div>}
      </section>
      <section className={panel} aria-labelledby="follow-h">
        <h2 id="follow-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Go to the source</h2>
        <p className="mt-1 text-sm text-slate-300">Links only. Automatic posts from X and Instagram need approved access that is not set up.</p>
        <ul className="mt-3 grid gap-x-6 gap-y-4 sm:grid-cols-2">{ACCOUNTS.map((a) => <li key={a.name}><h3 className="font-semibold">{a.name}</h3><p className="text-sm text-slate-300">{a.covers}</p><p className="mt-1 flex flex-wrap gap-2">{a.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">{l.label}</a>)}</p></li>)}</ul>
      </section>
    </div>
  )
}
