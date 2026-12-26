import { HolidayBoard } from '@/components/holiday/holiday-board'
import { Sky, SnowBank } from '@/components/holiday/decor'
import { PANEL } from '@/components/records/panel'
import { etDay } from '@/lib/trades/day'
import { nameOf } from '@/lib/history/store'
import { overlay } from '@/lib/holiday/games'
import type { Holiday } from '@/lib/holiday/holidays'
import { LEAGUE_BY_ID } from '@/lib/league/store'
import { STORED, toLiveGame } from '@/lib/live/feed'
import { franchiseAbbr } from '@/lib/media'
import { SITUATIONS } from '@/lib/trades/situations'
import type { LiveGame } from '@/lib/live/nba'
import { FEED } from '@/lib/trades/view'

/** Leading scorer among players who have played at least a third of the leader's games and are not listed out. */
function scorer(team: string): { id: string; name: string; ppg?: number } | null {
  const l = [...LEAGUE_BY_ID.values()].filter((r) => r.nbaId && (franchiseAbbr(r.team) ?? r.team) === team && !r.injury), most = Math.max(0, ...l.map((r) => r.g))
  const top = l.filter((r) => r.g >= most / 3).sort((a, b) => b.pts - a.pts)[0]
  return top ? { id: String(top.nbaId), name: top.name, ppg: top.pts } : null
}
/** One headline per player, so one big story does not fill the list. Round-up posts are left out. */
function headlines(from: string, n = 5) {
  const seen = new Set<string>(), minor = new Set(SITUATIONS.filter((s) => s.minor).flatMap((s) => s.players)), low = (h: { players: string[] }) => Number(h.players.some((p) => minor.has(p)))
  return FEED.items.filter((h) => etDay(h.at) >= from && !/^[^:]*\b(notes|rumors):/i.test(h.title) && !h.players.some((p) => seen.has(p)) && (h.players.forEach((p) => seen.add(p)), true)).sort((a, b) => low(a) - low(b)).slice(0, n)
}
const before = (day: string, n: number) => new Date(Date.parse(day) - n * 86_400_000).toISOString().slice(0, 10)

export function HolidayHome({ h, today, fresh = [], freshAt, children }: { h: Holiday; today: string; /** Newest answer from the live feed, so the first paint is already right. */ fresh?: LiveGame[]; freshAt?: string | null; /** Shown between the title and the games. */ children?: React.ReactNode }) {
  const games = overlay(STORED.games.filter((g) => g.date === h.day && g.state !== 'postponed').map(toLiveGame), fresh).sort((a, b) => (a.startUtc ?? '').localeCompare(b.startUtc ?? ''))
  if (!games.length) return null
  const stars = Object.fromEntries(games.map((g) => {
    const k = `${g.away.tricode}-${g.home.tricode}`, s = h.games[k]?.star
    return [k, s ? s.map((id) => ({ id, name: nameOf(id) })) : [scorer(g.away.tricode), scorer(g.home.tricode)]]
  }))
  const others = STORED.games.filter((g) => g.date >= h.from && g.date <= h.to && g.date !== h.day).map((g) => ({ date: g.date, game: overlay([toLiveGame(g)], fresh)[0] }))
  const news = headlines(before(today, 2))
  return (
    <section aria-labelledby="holiday-h" data-holiday={h.key} className="relative mb-14">
      <style>{`:root{--team-primary:${h.theme.primary};--team-secondary:${h.theme.secondary};--team-accent:${h.theme.accent};--team-muted:${h.theme.primary}}`}</style>
      <Sky look={h.key} />
      <div className="relative">
        <header className="pb-4 pt-4 md:pt-8">
          <p className="text-base font-medium text-[var(--team-accent)]">{h.kicker}</p>
          <h2 id="holiday-h" className="mt-1 text-balance text-6xl font-bold uppercase leading-[0.88] tracking-tight [font-family:var(--font-condensed),var(--font-geist-sans),sans-serif] sm:text-7xl md:text-9xl">{h.title}</h2>
          <p className="mt-4 max-w-2xl text-pretty text-lg text-slate-200 md:text-xl">{h.intro}</p>
        </header>
        {h.key === 'christmas' && <SnowBank />}
        {children}
        <HolidayBoard h={h} today={today} games={games} stars={stars} others={others} storedAt={freshAt ?? STORED.updatedAt} />
        {news.length > 0 && (
          <div className="mt-8">
            <h3 className="mb-3 text-2xl font-semibold tracking-tight">Latest headlines</h3>
            <ul className={`${PANEL} divide-y divide-white/10`}>{news.map((n) => <li key={n.id}><a href={n.url} target="_blank" rel="noreferrer" className="flex min-h-14 flex-col justify-center gap-x-4 px-4 py-3 hover:bg-white/5 sm:flex-row sm:items-center sm:justify-between"><span className="text-xl font-semibold leading-tight">{n.title}</span><span className="shrink-0 text-base text-slate-400">{n.source}, {new Date(n.at).toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'long', day: 'numeric' })}</span></a></li>)}</ul>
          </div>
        )}
      </div>
    </section>
  )
}
