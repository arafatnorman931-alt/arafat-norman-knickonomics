import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PlayerHeadshot } from '@/components/media'
import { Pager, control, one, pageOf, submit } from '@/components/history/controls'
import { RatingsChart } from '@/components/ratings/chart'
import { Guide, Sections, day } from '@/components/ratings/frame'
import { FULL, LineupTable, PlayerTable, RELATIVE, TEAM_KEYS, TeamTable, hrefOf, sortTeams, type LineKey, type Params, type TeamKey } from '@/components/ratings/tables'
import { TeamBoard } from '@/components/ratings/team-board'
import { TeamBreakdown } from '@/components/ratings/team-breakdown'
import { playerOf } from '@/lib/history/store'
import { franchiseAbbr } from '@/lib/media'
import { CHAMPIONS, UPDATED, boardTeams, ESTIMATE, FIRST_PBP, FIRST_PLAYERS, FIRST_TEAMS, FRANCHISES, LAST_30, LINEUPS, METRICS, NOW_END, PLAYER_ROWS, RANKINGS, TEAM_ROWS, THROUGH, covered, fold, franchise, label, leagueRating, list, nameOf, nameTeam, needsPbp, rates, ratingsOf, show, teamRates, total, type Metric, type PlayerRow } from '@/lib/ratings/store'
import { VIEWS } from '@/lib/ratings/views'

type Search = Record<string, string | string[] | undefined>
type Props = { params: Promise<{ view: string }>; searchParams: Promise<Search> }
const SIZE = 25
const MINS = [0, 50, 100, 250, 500, 1000, 1500, 2000, 5000, 10000, 20000]
const h2 = 'text-xl font-semibold md:text-2xl'
const box = 'mt-6 grid grid-cols-2 gap-3 rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:grid-cols-4 md:p-6'
const chip = (on: boolean) => `inline-flex min-h-11 items-center rounded-full border px-4 text-sm ${on ? 'border-white bg-white/15 font-semibold' : 'border-white/20 hover:border-white/60'}`

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { view } = await params, found = VIEWS.find((x) => x.id === view)
  return { title: `${found?.title ?? 'Net Rating'}: NBA Net Rating | A Basketball Omnia`, description: found?.detail }
}

/** A whole number from the address bar, kept inside its limits. */
const int = (v: string, low: number, high: number, otherwise: number) => { const n = Number(v); return v !== '' && Number.isInteger(n) && n >= low && n <= high ? n : otherwise }
const Seasons = ({ name, text, value, low, high = NOW_END, any }: { name: string; text: string; value: number | ''; low: number; high?: number; any?: string }) => <label className="text-sm">{text}<select name={name} defaultValue={value} className={control}>{any && <option value="">{any}</option>}{Array.from({ length: high - low + 1 }, (_, i) => high - i).map((y) => <option key={y} value={y}>{label(y)}</option>)}</select></label>
const Teams = ({ value, any = 'All teams' }: { value: string; any?: string }) => <label className="text-sm">Team<select name="team" defaultValue={value} className={control}>{any && <option value="">{any}</option>}{FRANCHISES.map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}</select></label>
const Find = ({ value, text = 'Player name' }: { value: string; text?: string }) => <label className="col-span-2 text-sm">{text}<input name="q" type="search" defaultValue={value} maxLength={60} placeholder="Any" className={control} /></label>
const Phase = ({ value }: { value: 0 | 1 }) => <label className="text-sm">Games<select name="phase" defaultValue={value ? 'playoffs' : ''} className={control}><option value="">Regular season</option><option value="playoffs">Playoffs</option></select></label>
const Buttons = ({ reset }: { reset: string }) => <div className="col-span-2 flex items-end gap-3"><button type="submit" className={submit}>Show</button><a href={reset} className="inline-flex min-h-11 items-center px-2 text-sm underline underline-offset-4">Reset</a></div>
const Empty = ({ children }: { children: React.ReactNode }) => <p className="mt-6 rounded-2xl border border-white/15 p-6 text-slate-300">{children}</p>

/** The searchable, sortable, filterable player list behind five of the sections. */
function Players({ base, sp, phase, scope: fixed, from: a = LAST_30, to: b = NOW_END, metric: start = 'onNet', cols = FULL, low, keep = {}, champions }: { base: string; sp: Search; phase: 0 | 1; scope?: 'season'; from?: number; to?: number; metric?: Metric; cols?: Metric[]; low?: number; keep?: Params; champions?: boolean }) {
  const scope = fixed ?? (one(sp.scope) === 'season' ? 'season' : 'career'), oneYear = a === b
  const sort = one(sp.sort) as Metric, metric = cols.includes(sort) ? sort : start, dir = one(sp.dir), up = dir === 'asc' || (dir !== 'desc' && !!METRICS[metric].low)
  const first = phase ? FIRST_PBP : FIRST_PLAYERS, from = oneYear ? a : int(one(sp.from), first, NOW_END, Math.max(first, a)), to = oneYear ? b : Math.max(from, int(one(sp.to), first, NOW_END, b))
  const team = FRANCHISES.some((t) => t.code === one(sp.team)) ? one(sp.team) : '', pos = ['G', 'F', 'C'].includes(one(sp.pos)) ? one(sp.pos) : '', find = one(sp.q).slice(0, 60)
  const usual = low ?? (phase ? (scope === 'career' ? 500 : 100) : scope === 'career' ? 5000 : 1000), min = int(one(sp.min), 0, 50000, usual)
  const all = list({ scope, phase, from, to, team, pos, min, find, metric, asc: up, champions }), { page, pages } = pageOf(sp.page, all.length, SIZE), rows = all.slice((page - 1) * SIZE, page * SIZE)
  const params: Params = { ...keep, scope: fixed ? '' : scope, from: oneYear ? '' : String(from), to: oneYear ? '' : String(to), team, pos, q: find, min: String(min), sort: metric, dir: up ? 'asc' : 'desc' }
  return <>
    <form action={base} className={box}>
      {Object.entries(keep).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <Find value={find} />
      <label className="col-span-2 text-sm">Rank by<select name="sort" defaultValue={metric} className={control}>{cols.map((m) => <option key={m} value={m}>{METRICS[m].name}</option>)}</select></label>
      {!fixed && <label className="text-sm">List<select name="scope" defaultValue={scope} className={control}><option value="career">Careers</option><option value="season">Single seasons</option></select></label>}
      {!oneYear && <><Seasons name="from" text="From" value={from} low={first} /><Seasons name="to" text="To" value={to} low={first} /></>}
      <Teams value={team} />
      <label className="text-sm">Position<select name="pos" defaultValue={pos} className={control}><option value="">All</option><option value="G">Guards</option><option value="F">Forwards</option><option value="C">Centers</option></select></label>
      <label className="text-sm">Minimum minutes<select name="min" defaultValue={min} className={control}>{[...new Set([...MINS, usual, min])].sort((x, y) => x - y).map((m) => <option key={m} value={m}>{m ? m.toLocaleString('en-US') : 'None: everyone'}</option>)}</select></label>
      <Buttons reset={hrefOf(base, keep)} />
    </form>
    <p className="mt-6 text-sm text-slate-300">{all.length.toLocaleString('en-US')} {scope === 'season' ? (oneYear ? 'players' : 'player seasons') : 'players'}, ranked by {METRICS[metric].name.toLowerCase()}. {min ? `Minimum ${min.toLocaleString('en-US')} minutes${needsPbp(metric) ? ' with play-by-play' : ''}.` : 'No minimum, so tiny samples can lead.'}{needsPbp(metric) && from < FIRST_PBP ? ` On/off numbers start in ${label(FIRST_PBP)}.` : ''}</p>
    {rows.length ? <PlayerTable rows={rows} metric={metric} up={up} base={base} params={params} cols={cols} caption={`Players ranked by ${METRICS[metric].name.toLowerCase()}`} /> : <Empty>No player meets these filters.{min > 0 && <> <a className="underline" href={hrefOf(base, { ...params, min: '0' })}>Try with no minimum</a>.</>}</Empty>}
    {rows.some((r) => r.partial) && <p className="mt-2 text-xs text-slate-400">* Played seasons before {label(FIRST_PBP)}, which on/off numbers cannot include.</p>}
    <Pager base={base} params={params} page={page} pages={pages} />
  </>
}

function TeamList({ base, sp, rows, keep = {}, caption, size = SIZE, extra, start = 'net' }: { base: string; sp: Search; rows: typeof TEAM_ROWS; keep?: Params; caption: string; size?: number; start?: TeamKey; extra?: React.ComponentProps<typeof TeamTable>['extra'] }) {
  const key = TEAM_KEYS.find((k) => k.k === one(sp.sort)) ?? TEAM_KEYS.find((k) => k.k === start)!, dir = one(sp.dir), up = dir === 'asc' || (dir !== 'desc' && !!key.low)
  const all = sortTeams(rows, key.k, up), { page, pages } = pageOf(sp.page, all.length, size), params = { ...keep, sort: key.k, dir: up ? 'asc' : 'desc' }
  if (!all.length) return <Empty>No team season matches. Try another team or season.</Empty>
  return <><TeamTable rows={all.slice((page - 1) * size, page * size)} start={(page - 1) * size} sort={key.k} up={up} base={base} params={params} caption={caption} extra={extra} /><Pager base={base} params={params} page={page} pages={pages} /></>
}

const stamp = (iso: string) => new Date(iso).toLocaleString('en-US', { month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York', timeZoneName: 'short' })
function Current({ base, sp }: { base: string; sp: Search }) {
  const teams = one(sp.kind) === 'teams', rows = TEAM_ROWS.filter((t) => t.end === NOW_END && t.phase === 0), g = Math.max(...rows.map((t) => t.w + t.l))
  return <>
    <p className="mt-4 flex gap-2"><a href={base} className={chip(!teams)} aria-current={teams ? undefined : 'true'}>Players</a><a href={`${base}?kind=teams`} className={chip(teams)} aria-current={teams ? 'true' : undefined}>Teams</a>{!teams && <a href="#team-net-rating" className="inline-flex min-h-11 items-center px-2 text-sm underline underline-offset-4">Team rankings and chart</a>}</p>
    {teams ? <TeamList base={base} sp={sp} rows={rows} keep={{ kind: 'teams' }} size={30} caption={`Team ratings, ${label(NOW_END)}`} /> : <>
      <h2 className={`mt-8 ${h2}`}>Individual Player Net Rating Rankings</h2>
      <Players base={base} sp={sp} phase={0} scope="season" from={NOW_END} to={NOW_END} low={Math.round((g * 12) / 10) * 10} />
      <TeamBoard season={label(NOW_END)} regular={boardTeams(0)} playoffs={boardTeams(1)} through={day(THROUGH)} updated={stamp(UPDATED)} />
    </>}
  </>
}

function Playoffs({ base, sp }: { base: string; sp: Search }) {
  const teams = one(sp.kind) === 'teams', y = int(one(sp.season), FIRST_PBP, NOW_END, 0), code = one(sp.team)
  const rows = TEAM_ROWS.filter((t) => t.phase === 1 && (!y || t.end === y) && (!code || franchise(t.team) === code))
  return <>
    <p className="mt-4 flex gap-2"><a href={base} className={chip(!teams)}>Players</a><a href={`${base}?kind=teams`} className={chip(teams)}>Teams</a></p>
    {teams ? <><form action={base} className={box}><input type="hidden" name="kind" value="teams" /><Seasons name="season" text="Season" value={y || ''} low={FIRST_PBP} any="All" /><Teams value={code} /><Buttons reset={`${base}?kind=teams`} /></form><TeamList base={base} sp={sp} rows={rows} keep={{ kind: 'teams', season: y ? String(y) : '', team: code }} caption="Playoff team ratings" /></>
      : <Players base={base} sp={sp} phase={1} from={FIRST_PBP} />}
  </>
}

function ByYear({ base, sp }: { base: string; sp: Search }) {
  const y = int(one(sp.season), 1947, NOW_END, NOW_END), rows = TEAM_ROWS.filter((t) => t.end === y && t.phase === 0), lg = leagueRating(y), years = Array.from({ length: NOW_END - 1946 }, (_, i) => 1947 + i)
  return <>
    <form action={base} className={box}><Seasons name="season" text="Season" value={y} low={1947} /><Buttons reset={base} /></form>
    <p className="mt-4 flex gap-2">{y > 1947 && <a className={chip(false)} href={`${base}?season=${y - 1}`}>← {label(y - 1)}</a>}{y < NOW_END && <a className={chip(false)} href={`${base}?season=${y + 1}`}>{label(y + 1)} →</a>}</p>
    <h2 className={`mt-8 ${h2}`}>{label(y)} teams</h2>
    <p className="mt-1 text-sm text-slate-300">League average: {lg?.toFixed(1)} points per 100 possessions.{y < FIRST_TEAMS ? ' These ratings are estimates.' : ''}</p>
    <TeamList base={base} sp={sp} rows={rows} keep={{ season: String(y) }} size={40} caption={`Team ratings, ${label(y)}`} />
    {y >= FIRST_PLAYERS && <p className="mt-4 text-sm"><a className="underline underline-offset-4" href={`/net-rating/regular-season?scope=season&from=${y}&to=${y}&min=0&sort=net&dir=desc`}>See every player in {label(y)}</a></p>}
    <div className="mt-8"><RatingsChart title="League scoring per 100 possessions, by season" x={years.map(label)} zero={false} series={[{ name: 'League average', values: years.map((v) => leagueRating(v)) }]} /><p className="mt-2 text-xs text-slate-400">Estimated before {label(FIRST_TEAMS)}. Pick any season above for its numbers.</p></div>
  </>
}

const COLS: Metric[] = ['g', 'min', 'poss', 'ortg', 'drtg', 'net', 'onO', 'onD', 'onNet', 'offO', 'offD', 'offNet', 'diff', 'relO', 'relD', 'relNet']
function SeasonTable({ rows, caption }: { rows: PlayerRow[]; caption: string }) {
  const all = rates(total(rows)), td = 'whitespace-nowrap px-2.5 py-2 text-right tabular-nums'
  return <div className="relative mt-4 overflow-x-auto rounded-2xl border border-white/15 bg-slate-950/80" tabIndex={0} role="region" aria-label={caption}><table className="w-full text-sm"><caption className="sr-only">{caption}</caption>
    <thead className="border-b border-white/15 text-xs text-slate-300"><tr><th scope="col" className="sticky left-0 z-10 bg-slate-950 px-3 py-2 text-left font-medium">Season</th>{COLS.map((c) => <th key={c} scope="col" title={METRICS[c].name} className="whitespace-nowrap px-2.5 py-2 text-right font-medium">{METRICS[c].short}</th>)}</tr></thead>
    <tbody className="divide-y divide-white/10">{rows.map((r) => { const v = rates(r); return <tr key={r.end}><th scope="row" className="sticky left-0 z-10 whitespace-nowrap bg-slate-950 px-3 py-2 text-left font-medium"><a href={`/net-rating/by-year?season=${r.end}`} className="hover:underline">{label(r.end)}</a><span className="block text-xs font-normal text-slate-400">{r.teams.join(', ')}{CHAMPIONS.get(r.end) && r.teams.includes(CHAMPIONS.get(r.end)!) ? ' · Champion' : ''}</span></th>{COLS.map((c) => <td key={c} className={td}>{show(c, v[c])}</td>)}</tr> })}</tbody>
    <tfoot className="border-t border-white/25 font-semibold"><tr><th scope="row" className="sticky left-0 z-10 bg-slate-950 px-3 py-2 text-left">Total</th>{COLS.map((c) => <td key={c} className={td}>{show(c, all[c])}</td>)}</tr></tfoot></table></div>
}
function ByPlayer({ base, sp }: { base: string; sp: Search }) {
  const id = one(sp.player), q = one(sp.q).slice(0, 60), rows = ratingsOf(id), who = rows.length ? playerOf(id) : undefined
  const words = fold(q).split(/\s+/).filter(Boolean)
  const hits = words.length ? [...new Set(PLAYER_ROWS.map((r) => r.id))].filter((x) => { const n = fold(nameOf(x)); return words.every((w) => n.includes(w)) }).map((x) => ({ x, l: ratingsOf(x) })).sort((a, b) => b.l.reduce((s, r) => s + r.min, 0) - a.l.reduce((s, r) => s + r.min, 0)) : []
  const reg = rows.filter((r) => r.phase === 0), post = rows.filter((r) => r.phase === 1), pbp = reg.filter((r) => r.onMin), units = who ? LINEUPS.filter((l) => l.ids.includes(id)).sort((a, b) => b.min - a.min).slice(0, 8) : []
  return <>
    <form action={base} className="mt-6 flex max-w-xl items-end gap-3"><label className="min-w-0 flex-1 text-sm">Find a player<input name="q" type="search" defaultValue={q} maxLength={60} placeholder="LeBron James" className={control} /></label><button className={submit}>Search</button></form>
    {q && !hits.length && <Empty>No rated player matches “{q}”. Individual ratings start in {label(FIRST_PLAYERS)}.</Empty>}
    {hits.length > 0 && <ul className="mt-4 divide-y divide-white/10 rounded-2xl border border-white/15 bg-slate-950/80">{hits.slice(0, 30).map(({ x, l }) => <li key={x}><a href={`${base}?player=${x}`} className="flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-white/5"><PlayerHeadshot id={`nba-${x}`} name={nameOf(x)} team={franchiseAbbr(l[l.length - 1].teams[0]) ?? undefined} size={36} /><span><span className="block font-medium">{nameOf(x)}</span><span className="block text-xs text-slate-400">{label(l[0].end)} to {label(l[l.length - 1].end)}</span></span></a></li>)}</ul>}
    {!q && !who && <><p className="mt-6 text-slate-300">Search for anyone who has played since {label(FIRST_PLAYERS)}, or start with one of these.</p><ul className="mt-3 flex flex-wrap gap-2">{['203999', '2544', '201939', '977', '893', '1495', '1641705', '1628973'].filter((x) => ratingsOf(x).length).map((x) => <li key={x}><a className={chip(false)} href={`${base}?player=${x}`}>{nameOf(x)}</a></li>)}</ul></>}
    {who && <>
      <div className="mt-8 flex items-center gap-4"><PlayerHeadshot id={`nba-${id}`} name={who.name} team={franchiseAbbr(rows[rows.length - 1].teams[0]) ?? undefined} size={72} /><div><h2 className="text-2xl font-semibold md:text-3xl">{who.name}</h2><a href={`/player/${id}`} className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">Full profile</a></div></div>
      {pbp.length > 1 && <div className="mt-4"><RatingsChart title="His team’s net rating with him on and off the court" x={pbp.map((r) => label(r.end))} series={[{ name: 'On court', values: pbp.map((r) => rates(r).onNet) }, { name: 'Off court', values: pbp.map((r) => rates(r).offNet) }]} /></div>}
      {reg.length > 0 && <><h3 className={`mt-8 ${h2}`}>Regular season</h3><SeasonTable rows={reg} caption={`${who.name}, regular season`} /></>}
      {post.length > 0 && <><h3 className={`mt-8 ${h2}`}>Playoffs</h3><SeasonTable rows={post} caption={`${who.name}, playoffs`} /></>}
      {reg.some((r) => !r.onMin && r.end < FIRST_PBP) && <p className="mt-3 text-xs text-slate-400">On/off numbers and playoff ratings start in {label(FIRST_PBP)}, so totals for those columns leave out earlier seasons.</p>}
      {reg.some((r) => r.end >= FIRST_PBP && covered(r.end, 0) < 0.85) && <p className="mt-2 text-xs text-slate-400">2002–03 on/off numbers cover about {Math.round(covered(2003, 0) * 100)}% of games.</p>}
      {units.length > 0 && <><h3 className={`mt-8 ${h2}`}>His most-used lineups</h3><LineupTable rows={units} sort="min" up={false} base="/net-rating/lineup-ratings" params={{ q: who.name }} caption={`Lineups with ${who.name}`} /></>}
    </>}
  </>
}

function ByTeam({ base, sp }: { base: string; sp: Search }) {
  const code = FRANCHISES.some((t) => t.code === one(sp.team)) ? one(sp.team) : FRANCHISES[0].code, y = int(one(sp.season), 1947, NOW_END, 0), phase = one(sp.phase) === 'playoffs' ? 1 : 0
  const rows = TEAM_ROWS.filter((t) => franchise(t.team) === code && t.phase === phase), asc = [...rows].sort((a, b) => a.end - b.end), row = rows.find((t) => t.end === y), keep: Params = { team: code, season: row ? String(y) : '', phase: phase ? 'playoffs' : '' }
  const units = row ? LINEUPS.filter((l) => l.end === y && l.phase === phase && franchise(l.team) === code).sort((a, b) => b.min - a.min).slice(0, 10) : []
  return <>
    <form action={base} className={box}><Teams value={code} any="" /><Seasons name="season" text="Season" value={row ? y : ''} low={asc[0]?.end ?? 1947} any="All seasons" /><Phase value={phase} /><Buttons reset={base} /></form>
    {row ? <>
      <h2 className={`mt-8 ${h2}`}>{nameTeam(row.team)}, {label(y)} {phase ? 'playoffs' : ''}</h2>
      <dl className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">{([['Net rating', teamRates(row).net, true], ['Offensive rating', teamRates(row).o], ['Defensive rating', teamRates(row).d], ['League average', leagueRating(y, phase)!]] as [string, number, boolean?][]).map(([t, v, s]) => <div key={t} className="rounded-2xl border border-white/15 bg-slate-950/80 p-4"><dt className="text-sm text-slate-300">{t}</dt><dd className="mt-1 text-2xl font-semibold tabular-nums">{s && v > 0 ? '+' : ''}{v.toFixed(1).replace('-', '−')}</dd></div>)}</dl>
      <p className="mt-3 text-sm text-slate-300">{row.w}-{row.l}{CHAMPIONS.get(y) === row.team ? ', NBA champion' : ''}.{row.estimated ? ' Estimated: possessions were not recorded in full.' : ''} <a className="underline underline-offset-4" href={hrefOf(base, { team: code, phase: keep.phase })}>All seasons</a></p>
      {y === NOW_END && <TeamBreakdown code={code} phase={phase} net={teamRates(row).net} />}
      {y >= (phase ? FIRST_PBP : FIRST_PLAYERS) && <><h3 className={`mt-8 ${h2}`}>Players</h3><Roster y={y} phase={phase} code={code} base={base} sp={sp} keep={keep} /></>}
      {units.length > 0 && <><h3 className={`mt-8 ${h2}`}>Most-used lineups</h3><LineupTable rows={units} sort="min" up={false} base="/net-rating/lineup-ratings" params={{ team: code, from: String(y), to: String(y), phase: keep.phase }} caption="Most-used lineups" /></>}
    </> : <>
      {asc.length > 1 && <div className="mt-6"><RatingsChart title={`${FRANCHISES.find((t) => t.code === code)!.name}: net rating by season`} x={asc.map((t) => label(t.end))} series={[{ name: 'Net rating', values: asc.map((t) => teamRates(t).net) }]} /></div>}
      <TeamList base={base} sp={sp} rows={rows} keep={keep} start="end" size={90} caption="Every season" />
      {phase === 1 && <p className="mt-2 text-xs text-slate-400">Playoff ratings start in {label(FIRST_PBP)}.</p>}
    </>}
  </>
}
function Roster({ y, phase, code, base, sp, keep }: { y: number; phase: 0 | 1; code: string; base: string; sp: Search; keep: Params }) {
  const start: Metric = y >= FIRST_PBP && covered(y, phase) >= 0.85 ? 'diff' : 'net', sort = one(sp.sort) as Metric, metric = FULL.includes(sort) && (!needsPbp(sort) || start === 'diff') ? sort : start, dir = one(sp.dir), up = dir === 'asc' || (dir !== 'desc' && !!METRICS[metric].low)
  const rows = list({ scope: 'season', phase, from: y, to: y, team: code, pos: '', min: 0, find: '', metric, asc: up })
  return <><PlayerTable rows={rows} metric={metric} up={up} base={base} params={keep} caption="Players that season" />{rows.some((r) => r.row.teams.length > 1) && <p className="mt-2 text-xs text-slate-400">Players who changed teams show their whole season.</p>}</>
}

function Rankings({ base, sp }: { base: string; sp: Search }) {
  const r = RANKINGS.find((x) => x.id === one(sp.list)) ?? RANKINGS[0], same = !one(sp.was) || one(sp.was) === r.id, from = int(same ? one(sp.from) : '', r.phase ? FIRST_PBP : FIRST_PLAYERS, NOW_END, r.phase ? FIRST_PBP : LAST_30), min = int(same ? one(sp.min) : '', 0, 50000, r.min), find = one(sp.q).slice(0, 60)
  const all = list({ scope: r.scope, phase: r.phase, from, to: NOW_END, team: '', pos: '', min, find, metric: r.metric, asc: r.asc, champions: r.champions }), { page, pages } = pageOf(sp.page, all.length, SIZE), params: Params = { list: r.id, from: String(from), min: String(min), q: find }
  return <>
    <ul className="mt-6 hidden flex-wrap gap-2 md:flex">{RANKINGS.map((x) => <li key={x.id}><a href={`${base}?list=${x.id}`} aria-current={x.id === r.id ? 'true' : undefined} className={chip(x.id === r.id)}>{x.title}</a></li>)}</ul>
    <form action={base} className={box}><input type="hidden" name="was" value={r.id} /><label className="col-span-2 text-sm">Ranking<select name="list" defaultValue={r.id} className={control}>{RANKINGS.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></label><Find value={find} /><Seasons name="from" text="Since" value={from} low={r.phase ? FIRST_PBP : FIRST_PLAYERS} /><label className="text-sm">Minimum minutes<select name="min" defaultValue={min} className={control}>{[...new Set([...MINS, min])].sort((a, b) => a - b).map((m) => <option key={m} value={m}>{m ? m.toLocaleString('en-US') : 'None: everyone'}</option>)}</select></label><Buttons reset={`${base}?list=${r.id}`} /></form>
    <h2 className={`mt-8 ${h2}`}>{r.title}</h2>
    <p className="mt-1 text-sm text-slate-300">{all.length.toLocaleString('en-US')} {r.scope === 'season' ? 'player seasons' : 'players'} with at least {min.toLocaleString('en-US')} minutes, {label(from)} to {label(NOW_END)}. {needsPbp(r.metric) ? `This is the team’s rating with him on or off the floor, on file since ${label(FIRST_PBP)}.` : 'This is the player’s own rating.'}{r.champions ? ' Regular-season numbers of title-team players.' : ''}</p>
    {all.length ? <PlayerTable rows={all.slice((page - 1) * SIZE, page * SIZE)} metric={r.metric} up={r.asc} base={r.phase ? '/net-rating/playoffs' : '/net-rating/regular-season'} params={{ scope: r.scope, from: String(from), min: String(min) }} caption={r.title} /> : <Empty>No player meets these filters. <a className="underline" href={hrefOf(base, { ...params, min: '0' })}>Try with no minimum</a>.</Empty>}
    {all.slice((page - 1) * SIZE, page * SIZE).some((x) => x.partial) && <p className="mt-2 text-xs text-slate-400">* Played seasons before {label(FIRST_PBP)}, which on/off numbers cannot include.</p>}
    <Pager base={base} params={params} page={page} pages={pages} />
  </>
}

function Estimates({ base, sp }: { base: string; sp: Search }) {
  const y = int(one(sp.season), 1947, FIRST_TEAMS - 1, 0), pool = TEAM_ROWS.filter((t) => t.estimated), codes = [...new Set(pool.map((t) => t.team))].sort((a, b) => nameTeam(a).localeCompare(nameTeam(b))), code = codes.includes(one(sp.team)) ? one(sp.team) : ''
  return <>
    <div className="mt-6 rounded-2xl border border-amber-300/40 bg-amber-300/10 p-4 text-sm text-amber-50"><p><strong>Estimated.</strong> Turnovers and offensive rebounds were not recorded before {label(FIRST_TEAMS)}, so nobody knows the exact possessions. ABO estimates them from shots and free throws. Tested on {ESTIMATE.tested} team seasons where the truth is known, offense and defense were off by {ESTIMATE.miss[0]} points on average, and net rating by {ESTIMATE.miss[2]}. Earlier seasons were sloppier and faster, so the real error may be larger.</p></div>
    <form action={base} className={box}><Seasons name="season" text="Season" value={y || ''} low={1947} high={FIRST_TEAMS - 1} any="All" /><label className="text-sm">Team<select name="team" defaultValue={code} className={control}><option value="">All teams</option>{codes.map((c) => <option key={c} value={c}>{nameTeam(c)}</option>)}</select></label><Buttons reset={base} /></form>
    <TeamList base={base} sp={sp} rows={pool.filter((t) => (!y || t.end === y) && (!code || t.team === code))} keep={{ season: y ? String(y) : '', team: code }} caption="Estimated team ratings" />
    <p className="mt-3 text-sm text-slate-300">Player ratings are not estimated for these years: without turnovers, any number would be a guess.</p>
  </>
}

function Champions({ base, sp }: { base: string; sp: Search }) {
  const find = fold(one(sp.q).slice(0, 60)), rows = TEAM_ROWS.filter((t) => t.phase === 0 && CHAMPIONS.get(t.end) === t.team && (!find || fold(`${nameTeam(t.team)} ${label(t.end)} ${t.end}`).includes(find)))
  const post = new Map(TEAM_ROWS.filter((t) => t.phase === 1).map((t) => [`${t.team}|${t.end}`, teamRates(t).net]))
  return <>
    <form action={base} className="mt-6 flex max-w-xl items-end gap-3"><label className="min-w-0 flex-1 text-sm">Team or year<input name="q" type="search" defaultValue={one(sp.q)} maxLength={60} placeholder="Bulls or 1996" className={control} /></label><button className={submit}>Search</button></form>
    <p className="mt-4 text-sm text-slate-300">{rows.length} champions with a rating, ranked on the regular season. Tap a team for its players and lineups.</p>
    <TeamList base={base} sp={sp} rows={rows} keep={{ q: one(sp.q) }} size={90} caption="Championship teams" extra={{ text: 'Playoff net', title: `Net rating in that title run, since ${label(FIRST_PBP)}`, of: (t) => { const v = post.get(`${t.team}|${t.end}`); return v === undefined ? '—' : `${v > 0 ? '+' : ''}${v.toFixed(1)}` } }} />
    <p className="mt-2 text-xs text-slate-400">Playoff ratings start in {label(FIRST_PBP)}. Teams before {label(FIRST_TEAMS)} are estimates.</p>
  </>
}

function Lines({ base, sp }: { base: string; sp: Search }) {
  const phase = one(sp.phase) === 'playoffs' ? 1 : 0, last = Math.max(...LINEUPS.map((l) => l.end)), from = int(one(sp.from), FIRST_PBP, NOW_END, phase ? FIRST_PBP : last), to = Math.max(from, int(one(sp.to), FIRST_PBP, NOW_END, NOW_END)), team = FRANCHISES.some((t) => t.code === one(sp.team)) ? one(sp.team) : ''
  const low = phase ? 40 : 100, min = int(one(sp.min), 0, 5000, low), words = fold(one(sp.q).slice(0, 60)).split(/\s*,\s*/).filter(Boolean), keys: LineKey[] = ['net', 'o', 'd', 'min', 'g'], sort = keys.includes(one(sp.sort) as LineKey) ? (one(sp.sort) as LineKey) : 'net', dir = one(sp.dir), up = dir === 'asc' || (dir !== 'desc' && sort === 'd')
  const all = LINEUPS.filter((l) => l.phase === phase && l.end >= from && l.end <= to && l.min >= min && (!team || franchise(l.team) === team) && words.every((w) => l.ids.some((i) => fold(nameOf(i)).includes(w)))).sort((a, b) => (up ? 1 : -1) * (a[sort] - b[sort]))
  const { page, pages } = pageOf(sp.page, all.length, SIZE), params: Params = { phase: phase ? 'playoffs' : '', from: String(from), to: String(to), team, min: String(min), q: one(sp.q).slice(0, 60), sort, dir: up ? 'asc' : 'desc' }
  return <>
    <form action={base} className={box}><Find value={one(sp.q)} text="With these players (separate with commas)" /><Teams value={team} /><Phase value={phase} /><Seasons name="from" text="From" value={from} low={FIRST_PBP} /><Seasons name="to" text="To" value={to} low={FIRST_PBP} /><label className="text-sm">Minimum minutes<select name="min" defaultValue={min} className={control}>{[...new Set([low, 100, 200, 300, 500, 1000, min])].filter((m) => m >= low || m === min).sort((a, b) => a - b).map((m) => <option key={m} value={m}>{m.toLocaleString('en-US')}</option>)}</select></label><Buttons reset={base} /></form>
    <p className="mt-6 text-sm text-slate-300">{all.length.toLocaleString('en-US')} five-man units. ABO keeps units with at least {low} minutes together{phase ? ' in one postseason' : ' in one season'}, because smaller samples say little.</p>
    {all.length ? <LineupTable rows={all.slice((page - 1) * SIZE, page * SIZE)} start={(page - 1) * SIZE} sort={sort} up={up} base={base} params={params} caption="Lineup ratings" /> : <Empty>No unit matches. Try more seasons or fewer players.</Empty>}
    <Pager base={base} params={params} page={page} pages={pages} />
  </>
}

function Relative({ base, sp }: { base: string; sp: Search }) {
  const teams = one(sp.kind) === 'teams', from = int(one(sp.from), 1947, NOW_END, LAST_30), to = Math.max(from, int(one(sp.to), 1947, NOW_END, NOW_END)), phase = one(sp.phase) === 'playoffs' ? 1 : 0
  return <>
    <p className="mt-4 flex flex-wrap gap-2"><a href={base} className={chip(!teams && !phase)}>Players</a><a href={`${base}?phase=playoffs`} className={chip(!teams && !!phase)}>Players, playoffs</a><a href={`${base}?kind=teams`} className={chip(teams)}>Teams</a></p>
    {teams ? <><form action={base} className={box}><input type="hidden" name="kind" value="teams" /><Seasons name="from" text="From" value={from} low={1947} /><Seasons name="to" text="To" value={to} low={1947} /><Buttons reset={`${base}?kind=teams`} /></form><TeamList base={base} sp={sp} rows={TEAM_ROWS.filter((t) => t.phase === 0 && t.end >= from && t.end <= to)} keep={{ kind: 'teams', from: String(from), to: String(to) }} caption="Team ratings against the league" start="relO" /><p className="mt-2 text-xs text-slate-400">The league’s own net rating is always zero, so a team’s net rating is already league-relative.</p></>
      : <Players base={base} sp={sp} phase={phase} from={FIRST_PBP} metric="relNet" cols={RELATIVE} keep={phase ? { phase: 'playoffs' } : {}} />}
  </>
}

const BODY = { 'current-season': Current, playoffs: Playoffs, 'by-year': ByYear, 'by-player': ByPlayer, 'by-team': ByTeam, 'historical-rankings': Rankings, 'historical-estimates': Estimates, 'championship-teams': Champions, 'lineup-ratings': Lines, 'league-relative': Relative, 'regular-season': ({ base, sp }: { base: string; sp: Search }) => <Players base={base} sp={sp} phase={0} /> } as const

export default async function View({ params, searchParams }: Props) {
  const { view } = await params, sp = await searchParams, v = VIEWS.find((x) => x.id === view)
  if (!v) notFound()
  const Body = BODY[v.id]
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header>
        <p className="text-sm"><a href="/net-rating" className="underline underline-offset-4">Net Rating</a></p>
        <h1 className="mt-1 text-balance text-3xl font-semibold tracking-tight md:text-5xl">{v.id === 'current-season' ? 'Current Season Net Rating' : v.title}</h1>
        <p className="mt-3 max-w-3xl text-slate-300">{v.detail}.{v.id === 'current-season' && ` Through ${day(THROUGH)}.`}</p>
      </header>
      <Sections current={v.id} />
      <Body base={`/net-rating/${v.id}`} sp={sp} />
      <Guide />
    </main>
  )
}
