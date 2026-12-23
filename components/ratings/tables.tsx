// Server tables for the Net Rating pages. Column headings are links that sort.
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { franchiseAbbr } from '@/lib/media'
import { CHAMPIONS, METRICS, franchise, label, leagueRating, nameOf, nameTeam, show, teamRates, type Lineup, type Listed, type Metric, type TeamRow } from '@/lib/ratings/store'

export type Params = Record<string, string>
export const hrefOf = (base: string, params: Params) => { const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v)); return q.size ? `${base}?${q}` : base }
const signed = (v: number | null) => (v === null ? '—' : `${v > 0.049 ? '+' : ''}${v.toFixed(1)}`.replace('-0.0', '0.0').replace('-', '−'))
const head = 'whitespace-nowrap px-2.5 py-2 text-right text-xs font-medium text-slate-300'
const cell = 'whitespace-nowrap px-2.5 py-2 text-right tabular-nums'
const first = 'sticky left-0 z-10 bg-slate-950 px-3 py-2 text-left'
const wrap = 'relative mt-4 overflow-x-auto rounded-2xl border border-white/15 bg-slate-950/80'

function Sort({ text, title, k, on, up, base, params, natural }: { text: string; title: string; k: string; on: boolean; up: boolean; base: string; params: Params; natural: 'asc' | 'desc' }) {
  const next = on ? (up ? 'desc' : 'asc') : natural
  return <th scope="col" aria-sort={on ? (up ? 'ascending' : 'descending') : undefined} className={head}><a href={hrefOf(base, { ...params, sort: k, dir: next, page: '' })} title={title} className={`inline-flex min-h-9 items-center gap-1 hover:text-white ${on ? 'font-semibold text-white' : ''}`}>{text}{on && <span aria-hidden="true">{up ? '▲' : '▼'}</span>}</a></th>
}

export const FULL: Metric[] = ['g', 'min', 'poss', 'ortg', 'drtg', 'net', 'onO', 'onD', 'onNet', 'offO', 'offD', 'offNet', 'diff', 'relNet']
export const RELATIVE: Metric[] = ['g', 'min', 'relO', 'relD', 'relNet', 'onO', 'onD', 'onNet', 'diff']
export function PlayerTable({ rows, metric, up, base, params, cols = FULL, caption }: { rows: Listed[]; metric: Metric; up: boolean; base: string; params: Params; cols?: Metric[]; caption: string }) {
  const order: Metric[] = [metric, ...cols.filter((c) => c !== metric)] // the sorted number sits beside the name, so a phone shows it without scrolling
  return (
    <div className={wrap} tabIndex={0} role="region" aria-label={caption}>
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-white/15"><tr><th scope="col" className={`${first} text-xs font-medium text-slate-300`}>Player</th>{order.map((c) => <Sort key={c} text={METRICS[c].short} title={METRICS[c].name} k={c} on={c === metric} up={up} base={base} params={params} natural={METRICS[c].low ? 'asc' : 'desc'} />)}</tr></thead>
        <tbody className="divide-y divide-white/10">
          {rows.map((x) => {
            const code = x.row.teams[x.row.teams.length - 1]
            return <tr key={`${x.row.id}|${x.first}`} className="hover:bg-white/5">
              <th scope="row" className={`${first} font-normal`}><a href={`/net-rating/by-player?player=${x.row.id}`} className="flex w-44 items-center gap-2 sm:w-64">
                <span className="w-7 shrink-0 text-right text-xs tabular-nums text-slate-400">{x.rank}</span>
                <span className="hidden sm:block"><PlayerHeadshot id={`nba-${x.row.id}`} name={nameOf(x.row.id)} team={franchiseAbbr(code) ?? undefined} size={32} /></span>
                <span className="min-w-0"><span className="block truncate font-medium">{nameOf(x.row.id)}</span><span className="block truncate text-xs text-slate-400">{x.first === x.last ? label(x.first) : `${label(x.first)} to ${label(x.last)}`}{x.first === x.last && ` · ${x.row.teams.join(', ')}`}{x.partial ? ' *' : ''}</span></span>
              </a></th>
              {order.map((c) => <td key={c} className={`${cell} ${c === metric ? 'text-base font-semibold text-white' : 'text-slate-200'}`}>{show(c, x.rates[c])}</td>)}
            </tr>
          })}
        </tbody>
      </table>
    </div>
  )
}

export type TeamKey = 'net' | 'o' | 'd' | 'relO' | 'relD' | 'w' | 'end'
export const teamValue = (t: TeamRow, k: TeamKey) => { const r = teamRates(t), l = leagueRating(t.end, t.phase) ?? 0; return { net: r.net, o: r.o, d: r.d, relO: r.o - l, relD: r.d - l, w: t.w / Math.max(1, t.w + t.l), end: t.end }[k] }
export const TEAM_KEYS: { k: TeamKey; text: string; title: string; low?: boolean }[] = [
  { k: 'net', text: 'Net', title: 'Net rating' }, { k: 'o', text: 'ORtg', title: 'Offensive rating' }, { k: 'd', text: 'DRtg', title: 'Defensive rating', low: true },
  { k: 'relO', text: 'Rel. ORtg', title: 'Offense against the league average' }, { k: 'relD', text: 'Rel. DRtg', title: 'Defense against the league average', low: true }, { k: 'w', text: 'W-L', title: 'Won and lost' }, { k: 'end', text: 'Season', title: 'Season' },
]
export const sortTeams = (rows: TeamRow[], k: TeamKey, up: boolean) => [...rows].sort((a, b) => (up ? 1 : -1) * (teamValue(a, k) - teamValue(b, k)) || b.end - a.end)
export function TeamTable({ rows, start = 0, sort, up, base, params, caption, extra }: { rows: TeamRow[]; start?: number; sort: TeamKey; up: boolean; base: string; params: Params; caption: string; /** One more column, such as the playoff rating. */ extra?: { text: string; title: string; of: (t: TeamRow) => string } }) {
  return (
    <div className={wrap} tabIndex={0} role="region" aria-label={caption}>
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-white/15"><tr><th scope="col" className={`${first} text-xs font-medium text-slate-300`}>Team</th>{TEAM_KEYS.map((c) => <Sort key={c.k} text={c.text} title={c.title} k={c.k} on={c.k === sort} up={up} base={base} params={params} natural={c.low ? 'asc' : 'desc'} />)}{extra && <th scope="col" title={extra.title} className={head}>{extra.text}</th>}<th scope="col" className={head}>Poss. per game</th></tr></thead>
        <tbody className="divide-y divide-white/10">
          {rows.map((t, i) => {
            const r = teamRates(t), v = (k: TeamKey) => teamValue(t, k), hot = (k: TeamKey) => (k === sort ? 'font-semibold text-white' : 'text-slate-200'), won = CHAMPIONS.get(t.end) === t.team
            return <tr key={`${t.team}${t.end}${t.phase}`} className="hover:bg-white/5">
              <th scope="row" className={`${first} font-normal`}><a href={hrefOf('/net-rating/by-team', { team: franchise(t.team), season: String(t.end), phase: t.phase ? 'playoffs' : '' })} className="flex w-44 items-center gap-2 sm:w-72">
                <span className="w-7 shrink-0 text-right text-xs tabular-nums text-slate-400">{start + i + 1}</span><TeamLogo team={t.team} size={26} />
                <span className="min-w-0"><span className="block font-medium leading-tight">{nameTeam(t.team)}</span><span className="block text-xs text-slate-400">{label(t.end)}{won ? ' · Champion' : ''}{t.estimated ? ' · Estimated' : ''}</span></span></a></th>
              <td className={`${cell} text-base ${hot('net')}`}>{signed(r.net)}</td><td className={`${cell} ${hot('o')}`}>{r.o.toFixed(1)}</td><td className={`${cell} ${hot('d')}`}>{r.d.toFixed(1)}</td>
              <td className={`${cell} ${hot('relO')}`}>{signed(v('relO'))}</td><td className={`${cell} ${hot('relD')}`}>{signed(v('relD'))}</td><td className={`${cell} ${hot('w')}`} title={t.g < t.w + t.l ? `Rating covers ${t.g} games` : undefined}>{t.w}-{t.l}{t.g < t.w + t.l ? '*' : ''}</td><td className={`${cell} ${hot('end')}`}>{label(t.end)}</td>
              {extra && <td className={`${cell} text-slate-200`}>{extra.of(t)}</td>}<td className={`${cell} text-slate-200`}>{(t.poss / Math.max(1, t.g)).toFixed(1)}</td>
            </tr>
          })}
        </tbody>
      </table>
      {rows.some((t) => t.g < t.w + t.l) && <p className="px-3 py-2 text-xs text-slate-400">* A few of that season’s box scores are missing, so the rating covers fewer games than the record.</p>}
    </div>
  )
}

export type LineKey = 'net' | 'o' | 'd' | 'min' | 'g'
export function LineupTable({ rows, start = 0, sort, up, base, params, caption }: { rows: Lineup[]; start?: number; sort: LineKey; up: boolean; base: string; params: Params; caption: string }) {
  const cols: [LineKey, string, string, 'asc' | 'desc'][] = [['net', 'Net', 'Net rating', 'desc'], ['min', 'MIN', 'Minutes together', 'desc'], ['o', 'ORtg', 'Offensive rating', 'desc'], ['d', 'DRtg', 'Defensive rating', 'asc'], ['g', 'G', 'Games', 'desc']]
  return (
    <div className={wrap} tabIndex={0} role="region" aria-label={caption}>
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-white/15"><tr><th scope="col" className={`${first} text-xs font-medium text-slate-300`}>Lineup</th>{cols.map(([k, text, title, natural]) => <Sort key={k} text={text} title={title} k={k} on={k === sort} up={up} base={base} params={params} natural={natural} />)}<th scope="col" className={head}>POSS</th></tr></thead>
        <tbody className="divide-y divide-white/10">
          {rows.map((l, i) => <tr key={`${l.team}${l.end}${l.phase}${l.ids.join()}`} className="hover:bg-white/5">
            <th scope="row" className={`${first} font-normal`}><div className="flex w-52 items-start gap-2 sm:w-[30rem]"><span className="w-7 shrink-0 text-right text-xs tabular-nums text-slate-400">{start + i + 1}</span><TeamLogo team={l.team} size={26} />
              <span className="min-w-0 leading-snug">{l.ids.map((id, k) => <span key={id}>{k > 0 && ', '}<a href={`/net-rating/by-player?player=${id}`} className="font-medium hover:underline">{nameOf(id)}</a></span>)}<span className="mt-0.5 block text-xs text-slate-400">{l.team} · {label(l.end)}</span></span></div></th>
            <td className={`${cell} text-base font-semibold`}>{signed(l.net)}</td><td className={cell}>{l.min.toLocaleString('en-US')}</td><td className={cell}>{l.o.toFixed(1)}</td><td className={cell}>{l.d.toFixed(1)}</td><td className={cell}>{l.g}</td><td className={cell}>{l.poss.toLocaleString('en-US')}</td>
          </tr>)}
        </tbody>
      </table>
    </div>
  )
}
