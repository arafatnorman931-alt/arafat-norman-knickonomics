'use client'

import { useState } from 'react'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { Chance, Parts } from '@/components/awards/race/bits'

type C = { key: string; name: string; team: string; rank: number; prev: number | null; score: number; chance: number | null; over: boolean; parts: Record<string, number> }
export function Compare({ list, weights, coach }: { list: C[]; weights: Record<string, number>; coach: boolean }) {
  const [a, setA] = useState(0), [b, setB] = useState(1), x = list[a], y = list[b]
  const side = (c: C, i: number, set: (n: number) => void, label: string) => (
    <div className="flex min-w-0 flex-col gap-2">
      <label className="text-base text-slate-400">{label}<select value={i} onChange={(e) => set(Number(e.target.value))} className="mt-1 block h-11 w-full rounded border border-white/25 bg-[#0d1117] px-2 text-lg text-white">{list.map((o, n) => <option key={o.key} value={n}>{o.rank}. {o.name}</option>)}</select></label>
      <p className="flex items-center gap-3">{coach ? <TeamLogo team={c.team} size={52} /> : <PlayerHeadshot id={`nba-${c.key}`} nbaId={Number(c.key)} name={c.name} team={c.team} size={56} />}<span><span className="block text-3xl font-bold leading-none tabular-nums">{c.score.toFixed(1)}</span><span className="text-base text-slate-400">score</span></span>{c.chance !== null && <span className="ml-auto text-right"><Chance c={c} /><span className="block text-base text-slate-400">chance</span></span>}</p>
    </div>)
  return <div><div className="mb-5 grid grid-cols-2 gap-4">{side(x, a, setA, 'Candidate')}{side(y, b, setB, 'Against')}</div><Parts parts={x.parts} weights={weights} other={{ me: x.name, name: y.name, parts: y.parts }} /></div>
}
