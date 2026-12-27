'use client'

import { useEffect, useMemo, useState } from 'react'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { DataStamp } from '@/components/data/data-stamp'
import { CommunityPolls } from '@/components/awards/community-poll'
import { AwardWinners } from '@/components/awards/winners'
import { HistoryLink } from '@/components/records/say'
import { RankingBadge } from '@/components/awards/ranking-badge'
import { allScored, careerLeaders, racesByMargin, seasonsLoaded } from '@/lib/awards/analysis'
import { AWARD_DATA_RETRIEVED } from '@/lib/awards/history'
import { fmtHundredths } from '@/lib/awards/percentages'
import { AWARD_WINNERS } from '@/lib/awards/winners'
import { awardHref, wonIn } from '@/lib/awards/lists'
import { nbaPersonId } from '@/lib/media'
import { listHref } from '@/lib/records/links'
import { returning } from '@/lib/records/return'
import { AWARDS, type AwardId } from '@/lib/awards/types'

const pct1 = (x: number) => `${(x * 100).toFixed(1)}%`

/** `lines` says which averages have a list that agrees with them. See lib/awards/lines.ts. */
export function AwardsCenter({ lines }: { lines: Record<string, string> }) {
  const votes = useMemo(() => allScored(), [])
  const [award, setAward] = useState<AwardId>('mvp')
  const seasons = seasonsLoaded(award)
  const [season, setSeason] = useState<string>(seasons[0] ?? '')

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const a = q.get('award') as AwardId | null
    if (a && AWARDS.some((x) => x.id === a)) setAward(a)
    const s = q.get('season')
    if (s) setSeason(s)
    const l = returning()
    if (l?.key.startsWith('vote-') && l.tab) { const [x, y] = l.tab.split('|'); if (AWARDS.some((z) => z.id === x)) { setAward(x as AwardId); setSeason(y) } }
  }, [])
  useEffect(() => {
    if (!seasonsLoaded(award).includes(season)) setSeason(seasonsLoaded(award)[0] ?? '')
  }, [award, season])

  const info = AWARDS.find((a) => a.id === award)!
  const vote = votes.find((v) => v.award === award && v.season === season)
  const leaders = careerLeaders(award, votes)
  const races = racesByMargin(award, votes), tab = `${award}|${season}`
  const line = (c: { id: string; name: string; pts: number; trb: number; ast: number }) => {
    const id = nbaPersonId(c.id), y = Number(season.slice(0, 4)) + 1, has = lines[`${id}|${y}`] ?? ''
    return ([['p', c.pts, 'season-avg-pts', 'points'], ['r', c.trb, 'season-avg-trb', 'rebounds'], ['a', c.ast, 'season-avg-ast', 'assists']] as const).map(([k, v, board, word], i) => <span key={k}>{i ? '/' : ''}{has.includes(k) ? <HistoryLink href={listHref({ board, focus: String(id), y })} label={`${season} ${info.name} vote`}>{v.toFixed(1)}<span className="sr-only"> {word}, {c.name}</span></HistoryLink> : v.toFixed(1)}</span>)
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6" aria-labelledby="legend-h">
        <h2 id="legend-h" className="text-lg font-semibold">Four kinds of ranking, never mixed</h2>
        <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          {(['official', 'expert', 'analytical', 'community'] as const).map((k) => (
            <li key={k} className="flex items-start gap-2"><RankingBadge kind={k} /><span className="text-slate-300">{
              { official: 'What the NBA’s voting panel actually decided.', expert: 'A named outlet’s ranking, such as NBA.com’s MVP ladder.', analytical: 'ABO’s award races, calculated from statistics.', community: 'Visitors’ votes, one per signed-in person.' }[k]
            }</span></li>
          ))}
        </ul>
      </section>

      <DataStamp ids={['awards', 'award-winners', 'award-votes', 'community']} />

      <section className="rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6" aria-labelledby="fan-h">
        <h2 id="fan-h" className="mb-3 text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Fan vote</h2>
        <CommunityPolls />
      </section>

      <div id="winners" className="scroll-mt-24" />
      <AwardWinners votesFor={(a, s) => (seasonsLoaded(a).includes(s) ? () => { setAward(a); setSeason(s); document.getElementById('votes')?.scrollIntoView({ behavior: 'smooth' }) } : null)} />

      <section id="votes" className="scroll-mt-24 rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6" aria-labelledby="hist-h">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="hist-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Full vote counts</h2>
            <p className="mt-1 text-sm text-slate-300">Every candidate who received a vote. <RankingBadge kind="official" /></p>
          </div>
          <div className="grid w-full gap-2 sm:flex sm:w-auto sm:flex-wrap">
            <label className="min-w-0 text-sm">Award
              <select value={award} onChange={(e) => setAward(e.target.value as AwardId)} className="mt-1 block h-11 w-full max-w-full rounded-lg border border-white/20 bg-slate-950 px-2 text-base sm:w-auto">
                {AWARDS.map((a) => <option key={a.id} value={a.id}>{a.name}{seasonsLoaded(a.id).length ? '' : AWARD_WINNERS[a.id] ? ' (winners only)' : ' (not on file)'}</option>)}
              </select>
            </label>
            <label className="text-sm">Season
              <select value={season} onChange={(e) => setSeason(e.target.value)} disabled={!seasons.length} className="mt-1 block h-11 rounded-lg border border-white/20 bg-slate-950 px-2 text-base">
                {seasons.length ? seasons.map((s) => <option key={s}>{s}</option>) : <option>None loaded</option>}
              </select>
            </label>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-400">{info.trophy ? `${info.trophy}. ` : ''}Eligibility: {info.eligibility}{info.ballot ? ` Ballot points: ${(vote?.ballot ?? info.ballot).join('-')}.` : ''}</p>

        {!vote ? (
          <p className="mt-4 rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-slate-300">
            Full vote counts for {info.name} are not loaded{AWARD_WINNERS[info.id] ? ', only the winners above' : ', and neither are its winners'}. Seasons are added only from complete published records.
          </p>
        ) : (
          <>
            <div className="mt-4 flex flex-wrap gap-3 text-sm">
              <span className="rounded-full border border-white/15 px-3 py-1">{vote.completeness.voters} voters</span>
              <span className="rounded-full border border-white/15 px-3 py-1">{vote.completeness.listedPoints.toLocaleString()} points distributed</span>
              {vote.marginPoints !== null && <span className="rounded-full border border-white/15 px-3 py-1">Winning margin {vote.marginPoints} pts ({pct1(vote.marginOfMax!)} of max)</span>}
              <span className={`rounded-full border px-3 py-1 ${vote.completeness.complete ? 'border-emerald-300/40 text-emerald-200' : 'border-amber-300/40 text-amber-200'}`}>
                {vote.completeness.complete ? 'Complete record' : 'Incomplete record — percentages withheld'}
              </span>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm sm:min-w-[640px]">
                <caption className="sr-only">{season} {info.name} voting</caption>
                <thead className="text-xs uppercase tracking-wide text-slate-400">
                  <tr className="border-b border-white/10">
                    <th scope="col" className="py-2 pr-2">#</th>
                    <th scope="col" className="py-2 pr-3">Candidate</th>
                    <th scope="col" className="py-2 pr-3 text-right">1st</th>
                    <th scope="col" className="py-2 pr-3 text-right">Points</th>
                    <th scope="col" className="py-2 pr-3 text-right" title="Points ÷ all points distributed (largest remainder, sums to 100.00%)">Vote share</th>
                    <th scope="col" className="hidden py-2 pr-3 text-right sm:table-cell" title="Points ÷ maximum possible (Basketball-Reference 'Share')">Of max</th>
                    <th scope="col" className="hidden py-2 text-right sm:table-cell">G · PTS/REB/AST</th>
                  </tr>
                </thead>
                <tbody>
                  {vote.candidates.map((c) => (
                    <tr key={c.id} data-h={`vote-${c.id}`} data-tab={tab} className={`border-b border-white/5 ${c.position === 1 ? 'bg-emerald-300/5' : ''}`}>
                      <td className="py-2 pr-2 tabular-nums text-slate-400">{c.rank}</td>
                      <td className="py-2 pr-3">
                        <span className="flex items-center gap-2">
                          <PlayerHeadshot id={c.id} name={c.name} team={c.team} size={32} />
                          <span>
                            <span className="block font-medium">{c.name}</span>
                            <span className="flex items-center gap-1 text-xs text-slate-400"><TeamLogo team={c.team} size={14} />{c.team} · age {c.age}</span>
                          </span>
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-right tabular-nums">{c.first}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{c.points.toLocaleString()}</td>
                      <td className="py-2 pr-3 text-right font-semibold tabular-nums">{fmtHundredths(c.shareHundredths)}</td>
                      <td className="hidden py-2 pr-3 text-right tabular-nums sm:table-cell">{c.shareOfMax.toFixed(3)}</td>
                      <td className="hidden py-2 text-right tabular-nums text-slate-300 sm:table-cell">{c.g} · {line(c)}</td>
                    </tr>
                  ))}
                </tbody>
                {vote.completeness.complete && (
                  <tfoot>
                    <tr><td colSpan={4} className="py-2 text-right text-xs text-slate-400">Total</td><td className="py-2 pr-3 text-right text-xs font-semibold tabular-nums">{fmtHundredths(vote.candidates.reduce((s, c) => s + (c.shareHundredths ?? 0), 0))}</td><td colSpan={2} className="hidden sm:table-cell" /></tr>
                  </tfoot>
                )}
              </table>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Ballot positions below first place are not published per player on the source page, so only first-place votes are shown.
              Source: <a className="underline" href={vote.source.url} target="_blank" rel="noopener noreferrer">{vote.source.label}</a> (retrieved {AWARD_DATA_RETRIEVED}).
            </p>
          </>
        )}
      </section>

      <section className="rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6" aria-labelledby="lead-h">
        <h2 id="lead-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>{info.name} leaderboards</h2>
        <p className="mt-1 text-sm text-slate-300">Computed from the seasons loaded so far ({seasons.length ? seasons.join(', ') : 'none'}), not all of history.</p>
        {seasons.length > 0 && (
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="overflow-x-auto">
              <h3 className="font-semibold">Career voting support</h3>
              <table className="mt-2 w-full min-w-[420px] text-sm">
                <thead className="text-xs uppercase text-slate-400"><tr className="border-b border-white/10"><th scope="col" className="py-1 text-left">Player</th><th scope="col" className="text-right">Wins</th><th scope="col" className="text-right">2nd</th><th scope="col" className="text-right">Top 3</th><th scope="col" className="text-right" title="Sum of share of max across seasons">Support</th></tr></thead>
                <tbody>
                  {leaders.slice(0, 10).map((r) => (
                    <tr key={r.id} data-h={`vote-top-${r.id}`} data-tab={tab} className="border-b border-white/5"><td className="py-1.5"><span className="flex items-center gap-2"><PlayerHeadshot id={r.id} name={r.name} size={28}/>{r.name}</span></td><td className="text-right tabular-nums">{(() => { const id = String(nbaPersonId(r.id) ?? ''), h = r.wins > 0 && wonIn(award, id).length === r.wins ? awardHref(award, id) : null; return h ? <HistoryLink href={h} label={`${info.name}, ${r.name}`}>{r.wins}</HistoryLink> : r.wins })()}</td><td className="text-right tabular-nums">{r.runnerUps}</td><td className="text-right tabular-nums">{r.topThree}</td><td className="text-right tabular-nums">{r.shareOfMaxSum.toFixed(3)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <h3 className="font-semibold">Closest races → largest margins</h3>
              <ol className="mt-2 space-y-1 text-sm">
                {races.map((v) => (
                  <li key={v.season} className="flex justify-between gap-2 border-b border-white/5 py-1.5">
                    <span>{v.season}: {v.candidates[0].name} over {v.candidates[1].name}</span>
                    <span className="tabular-nums text-slate-300">{v.marginPoints} pts · {pct1(v.marginOfMax!)}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

