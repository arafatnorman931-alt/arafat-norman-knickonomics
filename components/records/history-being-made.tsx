'use client'
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { RecordCard, Status, useLive } from '@/components/records/record-card'
import { Portrait } from '@/components/records/portrait'
import { franchiseAbbr } from '@/lib/media'
import { HistoryLink, Say } from '@/components/records/say'
import { returning } from '@/lib/records/return'
import type { Story } from '@/lib/records/stories'
import { longDay, type Card } from '@/lib/records/words'
import { teamTheme } from '@/lib/teams'

function Slide({ s, n, of }: { s: Story; n: number; of: number }) {
  const abbr = franchiseAbbr(s.team) ?? s.team, t = teamTheme(abbr), u = s.with ? teamTheme(franchiseAbbr(s.with.team) ?? s.with.team) : null
  return (
    <article data-h={s.key} aria-roledescription="slide" aria-label={`${n} of ${of}: ${s.headline}`} className="relative flex h-full flex-col overflow-hidden rounded-3xl border border-white/20 bg-slate-950 md:min-h-[30rem]" style={{ backgroundImage: `radial-gradient(120% 90% at 78% 30%, ${t.primary} 0%, transparent 62%), ${u ? `radial-gradient(70% 70% at 45% 0%, ${u.primary}aa 0%, transparent 60%), ` : ''}linear-gradient(180deg, #020617 0%, #0b1220 100%)` }}>
      <div className="relative h-52 shrink-0 sm:h-64 md:absolute md:inset-y-0 md:right-0 md:h-auto md:w-1/2">
        {s.with && <Portrait id={s.with.id} name={s.with.name} className="!absolute bottom-0 left-0 h-[82%] w-[58%] opacity-70 md:h-[62%] md:w-[60%]" />}
        {s.id ? <Portrait id={s.id} name={s.name} className={`!absolute bottom-0 right-0 h-full md:h-[88%] ${s.with ? 'w-[70%] md:w-[82%]' : 'w-full'}`} /> : <span className="absolute inset-0 grid place-items-center"><TeamLogo team={abbr} size={190} /></span>}
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-slate-950 to-transparent md:hidden" />
      </div>
      <div className="relative flex flex-1 flex-col p-5 md:w-[58%] md:justify-end md:p-10">
        <p className="flex flex-wrap items-center gap-2 text-sm"><Status s={s.kicker} /><TeamLogo team={abbr} size={20} /><time dateTime={s.date} className="text-slate-100">{longDay(s.date)}</time></p>
        <h3 className="mt-3 text-balance text-[1.7rem] font-black leading-[1.08] tracking-tight sm:text-4xl md:text-5xl"><HistoryLink href={s.list} label={s.headline} className="decoration-white/40 decoration-2 underline-offset-[0.14em] transition-colors hover:underline hover:decoration-[var(--team-accent)] focus-visible:underline">{s.headline}</HistoryLink></h3>
        <dl className="mt-auto grid grid-cols-2 gap-x-5 gap-y-3 pt-5 sm:grid-cols-4">{s.stats.map((x, i) => <div key={x.label} className={`border-l-2 pl-3 ${i > 1 ? 'max-sm:hidden' : ''}`} style={{ borderColor: t.accent }}><dd className="text-2xl font-bold leading-none tabular-nums md:text-3xl">{x.href ? <HistoryLink href={x.href} label={s.headline}>{x.value}</HistoryLink> : x.value}</dd><dt className="mt-1 text-xs text-slate-200">{x.label}</dt>{x.note && <dd className="text-xs font-semibold">{x.note}</dd>}</div>)}</dl>
      </div>
    </article>
  )
}

function Video({ v }: { v: NonNullable<Story['video']> }) {
  const [on, setOn] = useState(false)
  return (
    <figure>
      <div className="relative aspect-video overflow-hidden rounded-xl border border-white/15 bg-black">
        {on ? <iframe src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0`} title={v.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen className="absolute inset-0 h-full w-full" /> : (
          <button type="button" onClick={() => setOn(true)} className="group absolute inset-0 h-full w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" loading="lazy" className="h-full w-full object-cover opacity-80 transition-opacity group-hover:opacity-100" />
            <span className="absolute inset-0 grid place-items-center"><span className="grid size-16 place-items-center rounded-full bg-black/75 ring-2 ring-white"><Play aria-hidden="true" className="ml-1 size-7 fill-white" /></span></span><span className="sr-only">Play video: {v.title}</span>
          </button>)}
      </div>
      <figcaption className="mt-2 text-xs text-slate-400">{v.title}. From {v.source} on YouTube. <a className="underline" href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noreferrer">Watch there</a></figcaption>
    </figure>
  )
}

function Details({ s }: { s: Story }) {
  const side = !!s.video
  return (
    <div data-h={`${s.key}_more`} className={`mt-4 grid gap-8 rounded-3xl border border-white/15 bg-slate-950/85 p-5 md:p-8 ${side ? 'lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]' : ''}`}>
      <div className="min-w-0">
        <h4 className="text-lg font-bold">{s.key.startsWith('nba_') || !s.id ? 'What happened' : 'Why it matters'}</h4>
        <p className="mt-2 text-slate-100"><Say text={s.text} marks={s.marks} label={s.headline} /></p>
        {s.why.map((w) => <p key={w} className="mt-2 text-slate-300"><Say text={w} marks={s.marks} label={s.headline} /></p>)}
        {s.provisional && <p className="mt-3 rounded-lg border border-amber-300/30 bg-amber-300/5 p-3 text-sm">Announced by the NBA. ABO adds the full box score in the morning, so his total can be higher.</p>}
        {s.table && <div className="mt-6"><h4 className="font-semibold"><HistoryLink href={s.board} label={s.headline}>{s.table.title}</HistoryLink></h4>
          <table className="mt-2 w-full text-sm"><thead><tr className="text-left text-xs text-slate-400"><th scope="col" className="pb-2 font-normal">Player</th>{s.table.cols.map((c) => <th key={c} scope="col" className="pb-2 text-right font-normal">{c}</th>)}</tr></thead>
            <tbody>{s.table.rows.map((r) => <tr key={r.id} className={`border-t border-white/10 ${r.me ? 'bg-white/10 font-semibold' : ''}`}><th scope="row" className="py-2 pl-1 text-left font-[inherit]"><Link href={`/player/${r.id}#history`} className="flex min-h-11 items-center gap-2 hover:underline"><PlayerHeadshot id={`nba-${r.id}`} nbaId={Number(r.id)} name={r.name} team={franchiseAbbr(r.team) ?? undefined} size={36} />{r.name}</Link></th>{r.cells.map((c, i) => <td key={i} className="whitespace-nowrap py-2 pl-2 pr-1 text-right tabular-nums"><span className="block">{c[1]}</span><span className="block text-xs font-normal text-slate-300">{c[0]}</span></td>)}</tr>)}</tbody></table></div>}
        {s.before && <div className="mt-6"><h4 className="font-semibold">{s.before.title}</h4><ul className="mt-2 flex flex-wrap gap-2">{s.before.people.map((p, i) => <li key={p.id + i}><Link href={`/player/${p.id}#history`} className="flex min-h-11 items-center gap-2 rounded-full border border-white/20 py-1 pl-1 pr-3 text-sm hover:border-white/60"><PlayerHeadshot id={`nba-${p.id}`} nbaId={Number(p.id)} name={p.name} size={32} /><span>{p.name}{p.note && <span className="text-slate-400"> {p.note}</span>}</span></Link></li>)}</ul></div>}
        <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2"><Link href={s.href} className="inline-flex min-h-12 items-center gap-2 whitespace-nowrap rounded-full bg-[var(--team-accent)] px-5 text-sm font-semibold sm:px-6 sm:text-base text-slate-950">{s.id ? 'Explore Player Accomplishments' : 'Explore Team Records'}<ArrowRight aria-hidden="true" className="size-4" /></Link>{(s.id || s.board.includes('focus=')) && <HistoryLink href={s.board} label={s.headline} className="inline-flex min-h-11 items-center underline underline-offset-4">Full historical list</HistoryLink>}</p>
        <div className="mt-5 text-xs text-slate-400"><h4 className="font-semibold text-slate-300">Sources</h4><ul className="mt-1 space-y-1">{s.sources.map((x) => <li key={x.url}><a href={x.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-white">{x.label}</a></li>)}</ul></div>
      </div>
      {side && <div className="min-w-0 space-y-5">{s.video && <Video key={s.video.id} v={s.video} />}</div>}
      {!!s.clips?.length && <div className="min-w-0 lg:col-span-full"><h4 className="text-lg font-bold">More from that day</h4><ul tabIndex={0} aria-label="More videos from that day" className="-mx-5 mt-3 flex snap-x snap-mandatory items-start gap-4 overflow-x-auto px-5 pb-3 md:mx-0 md:px-0">{s.clips.map((v) => <li key={v.id} className="w-[88%] max-w-[24rem] shrink-0 snap-center md:snap-start"><Video v={v} /></li>)}</ul></div>}
      {s.posts.length > 0 && <div className="min-w-0 lg:col-span-full"><h4 className="text-lg font-bold">{s.posts.length === 1 ? 'The original post' : 'Original posts'}</h4>
        <ul tabIndex={0} aria-label="Original posts" className="-mx-5 mt-3 flex snap-x snap-mandatory items-start gap-4 overflow-x-auto px-5 pb-3 md:mx-0 md:px-0">{s.posts.map((p) => <li key={p.url} className="w-[88%] max-w-[24rem] shrink-0 snap-center md:w-[24rem] md:snap-start"><iframe src={p.embed} title={`Post by ${p.source}`} loading="lazy" className="h-[41rem] w-full rounded-xl bg-white" /><p className="mt-2 text-xs text-slate-400">{p.fix && <span className="mb-1 block text-sm text-amber-200">ABO checked this post. {p.fix}</span>}{p.info && <span className="mb-1 block text-sm text-slate-200">{p.info}</span>}Original post by {p.source}. <a className="underline" href={p.url} target="_blank" rel="noreferrer">Open it</a></p></li>)}</ul></div>}
    </div>
  )
}

export function HistoryBeingMade({ stories, day, close, through }: { stories: Story[]; /** The day the stories are from. */ day: string; close: Card[]; through: string }) {
  const [at, setAt] = useState(0), [auto, setAuto] = useState(false), track = useRef<HTMLUListElement>(null), box = useRef<HTMLDivElement>(null), hold = useRef(false)
  const live = useLive(close.map((c) => c.team)), n = stories.length
  const go = useCallback((i: number) => { const el = track.current; if (!el) return; const k = (i + n) % n; el.scrollTo({ left: k * el.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }, [n])
  useEffect(() => { // Coming back from a list opens the story it was opened from, and leaves it there.
    const l = returning(), i = l ? stories.findIndex((s) => s.key === l.key.replace(/_more$/, '')) : -1
    if (i >= 0) { setAt(i); requestAnimationFrame(() => { const el = track.current; if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'instant' }) }) } else setAuto(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  }, [stories])
  // Rotates only while the stories are on screen and nobody is using them. Any touch or click stops it for good.
  useEffect(() => {
    if (!auto || n < 2) return
    let seen = true; const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting }, { threshold: 0.6 }); if (box.current) io.observe(box.current)
    const id = setInterval(() => { if (seen && !hold.current && !document.hidden) go(at + 1) }, 8000)
    return () => { clearInterval(id); io.disconnect() }
  }, [auto, at, n, go])
  if (!n) return null
  const use = (i: number) => { setAuto(false); go(i) }, round = 'grid size-11 place-items-center rounded-full border border-white/30 hover:border-white'
  return (
    <section aria-labelledby="hbm-h" className="mb-14">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-1"><div><h2 id="hbm-h" className="text-3xl font-black tracking-tight md:text-5xl">History Being Made</h2><p className="mt-1 text-lg text-slate-200"><time dateTime={day}>{longDay(day, { weekday: 'long', month: 'long', day: 'numeric' })}</time></p></div><Link href="/records?view=all&order=new" className="inline-flex min-h-11 items-center underline underline-offset-4">Every story since 2001–02</Link></div>
      <div onMouseEnter={() => { hold.current = true }} onMouseLeave={() => { hold.current = false }} onFocus={() => { hold.current = true }} onBlur={() => { hold.current = false }}>
      <div ref={box} role="group" aria-roledescription="carousel" aria-label="Historic accomplishments">
        <ul ref={track} onScroll={(e) => { const i = Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth); if (i !== at && i >= 0 && i < n) setAt(i) }} onTouchStart={() => setAuto(false)} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{stories.map((s, i) => <li key={s.key} inert={i !== at} className="w-full shrink-0 snap-center"><Slide s={s} n={i + 1} of={n} /></li>)}</ul>
        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap">{stories.map((s, i) => <button key={s.key} type="button" onClick={() => use(i)} aria-label={`Story ${i + 1}: ${s.headline}`} aria-current={i === at ? 'true' : undefined} className="grid h-11 w-5 place-items-center sm:w-7"><span className={`h-2 rounded-full transition-all ${i === at ? 'w-5 bg-white' : 'w-2 bg-white/40'}`} /></button>)}</div>
          <div className="flex shrink-0 gap-2"><button type="button" className={round} aria-label={auto ? 'Stop the stories from changing' : 'Change stories by themselves'} onClick={() => setAuto(!auto)}>{auto ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}</button><button type="button" className={round} aria-label="Previous story" onClick={() => use(at - 1)}><ChevronLeft aria-hidden="true" className="size-5" /></button><button type="button" className={round} aria-label="Next story" onClick={() => use(at + 1)}><ChevronRight aria-hidden="true" className="size-5" /></button></div>
        </div>
      </div>
      <div onClick={() => setAuto(false)}><Details key={stories[at].key} s={stories[at]} /></div>
      </div>
      {close.length > 0 && <div className="mt-10"><div className="flex flex-wrap items-end justify-between gap-x-6"><h3 className="text-2xl font-bold tracking-tight md:text-3xl">Approaching History</h3><Link href="/records?view=close" className="inline-flex min-h-11 items-center underline underline-offset-4">Everyone who is close</Link></div><div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4">{close.map((c) => <RecordCard key={c.key} c={c} live={live} />)}</div></div>}
      <p className="mt-4 text-xs text-slate-400">Changes every game day. Same-day feats come from the NBA’s own channel. The next morning ABO adds what it finds itself, by comparing every box score with everyone who has played since 1946–47. Box scores through {longDay(through)}. <Link href="/methodology#records" className="underline">How it works</Link></p>
    </section>
  )
}
