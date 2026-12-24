import Link from 'next/link'
import { TeamLogo } from '@/components/media'
import { Portrait } from '@/components/records/portrait'
import type { Poster } from '@/lib/records/posters'
import { teamTheme } from '@/lib/teams'

/** An all-time top 10 as a poster: one player’s portrait beside the ranked list, with his row lit up. */
export function LeaderPoster({ p }: { p: Poster }) {
  const s = p.star, t = teamTheme(s.team || 'NBA')
  return (
    <article data-poster={p.id} className="flex w-full flex-col overflow-hidden rounded-2xl border border-white/20 bg-slate-950">
      <div className="grid flex-1 grid-cols-[34%_1fr]">
        <div className="relative flex min-w-0 flex-col justify-between overflow-hidden border-r-2 border-[var(--team-accent)]" style={{ backgroundImage: `linear-gradient(180deg, #020617 0%, ${t.primary} 78%)` }}>
          <div className="relative z-10 p-3">
            {s.team && <TeamLogo team={s.team} size={30} />}
            <p className="mt-3 text-5xl font-black leading-none tabular-nums"><span className="sr-only">Number </span>{s.rank}</p>
            <p className="mt-2 break-words text-sm font-bold leading-tight">{s.name}</p>
            {s.note && <p className="mt-1 text-xs leading-snug text-slate-200">{s.note}</p>}
          </div>
          <Portrait id={s.id} name={s.name} lazy fit="object-cover object-bottom" className="h-52" />
        </div>
        <div className="min-w-0">
          <header className="bg-[var(--team-accent)] px-3 py-2 text-center text-slate-950"><p className="text-[11px] font-bold uppercase leading-tight tracking-wide">{p.band}</p></header>
          <h3 className="text-balance px-3 pb-2 pt-3 text-center text-xl font-black uppercase leading-none tracking-tight">{p.title}</h3>
          <ol className="space-y-1 px-1.5 pb-2">
            {p.rows.map((r) => {
              const lit = r.id === s.id && r.end === s.end
              return (
                <li key={r.id + (r.end ?? '')}><Link href={`/player/${r.id}`} className={`flex min-h-10 items-center gap-2 rounded px-2 py-1 text-[13px] leading-tight ${lit ? 'bg-[var(--team-accent)] font-bold text-slate-950' : 'bg-white/[0.06] hover:bg-white/15'}`}>
                  <span className="w-4 shrink-0 text-center font-semibold tabular-nums">{r.rank}</span>
                  <span className="min-w-0 flex-1">{r.name}{r.active && <><span aria-hidden="true" className={`ml-1.5 inline-block size-1.5 rounded-full align-middle ${lit ? 'bg-slate-950' : 'bg-emerald-400'}`} /><span className="sr-only"> (still playing)</span></>}{r.sub && <span className={`block text-[11px] ${lit ? 'font-medium' : 'text-slate-400'}`}>{r.sub}</span>}</span>
                  <span className="shrink-0 font-semibold tabular-nums">{r.value}</span>
                </Link></li>
              )
            })}
          </ol>
        </div>
      </div>
      <footer className="border-t border-white/15 px-3 py-1 text-xs text-slate-300">
        {(p.rule || p.notes.length > 0) && <p className="pt-1.5">{[p.rule && `Minimum: ${p.rule}.`, ...p.notes].filter(Boolean).join(' ')}</p>}
        <div className="flex items-center justify-between gap-3"><span className="flex items-center gap-1.5">{p.rows.some((r) => r.active) && <><span aria-hidden="true" className="inline-block size-1.5 rounded-full bg-emerald-400" />Still playing</>}</span><Link href={p.href} className="inline-flex min-h-11 items-center font-semibold text-white underline underline-offset-4">Full list</Link></div>
      </footer>
    </article>
  )
}
