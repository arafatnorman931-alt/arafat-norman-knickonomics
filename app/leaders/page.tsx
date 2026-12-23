import type { Metadata } from 'next'
import { PlayerHeadshot } from '@/components/media'
import { Pager, control, one, pageOf, submit } from '@/components/history/controls'
import { STATS, seasonLabel, statOf, type Mode } from '@/lib/history/engine'
import { COVERAGE, FIRST, LAST, LIVE_DATE, THROUGH, MODERN, PO_COVERAGE, SOURCE, TEAM_NAMES, bioOf, defaults, isWindowed, leaders, nameOf, playerOf, ruleFor, teamName, type Query } from '@/lib/history/store'
import { BigGames } from '@/components/history/big-games'
import { franchiseAbbr } from '@/lib/media'
import { positionLabel } from '@/lib/players/search.mjs'

export const metadata: Metadata = { title: 'All-Time NBA Leaders | A Basketball Omnia', description: 'Career and single-season NBA leaderboards from 1946–47 to today, filtered by era, team, position and playoffs.' }

const ERAS: [string, string, number, number][] = [
  ['all', 'All seasons', FIRST, THROUGH], ['1950s', '1946–47 to 1959–60', FIRST, 1960], ['1960s', '1960s', 1961, 1970], ['1970s', '1970s', 1971, 1980],
  ['1980s', '1980s', 1981, 1990], ['1990s', '1990s', 1991, 2000], ['2000s', '2000s', 2001, 2010], ['2010s', '2010s', 2011, 2020], ['2020s', '2020s', 2021, THROUGH], ['since1997', 'Since 1996–97', 1997, THROUGH],
]
const PER_PAGE = 25
type Search = Record<string, string | string[] | undefined>

export default async function LeadersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams
  const stat = statOf(one(sp.stat))
  const era = ERAS.find((e) => e[0] === one(sp.era)) ?? ERAS[0]
  const season = Number(one(sp.season))
  const single = Number.isInteger(season) && season >= FIRST && season <= LAST ? season : null
  const scope = one(sp.scope) === 'season' || single ? 'season' : 'career'
  const asked = one(sp.mode)
  const mode: Mode = asked === 'pergame' || asked === 'per36' ? asked : 'total'
  const team = TEAM_NAMES[one(sp.team)] ? one(sp.team) : ''
  const pos = ['G', 'F', 'C'].includes(one(sp.pos)) ? one(sp.pos) : ''
  const status = one(sp.status) === 'active' ? 'active' : one(sp.status) === 'retired' ? 'retired' : ''
  const q: Query = { ...defaults, scope, phase: one(sp.phase) === 'playoffs' ? 1 : 0, stat: stat.key, mode, from: single ?? era[2], to: single ?? era[3], team, pos, status }
  const all = leaders(q)
  const { page, pages } = pageOf(sp.page, all.length, PER_PAGE)
  const rows = all.slice((page - 1) * PER_PAGE, page * PER_PAGE)
  const show = (v: number) => (stat.kind === 'pct' ? `${(v * 100).toFixed(1)}%` : mode === 'total' || stat.key === 'g' ? Math.round(v).toLocaleString('en-US') : v.toFixed(1))
  const unit = stat.kind === 'pct' || stat.key === 'g' ? '' : { total: 'total', pergame: 'per game', per36: 'per 36 minutes' }[mode]
  const params = { scope, phase: q.phase ? 'playoffs' : '', stat: stat.key, mode, era: era[0], season: single ? String(single) : '', team, pos, status }
  const top = rows[0] ? all[0].value : 0

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header>
        <h1 className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">All-time NBA leaders</h1>
        <p className="mt-3 max-w-3xl text-slate-300">{LIVE_DATE ? <>Regular-season career lists run from 1946–47 through {LIVE_DATE}, and update every morning. Single-season and playoff lists cover finished seasons only, to {seasonLabel(LAST)}.</> : <>These lists cover {COVERAGE}.</>} For this season alone, see <a href="/stats" className="underline underline-offset-4">current leaders</a>.</p>
      </header>

      <form action="/leaders" className="mt-6 grid grid-cols-2 gap-3 rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:grid-cols-4 md:p-6">
        <label className="col-span-2 text-sm">Statistic<select name="stat" defaultValue={stat.key} className={control}>{STATS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</select></label>
        <label className="text-sm">List<select name="scope" defaultValue={scope} className={control}><option value="career">Careers</option><option value="season">Single seasons</option></select></label>
        <label className="text-sm">Measure<select name="mode" defaultValue={mode} className={control}><option value="total">Totals</option><option value="pergame">Per game</option><option value="per36">Per 36 min</option></select></label>
        <label className="text-sm">Games<select name="phase" defaultValue={q.phase ? 'playoffs' : ''} className={control}><option value="">Regular season</option><option value="playoffs">Playoffs</option></select></label>
        <label className="text-sm">Era<select name="era" defaultValue={era[0]} className={control}>{ERAS.map(([k, text]) => <option key={k} value={k}>{text}</option>)}</select></label>
        <label className="text-sm">One season<select name="season" defaultValue={single ?? ''} className={control}><option value="">Any</option>{Array.from({ length: LAST - FIRST + 1 }, (_, i) => LAST - i).map((y) => <option key={y} value={y}>{seasonLabel(y)}</option>)}</select></label>
        <label className="text-sm">Team<select name="team" defaultValue={team} className={control}><option value="">All teams</option>{Object.entries(TEAM_NAMES).sort((a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0])).map(([k, n]) => <option key={k} value={k}>{n} ({k})</option>)}</select></label>
        <label className="text-sm">Position<select name="pos" defaultValue={pos} className={control}><option value="">All</option>{['G', 'F', 'C'].map((p) => <option key={p} value={p}>{positionLabel(p)}</option>)}</select></label>
        <label className="text-sm">Players<select name="status" defaultValue={status} className={control}><option value="">Everyone</option><option value="active">Active today</option><option value="retired">Not active today</option></select></label>
        <div className="col-span-2 flex items-end gap-3"><button type="submit" className={submit}>Show leaders</button><a href="/leaders" className="inline-flex min-h-11 items-center px-2 text-sm underline underline-offset-4">Reset</a></div>
      </form>

      <section aria-labelledby="list-h" className="mt-8">
        <h2 id="list-h" className="text-xl font-semibold md:text-2xl">{stat.label}{unit && `, ${unit}`}: {q.phase ? 'playoffs' : 'regular season'}, {single ? seasonLabel(single) : era[1].toLowerCase()}{team && `, ${teamName(team)}`}</h2>
        <p className="mt-1 text-sm text-slate-300">{all.length.toLocaleString('en-US')} {scope === 'season' ? 'player seasons' : 'players'}. Minimum: {ruleFor(q).replace(/^No minimum: /, 'none, ')}.{stat.since > q.from ? ` The league first kept this statistic in ${seasonLabel(stat.since)}.` : ''}{team ? ' Seasons split between teams are left out.' : ''}{isWindowed(q) ? ' Only games inside the chosen filters are counted.' : ''}{LIVE_DATE && scope === 'career' && !q.phase && q.to === THROUGH ? ` Includes this season through ${LIVE_DATE}.` : ''}</p>
        {rows.length === 0 ? <p className="mt-6 rounded-2xl border border-white/15 p-6 text-slate-300">No player on file meets these filters. Try a wider era or remove the team.</p> : (
          <ol className="mt-4 divide-y divide-white/10 rounded-2xl border border-white/15 bg-slate-950/80">
            {rows.map((r) => {
              const p = playerOf(r.id), code = p?.team || r.team || p?.teams[0] || ''
              return (
                <li key={r.id + r.end}><a href={`/player/${r.id}`} className="flex min-h-16 items-center gap-3 px-3 py-2 hover:bg-white/5 md:px-5">
                  <span className="w-9 shrink-0 text-right text-sm tabular-nums text-slate-300">{r.rank}</span>
                  <PlayerHeadshot id={`nba-${r.id}`} name={nameOf(r.id)} team={franchiseAbbr(code) ?? undefined} size={40} />
                  <span className="min-w-0 flex-1"><span className="block font-medium leading-tight">{nameOf(r.id)}</span><span className="block text-xs text-slate-400">{[r.span, r.end ? (r.team === 'TOT' ? 'Multiple teams' : r.team) : '', positionLabel(bioOf(r.id)?.pos ?? ''), `${r.line.g.toLocaleString('en-US')} games`].filter(Boolean).join(' · ')}</span>
                    <span aria-hidden="true" className="mt-1.5 block h-1 rounded-full bg-white/10"><span className="block h-1 rounded-full bg-[var(--team-accent)]" style={{ width: `${top > 0 ? Math.max(2, (100 * r.value) / top) : 0}%` }} /></span></span>
                  <span className="shrink-0 text-lg font-semibold tabular-nums">{show(r.value)}</span>
                </a></li>
              )
            })}
          </ol>
        )}
        <Pager base="/leaders" params={params} page={page} pages={pages} />
        <p className="mt-6 text-xs text-slate-400">Source: <a href={SOURCE.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">{SOURCE.label}</a> to 2009–10 and <a href={MODERN.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">{MODERN.label}</a> ({MODERN.license}) after that, ranked by ABO. Playoff rows cover {PO_COVERAGE}. ABA seasons are not counted. This season comes from the same {MODERN.label} box scores.</p>
      </section>

      <BigGames />
    </main>
  )
}
