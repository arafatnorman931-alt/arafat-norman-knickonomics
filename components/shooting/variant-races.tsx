'use client'

import { useMemo, useState } from 'react'
import { PlayerHeadshot } from '@/components/media'
import { KINDS, KIND_LABEL, fmtPct, pctOf } from '@/lib/shooting/core'
import { currentSeasons } from '@/lib/shooting/data'
import { VARIANTS, variantRace } from '@/lib/shooting/variants'

export function VariantRaces() {
  const [id, setId] = useState(VARIANTS[0].id)
  const v = VARIANTS.find((x) => x.id === id)!
  const rows = useMemo(() => variantRace(currentSeasons(), v), [v])
  const inside = rows.filter((r) => r.member).length
  return (
    <div>
      <div role="group" aria-label="Shooting club" className="flex flex-wrap gap-2">{VARIANTS.map((x) => <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => setId(x.id)} className={`min-h-11 rounded-full border px-4 text-sm ${x.id === id ? 'border-[var(--team-accent)] bg-white/10' : 'border-white/20'}`}>{x.label}</button>)}</div>
      <p className="mt-3 text-sm text-slate-300">{v.note} {inside === 0 ? 'No player on pace to qualify is there now.' : `${inside} player${inside === 1 ? ' is' : 's are'} there now.`}</p>
      <ol className="mt-2 divide-y divide-white/10">
        {rows.slice(0, 10).map((r, i) => (
          <li key={r.row.playerId} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-3 gap-y-2 py-3 sm:grid-cols-[1.5rem_minmax(0,1fr)_minmax(0,1.4fr)] sm:items-center">
            <span className="text-right tabular-nums text-slate-400">{i + 1}</span>
            <span className="flex min-w-0 items-center gap-2"><PlayerHeadshot id={r.row.playerId} name={r.row.name} team={r.row.team} size={34} /><span className="min-w-0"><span className="block truncate font-medium">{r.row.name}</span><span className={`text-xs ${r.member ? 'text-emerald-300' : 'text-slate-400'}`}>{r.member ? 'At or above all three' : `${r.short.toFixed(1)} points short`}</span></span></span>
            <dl className="col-start-2 grid grid-cols-3 gap-2 text-sm sm:col-start-3">{KINDS.map((k) => <div key={k}><dt className="text-[11px] text-slate-400">{KIND_LABEL[k]}</dt><dd className="tabular-nums"><span className="font-semibold">{fmtPct(pctOf(r.row, k))}</span><span className="block text-xs text-slate-400">{r.need[k] === 0 ? 'there' : `${r.need[k]} in a row`}</span></dd></div>)}</dl>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-xs text-slate-400">Unofficial: the NBA recognises none of these. Only players on pace for the 300 FG, 82 3P and 125 FT minimums are ranked. “In a row” counts straight makes of that shot type alone.</p>
    </div>
  )
}
