import Link from 'next/link'
import { Portrait } from '@/components/records/portrait'
import { HistoryLink } from '@/components/records/say'
import type { Poster, PosterRow } from '@/lib/records/posters'
import { TEAM_NOW } from '@/lib/salary/team-names'
import { teamTheme } from '@/lib/teams'

const ACCENT = 'text-[var(--team-accent)]'

function Row({ r, lit }: { r: PosterRow; lit: boolean }) {
  return (
    <li className="border-t border-white/[0.09]"><Link prefetch={false} href={`/player/${r.id}`} className={`relative flex min-h-11 items-center gap-2 py-1 pl-2 pr-2.5 text-base sm:gap-2.5 sm:px-3 sm:text-[17px] leading-[1.1] ${lit ? 'bg-[linear-gradient(90deg,color-mix(in_srgb,var(--team-accent)_26%,transparent),color-mix(in_srgb,var(--team-accent)_6%,transparent))] text-white' : 'text-slate-200 hover:bg-white/[0.06]'}`}>
      {lit && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[3px] bg-[var(--team-accent)]" />}
      <span className={`w-5 shrink-0 text-right tabular-nums ${lit ? ACCENT : 'text-slate-400'}`}>{r.rank}</span>
      <span className={`min-w-0 flex-1 ${lit ? 'font-bold' : 'font-medium'}`}>{r.name}{r.active && <span className="sr-only"> (active)</span>}{r.sub && <span className="block text-sm font-medium text-slate-400">{r.sub}</span>}</span>
      <span className={`shrink-0 text-lg font-semibold tabular-nums ${lit ? ACCENT : 'text-white'}`}>{r.value}</span>
    </Link></li>
  )
}

/** An all-time list: a large portrait beside the first ten, with the rest of the top 50 one tap away. */
export function LeaderPoster({ p }: { p: Poster }) {
  const s = p.star, t = teamTheme(s.team || 'NBA'), lit = (r: PosterRow) => r.id === s.id && r.end === s.end
  const small = (l: string[]) => l.length > 0 && <p className="px-3 pt-2.5 font-sans text-xs leading-relaxed text-slate-400">{l.join(' ')}</p>
  return (
    <article data-h={`poster_${p.id}`} data-poster={p.id} className="w-full overflow-hidden rounded-md border border-white/[0.12] bg-[#07090d] [font-family:var(--font-condensed),var(--font-condensed-ext),var(--font-geist-sans),sans-serif]">
      <div className="grid grid-cols-[37%_1fr]">
        <div className="min-w-0 overflow-hidden pt-10" style={{ backgroundImage: `radial-gradient(130% 60% at 50% 30%, ${t.primary}66 0%, transparent 75%), linear-gradient(180deg, #171b22 0%, #07090d 75%)` }}>
          <Portrait id={s.id} name={s.name} lazy fit="object-cover object-bottom" className="h-72 [mask-image:linear-gradient(180deg,transparent,#000_5%,#000_58%,transparent_90%)]" />
          <div className="relative -mt-8 px-3 pb-4">
            <p className="text-[1.6rem] font-bold uppercase leading-[0.95] tracking-tight">{s.name}</p>
            <p className="mt-1.5 text-base font-medium leading-tight text-slate-300">{TEAM_NOW[s.team] ?? ''}</p>
            {s.note && <p className={`mt-1 text-base font-semibold leading-tight ${ACCENT}`}><HistoryLink href={p.at} label={p.title}>{s.note}</HistoryLink></p>}
          </div>
        </div>
        <div className="min-w-0 border-l border-white/[0.12]">
          <header className="px-3 pb-3 pt-3.5"><p className={`text-sm font-semibold ${ACCENT}`}>{p.band}</p><h3 className="mt-0.5 text-balance text-[1.7rem] font-bold uppercase leading-[0.95] tracking-tight"><HistoryLink href={p.href} label={p.title} className="decoration-white/40 underline-offset-4 hover:underline">{p.title}</HistoryLink></h3></header>
          <ol>{p.rows.map((r) => <Row key={r.id + (r.end ?? '')} r={r} lit={lit(r)} />)}</ol>
        </div>
      </div>
      {p.more.length > 0 && (
        <details className="group border-t border-white/[0.12]">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-3 text-lg font-semibold hover:bg-white/[0.06] [&::-webkit-details-marker]:hidden"><span className="group-open:hidden">Show the top {10 + p.more.length}</span><span className="hidden group-open:inline">Show only the top 10</span><span aria-hidden="true" className={`transition-transform group-open:rotate-180 motion-reduce:transition-none ${ACCENT}`}><svg width="14" height="9" viewBox="0 0 14 9" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 1l6 6 6-6" /></svg></span></summary>
          <ol start={11}>{p.more.map((r) => <Row key={r.id + (r.end ?? '')} r={r} lit={false} />)}</ol>
          {small(p.moreNotes)}
        </details>
      )}
      <footer className="border-t border-white/[0.12]">
        {small([p.rule && `Minimum: ${p.rule}.`, ...p.notes].filter(Boolean))}
        <HistoryLink href={p.href} label={p.title} className="flex min-h-11 items-center px-3 text-base font-medium text-slate-300 underline-offset-4 hover:underline">Open the full Record Book</HistoryLink>
      </footer>
    </article>
  )
}
