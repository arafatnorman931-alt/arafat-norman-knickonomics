import { TeamLogo } from '@/components/media'
import standingsJson from '@/data/feeds/standings.json'

type Row = { team: string; conference: string; rank: number; w: number; l: number; pct: number; diff: number; homeW: number; homeL: number; roadW: number; roadL: number; last10: string; streak: string }
export function Standings() {
  const rows = standingsJson.rows as unknown as Row[]
  if (!rows.length) return <p className="mt-3 text-sm text-slate-300">Standings are added up from final scores, so they appear once the live feed is connected. No record is shown until then. <a href="/data-status" className="underline">Data status</a></p>
  return (
    <div className="mt-3 grid gap-6 lg:grid-cols-2">
      {['East', 'West'].map((c) => (
        <div key={c} className="overflow-x-auto">
          <h3 className="font-semibold">{c}</h3>
          <table className="mt-1 w-full min-w-[460px] text-sm">
            <caption className="sr-only">{c}ern Conference standings</caption>
            <thead className="text-xs text-slate-400"><tr className="border-b border-white/10">{['Team', 'W', 'L', 'Pct', 'Diff', 'Home', 'Road', 'L10', 'Strk'].map((h) => <th key={h} scope="col" className={`py-2 ${h === 'Team' ? 'text-left' : 'text-right'}`}>{h}</th>)}</tr></thead>
            <tbody>{rows.filter((r) => r.conference === c).map((r) => <tr key={r.team} className="border-b border-white/5"><th scope="row" className="py-1.5 text-left font-medium"><span className="flex items-center gap-2"><span className="w-5 text-right tabular-nums text-slate-400">{r.rank}</span><TeamLogo team={r.team} size={20} />{r.team}</span></th>{[r.w, r.l, r.pct.toFixed(3).replace(/^0/, ''), (r.diff > 0 ? '+' : '') + r.diff.toFixed(1), `${r.homeW}-${r.homeL}`, `${r.roadW}-${r.roadL}`, r.last10, r.streak].map((v, i) => <td key={i} className="text-right tabular-nums">{v}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ))}
      <p className="text-xs text-slate-400 lg:col-span-2">Ordered by winning percentage, then point differential. League tiebreak rules are not applied. The NBA Cup final does not count.</p>
    </div>
  )
}
