import { HistoryLink } from '@/components/records/say'
import { seasonLabel, sum, tsPct, type Line } from '@/lib/history/engine'
import { LAST, LIVE_DATE, MODERN, NEIGHBOR_POOL, SOURCE, advancedOf, rowsOf, teamName, type Bio, type Fact } from '@/lib/history/store'

const feet = (h: number) => `${Math.floor(h / 12)}′${h % 12}″`
const day = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
const dash = (v: number | null | undefined, digits = 1) => (v === null || v === undefined || !Number.isFinite(v) ? '—' : v.toFixed(digits))
const Archive = () => <a href={SOURCE.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">{SOURCE.label}</a>
const Modern = () => <a href={MODERN.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">SportsDataverse</a>

export function BioFacts({ bio }: { bio: Bio }) {
  const items: [string, string][] = [
    ['Height', bio.h ? feet(bio.h) : ''], ['Weight', bio.w ? `${bio.w} lb` : ''], ['Born', bio.born ? day(bio.born) : ''], ['College', bio.college ?? ''],
    ['Draft', bio.draft ? `${bio.draft[0]}, round ${bio.draft[1]}${bio.draft[2] ? `, pick ${bio.draft[2]}` : ''} (${teamName(bio.draft[3])})` : ''],
    [`Teams through ${seasonLabel(LAST)}`, bio.teams.map(teamName).join(', ')],
  ]
  return (
    <>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm md:grid-cols-3">
        {items.filter(([, v]) => v).map(([k, v]) => <div key={k} className={k.startsWith('Teams') ? 'col-span-2 md:col-span-3' : ''}><dt className="text-xs text-slate-400">{k}</dt><dd className="mt-0.5">{v}</dd></div>)}
      </dl>
      <p className="mt-3 text-xs text-slate-400">Sources: <Archive /> and <Modern />. The pick number is within the round.</p>
    </>
  )
}

export function FactList({ facts }: { facts: Fact[] }) {
  if (!facts.length) return null
  return (
    <>
      <ul className="mt-5 grid gap-x-8 gap-y-6 md:grid-cols-2">
        {facts.map((f) => (
          <li key={f.kind} data-h={`fact_${f.kind}`} className="border-t border-white/15 pt-4">
            <p className="text-xs text-slate-400">{f.kind} · {f.season}</p>
            <h3 className="mt-1 text-lg font-semibold leading-snug">{f.href ? <HistoryLink href={f.href} label={f.title}>{f.title}</HistoryLink> : f.title}</h3>
            <p className="mt-1 text-sm text-slate-200">{f.text}</p>
            {f.peers.length > 0 && <p className="mt-2 text-sm text-slate-300">Also: {f.peers.map((p, i) => <span key={p.id}>{i > 0 && ', '}<a href={`/player/${p.id}`} className="underline underline-offset-4">{p.name}</a></span>)}</p>}
            <details className="mt-2 text-xs text-slate-400">
              <summary className="min-h-9 cursor-pointer py-2 hover:text-white">How this was checked</summary>
              <dl className="grid gap-1.5 pb-1"><div><dt className="inline text-slate-300">Rule: </dt><dd className="inline">{f.criteria}</dd></div><div><dt className="inline text-slate-300">Covers: </dt><dd className="inline">{f.coverage}</dd></div><div><dt className="inline text-slate-300">Count: </dt><dd className="inline">{f.count}</dd></div><div><dt className="inline text-slate-300">Source: </dt><dd className="inline"><Archive />, counted by ABO</dd></div></dl>
            </details>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-xs text-slate-400">{LIVE_DATE ? `Career rankings and milestones include this season through ${LIVE_DATE}. Everything else is counted from finished seasons, to ${seasonLabel(LAST)}.` : `Counted from every season on file, which ends in ${seasonLabel(LAST)}.`} Later games can change a rank or add players to a list.</p>
    </>
  )
}

export function AdvancedTable({ id }: { id: string }) {
  const rows = rowsOf(id, 0)
  const cols = ['PER', 'TS%', 'eFG%', 'USG%', 'AST%', 'REB%', 'TOV%', 'PTS/100', 'REB/100', 'AST/100']
  const pct = (v: number | null) => (v === null ? '—' : (v * 100).toFixed(1))
  return (
    <>
      <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[820px] text-sm">
        <caption className="sr-only">Regular-season advanced statistics by season</caption>
        <thead className="text-xs text-slate-400"><tr className="border-b border-white/10"><th scope="col" className="sticky left-0 bg-slate-950 py-2 pr-2 text-left">Season</th><th scope="col" className="px-2 text-left">Team</th>{cols.map((c) => <th key={c} scope="col" className="px-2 text-right">{c}</th>)}</tr></thead>
        <tbody>{rows.map((r) => { const a = advancedOf(r); return (
          <tr key={r.end} className="border-b border-white/5"><th scope="row" className="sticky left-0 whitespace-nowrap bg-slate-950 py-2 pr-2 text-left font-medium">{seasonLabel(r.end)}</th><td className="px-2">{r.team === 'TOT' ? 'Multiple' : r.team}</td>
            {[dash(a.per), pct(a.ts), pct(a.efg), dash(a.usg), dash(a.astPct), dash(a.trbPct), dash(a.tovPct), dash(a.per100?.pts), dash(a.per100?.trb), dash(a.per100?.ast)].map((v, i) => <td key={i} className="px-2 text-right tabular-nums">{v}</td>)}</tr>) })}</tbody>
      </table></div>
      <p className="mt-2 text-xs text-slate-400">ABO’s calculation from <Archive /> and <Modern /> totals, using published formulas. Small differences from other sites are normal. PER starts in 1977–78, when turnovers were first kept. A dash means the inputs were not recorded, or the season was split between teams. Win shares, box plus/minus, VORP and individual offensive and defensive ratings are not calculated. <a href="/methodology#history" className="underline underline-offset-4">Formulas</a></p>
    </>
  )
}

export function Neighbors({ id, name, list }: { id: string; name: string; list: { id: string; name: string; line: Line }[] }) {
  const all = [{ id, name, line: sum(rowsOf(id, 0)) }, ...list]
  const rate = (l: Line, k: 'pts' | 'trb' | 'ast') => dash((l[k] ?? 0) / l.g)
  return (
    <>
      <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[420px] text-sm">
        <thead className="text-xs text-slate-400"><tr className="border-b border-white/10"><th scope="col" className="py-2 text-left">Player</th>{['G', 'PTS', 'REB', 'AST', 'TS%'].map((h) => <th key={h} scope="col" className="px-2 text-right">{h}</th>)}</tr></thead>
        <tbody>{all.map((x, i) => <tr key={x.id} className="border-b border-white/5"><th scope="row" className="py-2 text-left font-medium">{i === 0 ? x.name : <a href={`/player/${x.id}`} className="inline-flex min-h-9 items-center underline underline-offset-4">{x.name}</a>}</th>{[x.line.g.toLocaleString('en-US'), rate(x.line, 'pts'), rate(x.line, 'trb'), rate(x.line, 'ast'), dash((tsPct(x.line) ?? NaN) * 100)].map((v, j) => <td key={j} className="px-2 text-right tabular-nums">{v}</td>)}</tr>)}</tbody>
      </table></div>
      <p className="mt-2 text-xs text-slate-400">Closest of {NEIGHBOR_POOL.toLocaleString('en-US')} players by per-36-minute production, shooting and minutes through {seasonLabel(LAST)}. Needs 200 games, all since 1979–80. It compares style and output, not greatness.</p>
    </>
  )
}
