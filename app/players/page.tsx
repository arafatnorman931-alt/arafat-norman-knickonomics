'use client'
import { useEffect, useState } from 'react'
import { PlayerHeadshot } from '@/components/media'
import { names as checkedNames, records as checkedRecords, type SalaryRecord } from '@/lib/salary-records'
import { DataStamp } from '@/components/data/data-stamp'
import { championSeasons } from '@/lib/champions'
import { LEAGUE, LEAGUE_ROWS, LEAGUE_SEASON } from '@/lib/league/store'
import { franchiseAbbr } from '@/lib/media'
import { sumNow, toNow } from '@/lib/cpi'
import { CpiNote, SalaryPair } from '@/components/salary/salary-now'
import { useSalaries } from '@/components/salary/use-salaries'
import { useDeferredValue } from 'react'
import { REVIEWED_CURRENT_CONTRACTS } from '@/lib/reviewed-facts'
import { CURRENT_CAP_SEASON, SALARY_CAP_SOURCE, capShare, seasonForEndYear, toCurrentCapDollars } from '@/lib/salary-cap'

const fmt = (n: number) => '$' + Math.round(n).toLocaleString('en-US')

function Player({ name, setName }: { name: string; setName: (v: string) => void }) {
  const [start, setStart] = useState(1985)
  const [end, setEnd] = useState(2027)
  const allNames = useSalaries<string[]>('/api/salaries/names').data, names = allNames ?? checkedNames
  const asked = useDeferredValue(name.trim()), known1 = names.find((n) => n.toLowerCase() === asked.toLowerCase())
  const full = useSalaries<SalaryRecord[]>(allNames && known1 ? `/api/pay?name=${encodeURIComponent(known1)}` : null).data
  // The checked records show at once; the full list replaces them when it arrives.
  const have = new Set((full ?? []).map((r) => r.year)), mine = checkedRecords.filter((p) => p.name.toLowerCase() === name.trim().toLowerCase())
  const records = full?.length && full[0].name.toLowerCase() === name.trim().toLowerCase() ? [...full, ...mine.filter((p) => !have.has(p.year))] : mine
  const matches = records.filter((p) => p.name.toLowerCase() === name.trim().toLowerCase() && p.year >= start && p.year <= end).sort((a, b) => a.year - b.year)
  const known = matches.filter((p) => p.verified && typeof p.salary === 'number')
  const unverified = matches.filter((p) => !p.verified && p.salary !== null)
  const total = known.reduce((sum, p) => sum + (p.salary ?? 0), 0)
  const adjusted = sumNow(known.map((p) => ({ amount: p.salary!, year: p.year })))
  const capTotal = known.reduce((sum, p) => sum + (toCurrentCapDollars(p.salary, p.season) ?? 0), 0)
  const allCapKnown = known.every((p) => capShare(p.salary, p.season) !== null)
  const bref = matches.find((m) => m.bref)?.bref
  return (
    <article className="min-w-0 rounded-xl border border-white/15 bg-slate-950/80 p-3 md:p-6">
      <label className="block text-sm font-semibold">
        NBA player name
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Search or enter any NBA player" className="mt-2 w-full rounded-lg border border-white/20 bg-slate-950 p-3 text-base" />
      </label>
      <select aria-label="Choose a player from existing records" value={names.includes(name) ? name : ''} onChange={(e) => setName(e.target.value)} className="mt-2 w-full rounded-lg border border-white/20 bg-slate-950 p-2 text-base">
        <option value="">Choose from existing records</option>
        {names.filter((n) => !name || names.includes(name) || n.toLowerCase().includes(name.toLowerCase())).map((n) => <option key={n}>{n}</option>)}
      </select>
      <div className="mt-5 flex items-center gap-3">
        {name.trim() && <PlayerHeadshot id={bref ?? name} name={name} size={56} />}
        <h2 className="min-w-0 break-words text-xl font-bold">{name || 'Select a player'}</h2>
      </div>
      {name.trim() && (
        <>
          <p className="mt-3 text-sm text-slate-300">Available salary records below are individual reported season amounts, including scheduled current contracts. Full career earnings, take-home pay and guarantees are not implied.</p>
          <div className="mt-3 flex flex-wrap gap-3 text-sm">
            <a className="underline" href={'https://www.google.com/search?q=' + encodeURIComponent(name + ' NBA salary history')} target="_blank" rel="noreferrer">Find salary records</a>
            <a className="underline" href={'https://www.google.com/search?q=' + encodeURIComponent(name + ' NBA contract history Spotrac SalarySwish')} target="_blank" rel="noreferrer">Find contracts</a>
          </div>
        </>
      )}
      <div className="mt-4 grid gap-2 md:grid-cols-2">
        {([['Starting year', start, setStart], ['Ending year', end, setEnd]] as const).map(([label, value, set]) => (
          <label key={label} className="text-sm">
            {label}
            <select className="block w-full rounded border border-white/20 bg-slate-950 p-2 text-base" value={value} onChange={(e) => set(Number(e.target.value))}>
              {Array.from({ length: 81 }, (_, i) => 1947 + i).filter((y) => (label === 'Starting year' ? y <= end : y >= start)).map((y) => <option key={y}>{y}</option>)}
            </select>
          </label>
        ))}
      </div>
      <div className="mt-4 space-y-1 rounded-lg border border-white/15 p-3 text-sm">
        <p className="font-medium">Total for these seasons</p>
        {known.length ? <SalaryPair amount={total} now={adjusted} /> : <p>Unavailable</p>}
        <p>Average verified salary: {known.length ? fmt(total / known.length) : 'Unavailable'}</p>
        <p>In {CURRENT_CAP_SEASON} cap dollars: {known.length && allCapKnown ? fmt(capTotal) : 'Unavailable'} <span className="text-xs text-slate-400">(Estimated)</span></p>
        <p className="text-slate-400">
          {new Set(known.map((p) => p.year)).size} of {end - start + 1} selected seasons have verified figures. Missing seasons are not zero.
          {unverified.length > 0 && ` ${unverified.length} unverified figure${unverified.length === 1 ? ' is' : 's are'} listed below but excluded from totals.`}
        </p>
      </div>
      <h3 className="mt-5 font-semibold">Available season salaries</h3>
      {matches.length === 0 ? (
        <p className="mt-2 text-sm text-slate-400">No matching salary records in the current dataset.</p>
      ) : (
        matches.map((p) => {
          const share = capShare(p.salary, p.season)
          return (
            <div key={p.season + ':' + p.name} className="mt-3 border-t border-white/10 pt-3 text-sm">
              <p className="font-semibold">{p.season} · {p.team}</p>
              <p>
                Original Salary: {p.salary === null ? 'Not verified' : fmt(p.salary)}
                {!p.verified && p.salary !== null && <span className="ml-2 rounded-full border border-amber-300/40 bg-amber-300/10 px-2 py-0.5 text-[11px] text-amber-200">Unverified</span>}
              </p>
              <p className="font-semibold text-sky-300">Salary Now: {p.salary === null ? 'Not verified' : toNow(p.salary, p.year) === null ? 'No CPI on file' : fmt(toNow(p.salary, p.year)!)}</p>
              {share !== null && p.salary !== null && <p className="text-slate-300">{(share * 100).toFixed(1)}% of cap · {fmt(toCurrentCapDollars(p.salary, p.season)!)} in {CURRENT_CAP_SEASON} cap $</p>}
              {p.note && <p className="text-xs text-amber-200/80">{p.note}</p>}
              <a className="text-xs underline" href={p.source} target="_blank" rel="noreferrer">{p.verified ? 'Salary source' : 'Player page'}</a>{p.corroboration&&<> · <a className="text-xs underline" href={p.corroboration} target="_blank" rel="noreferrer">Corroborating reference</a></>}
            </div>
          )
        })
      )}
    </article>
  )
}

export default function PlayersPage() {
  const [left, setLeft] = useState('Stephen Curry')
  const [right, setRight] = useState('Chris Paul')
  // Career profiles link here with ?player=Name.
  useEffect(() => { const p = new URLSearchParams(window.location.search).get('player'); if (p) setLeft(p) }, [])
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 md:px-8">
      <nav className="flex flex-wrap gap-4 text-sm">
        <a href="/champions" className="underline">Championship dashboard</a>
        <a href="/fifty-forty-ninety" className="underline">50–40–90 Club</a>
        <span aria-current="page">NBA Player Financial Database</span>
      </nav>
      <h1 className="mt-8 text-3xl font-bold md:text-5xl">NBA Player Financial Database</h1>
      <p className="mt-3 text-slate-300">
        Compare any two NBA players by name. Choose independent career periods, including two periods for the same player.
        Salaries go back to 1990–91, and further for some stars. Missing seasons are marked, never counted as zero.
      </p>
      <DataStamp ids={['contracts', 'finances']} className="mt-5" />
      <div className="mt-6 grid grid-cols-2 gap-2 md:gap-6">
        <Player name={left} setName={setLeft} />
        <Player name={right} setName={setRight} />
      </div>
      <CpiNote current className="mt-5" />
      <p className="mt-2 text-xs text-slate-400">
        Amounts in US dollars. Cap dollars apply each salary&apos;s share of that
        season&apos;s cap to the {CURRENT_CAP_SEASON} cap (<a className="underline" href={SALARY_CAP_SOURCE.url} target="_blank" rel="noreferrer">cap history</a>). Available season
        salaries are not complete career earnings. Photos: NBA.com.
      </p>
    </main>
  )
}

