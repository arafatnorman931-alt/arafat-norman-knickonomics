import { PlayerHeadshot } from '@/components/media'
import { LEAGUE_ROWS } from '@/lib/league/store'
import { franchiseAbbr, nbaPersonId } from '@/lib/media'
import { boardTeams, contributions, nameOf, nameTeam, show, type Metric } from '@/lib/ratings/store'
import { GAMES, netOf, signed, tone } from '@/lib/ratings/board'

const NOW = new Map(LEAGUE_ROWS.map((r) => [String(r.nbaId ?? nbaPersonId(r.id) ?? ''), r]))
const COLS: Metric[] = ['g', 'min', 'onO', 'onD', 'onNet', 'offNet', 'diff']
const HEAD: Record<string, [string, string]> = { g: ['G', 'Games with this team'], min: ['MIN', 'Minutes with this team'], onO: ['On ORtg', 'Team offense with him on'], onD: ['On DRtg', 'Team defense with him on'], onNet: ['On Net', 'Team net rating with him on'], offNet: ['Off Net', 'Team net rating with him off'], diff: ['On/Off', 'On minus off'] }

/** This season's team page: where the net rating comes from, by kind of game and by player. */
export function TeamBreakdown({ code, phase, net }: { code: string; phase: 0 | 1; net: number }) {
  const team = boardTeams(phase).find((t) => t.code === code), players = contributions(code, phase).sort((a, b) => (b.share ?? -99) - (a.share ?? -99))
  if (!team) return null
  const sum = players.reduce((t, p) => t + (p.share ?? 0), 0), most = Math.max(0.1, ...players.map((p) => Math.abs(p.share ?? 0))), h3 = 'mt-8 text-xl font-semibold md:text-2xl', cell = 'whitespace-nowrap px-2.5 py-2 text-right tabular-nums'
  return <>
    <h3 className={h3}>Net rating breakdown</h3>
    <div className="relative mt-4 overflow-x-auto rounded-2xl border border-white/15 bg-slate-950/80" tabIndex={0} role="region" aria-label="Net rating breakdown"><table className="w-full text-sm"><caption className="sr-only">{team.name}: ratings by kind of game</caption>
      <thead className="border-b border-white/15 text-xs text-slate-300"><tr><th scope="col" className="px-3 py-2 text-left font-medium">Games</th>{['W-L', 'ORtg', 'DRtg', 'Net'].map((t) => <th key={t} scope="col" className="px-2.5 py-2 text-right font-medium">{t}</th>)}</tr></thead>
      <tbody className="divide-y divide-white/10">{GAMES.map((g) => { const s = team[g.id], v = netOf(s); return <tr key={g.id}><th scope="row" className="px-3 py-2 text-left font-medium">{g.text}</th><td className={cell}>{s ? `${s.w}-${s.l}` : '—'}</td><td className={cell}>{s ? ((100 * s.pts) / s.poss).toFixed(1) : '—'}</td><td className={cell}>{s ? ((100 * s.against) / s.poss).toFixed(1) : '—'}</td><td className={`${cell} font-semibold ${tone(v)}`}>{signed(v)}</td></tr> })}</tbody></table></div>
    {players.length > 0 && <>
      <h3 className={h3}>Roster and player contributions</h3>
      <p className="mt-1 max-w-3xl text-sm text-slate-300">Contribution splits every point the team scored and allowed evenly among the five players on the floor, so it adds up to the team’s net rating. It rewards playing in good lineups, and it cannot separate a player from his teammates.</p>
      <div className="relative mt-4 overflow-x-auto rounded-2xl border border-white/15 bg-slate-950/80" tabIndex={0} role="region" aria-label="Player contributions"><table className="w-full text-sm" data-contributions><caption className="sr-only">{team.name}: roster and player contributions</caption>
        <thead className="border-b border-white/15 text-xs text-slate-300"><tr><th scope="col" className="sticky left-0 z-10 bg-slate-950 px-3 py-2 text-left font-medium">Player</th><th scope="col" className="px-2.5 py-2 text-right font-medium">Contribution</th>{COLS.map((c) => <th key={c} scope="col" title={HEAD[c][1]} className="whitespace-nowrap px-2.5 py-2 text-right font-medium">{HEAD[c][0]}</th>)}</tr></thead>
        <tbody className="divide-y divide-white/10">{players.map((p) => {
          const now = NOW.get(p.id), at = now ? franchiseAbbr(now.team) ?? now.team : null, note = [now?.pos, at && at !== code ? `Now with ${nameTeam(at)}` : '', now?.injury && at === code ? { O: 'Out', D: 'Day to day', S: 'Out for the season' }[now.injury.status] : ''].filter(Boolean).join(' · ')
          return <tr key={p.id} className="hover:bg-white/5">
            <th scope="row" className="sticky left-0 z-10 bg-slate-950 px-3 py-2 text-left font-normal"><a href={`/net-rating/by-player?player=${p.id}`} className="flex w-36 items-center gap-2 sm:w-60"><span className="hidden sm:block"><PlayerHeadshot id={`nba-${p.id}`} name={nameOf(p.id)} team={code} size={32} /></span><span className="min-w-0"><span className="block truncate font-medium">{nameOf(p.id)}</span><span className="block truncate text-xs text-slate-400">{note}</span></span></a></th>
            <td className={cell}><span className={`font-semibold ${tone(p.share)}`}>{signed(p.share)}</span>{p.share !== null && <span aria-hidden="true" className="ml-auto mt-1 block h-1 w-20 bg-white/10"><span className={`block h-1 ${p.share >= 0 ? 'bg-emerald-500' : 'bg-rose-500'}`} style={{ width: `${(100 * Math.abs(p.share)) / most}%` }} /></span>}</td>
            {COLS.map((c) => <td key={c} className={`${cell} ${c === 'onNet' || c === 'offNet' || c === 'diff' ? tone(p.rates[c]) : 'text-slate-200'}`}>{show(c, p.rates[c])}</td>)}
          </tr> })}</tbody>
        <tfoot className="border-t border-white/25 font-semibold"><tr><th scope="row" className="sticky left-0 z-10 bg-slate-950 px-3 py-2 text-left">Sum</th><td className={`${cell} ${tone(sum)}`}>{signed(sum)}</td><td colSpan={COLS.length} className="px-2.5 py-2 text-left text-xs font-normal text-slate-300">Team net rating: {signed(net)}</td></tr></tfoot></table></div>
      <p className="mt-2 text-xs text-slate-400">Everyone who has played for the team this season, counting only games with this team. Players who have not appeared yet are not listed.{Math.abs(sum - net) >= 0.05 ? ' The sum can differ slightly because contributions come from play-by-play and the team rating from box scores.' : ''}</p>
    </>}
  </>
}
