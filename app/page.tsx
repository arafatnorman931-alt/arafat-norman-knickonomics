import { AskBox } from '@/components/ask/ask-box'
import { Greatness } from '@/components/records/greatness'
import { HistoryBeingMade } from '@/components/records/history-being-made'
import { HistoryHome } from '@/components/records/history-home'
import { easternDate } from '@/lib/live/nba'
import { HighlightsSection } from '@/components/highlights/section'
import { HolidayHome } from '@/components/holiday/holiday-home'
import { holidayFor } from '@/lib/holiday/holidays'
import { greatness } from '@/lib/records/portfolio'
import { daily } from '@/lib/records/daily'
import { approaching } from '@/lib/records/stories'
import { readChannel, videos } from '@/lib/highlights/store'
import { answered, overlay } from '@/lib/holiday/games'
import { STORED, scoreboard, toLiveGame } from '@/lib/live/feed'
import { fetchFeed } from '@/lib/live/fetch'
import { home, homeUpdated, onThisDay } from '@/lib/records/store'
import { Truck, ArrowUpDown, ArrowUpRight, Trophy, BarChart3, Activity, Newspaper, Users, Target, Award, Calculator, DollarSign, Scale, TrendingUp, BookOpen, Info, Database, Zap, History, Wallet, Landmark, TrendingDown, ListOrdered, BookUser, Gem, Milestone, LibraryBig, HandCoins } from 'lucide-react'
import { TradeSpotlight } from '@/components/trades/spotlight'
import { redirect } from 'next/navigation'
import { LegacyChampionLinks } from '@/components/legacy-champion-links'

const groups = [
  {
    title: 'Basketball & performance',
    items: [
      { title: 'NBA Stats Center', href: '/stats', detail: 'Scores, schedules, leaders and box scores', icon: Activity },
      { title: 'NBA News', href: '/news', detail: 'Official updates, reports and rumors', icon: Newspaper },
      { title: 'Trade Watch', href: '/trades', detail: 'Player situations, legal trade ideas and a trade simulator', icon: ArrowUpDown },
      { title: 'Net Rating', href: '/net-rating', detail: 'On and off the court: every player, team and lineup', icon: ArrowUpDown },
      { title: 'Records & Milestones', href: '/records', detail: 'History made last night, and what is about to be made', icon: Milestone },
      { title: 'NBA Record Books', href: '/record-books', detail: 'Over 100 all-time lists, every player ranked', icon: LibraryBig },
      { title: 'All-Time Leaders', href: '/leaders', detail: 'Career and season leaders by era, team and position', icon: ListOrdered },
      { title: 'Player Directory', href: '/directory', detail: 'Every NBA player, active and retired, with a profile', icon: BookUser },
      { title: 'Player Database', href: '/players', detail: 'Find players, salaries and career profiles', icon: Users },
      { title: 'NBA Player Model', href: '/nba-model', detail: 'Rankings, cap manager, injuries and trades', icon: BarChart3 },
      { title: 'ABO Value Index', href: '/value-index', detail: 'Performance against pay, with your own weights', icon: Gem },
      { title: 'Analytics Lab', href: '/analytics-lab', detail: 'Advanced metrics, custom rankings and comparisons', icon: TrendingUp },
      { title: 'Awards & Races', href: '/awards', detail: 'Award voting history, races and fan voting', icon: Award },
      { title: '50–40–90 Club', href: '/fifty-forty-ninety', detail: 'Shooting milestones, near misses and current race', icon: Target },
      { title: 'Analytic Breakers', href: '/analytic-breakers', detail: 'Historic player achievements and career eras', icon: Zap },
    ],
  },
  {
    title: 'Championships & finance',
    items: [
      { title: 'NBA Champions', href: '/champions', detail: '30 championship teams, rosters and payrolls', icon: Trophy },
      { title: 'Team Finances', href: '/finances', detail: 'Revenue, operating income and franchise values', icon: DollarSign },
      { title: 'NBA Financial History', href: '/financial-history', detail: 'Owners, taxes, labor deals and the price of a title', icon: HandCoins },
      { title: 'Compare Champions', href: '/compare', detail: 'Compare championship teams across eras', icon: Scale },
      { title: 'Player Contracts & Salaries', href: '/champions#compare-players', detail: 'Compare player salaries and contract schedules', icon: Users },
      { title: 'Inflation Calculator', href: '/champions#inflation-tools', detail: 'See what any past salary is worth today', icon: History },
      { title: 'Financial Simulator', href: '/simulator', detail: 'Model team revenue, costs and profit', icon: Calculator },
      { title: 'Staff Earnings', href: '/champions#staff-earnings', detail: 'Reported coach and executive compensation', icon: DollarSign },
    ],
  },
  {
    title: 'About & sources',
    items: [
      { title: 'About ABO', href: '/about', detail: 'The project, its purpose and founder', icon: Info },
      { title: 'Methodology', href: '/methodology', detail: 'Sources, calculations and data labels', icon: BookOpen },
      { title: 'Data Status', href: '/data-status', detail: 'Coverage, freshness and availability', icon: Database },
    ],
  },
]

export default async function Page({ searchParams }: { searchParams: Promise<{ season?: string | string[]; look?: string | string[] }> }) {
  const { season, look } = await searchParams
  // Preserve links shared before the championship dashboard moved.
  if (typeof season === 'string' && season) redirect('/champions?season=' + encodeURIComponent(season))
  const today = easternDate(), made = home(), close = approaching(made.close)
  const holiday = holidayFor(today, typeof look === 'string' ? look : undefined)
  // Newest videos and scores, from the shared caches. A slow answer never holds the page: the stored copy is used instead.
  const wait = <T,>(p: Promise<T>) => Promise.race([p.catch(() => null), new Promise<null>((go) => setTimeout(() => go(null), 1500))])
  const [scores] = await Promise.all([wait(fetchFeed('games', { 'dates[]': [easternDate(new Date(Date.now() - 86_400_000)), today], per_page: 100 }, scoreboard(today), 30)), wait(readChannel())])
  const fresh = answered(scores?.body.data)
  const history = daily(today, videos(), overlay(STORED.games.map(toLiveGame), fresh))
  return (
    <main className="mx-auto w-full max-w-7xl px-4 pb-14 pt-10 md:px-8 md:pt-16">
      <LegacyChampionLinks />
      {holiday ? <HolidayHome h={holiday} today={today} fresh={fresh} freshAt={scores?.body.fetchedAt}><HighlightsSection fresh={fresh} /></HolidayHome> : <HighlightsSection fresh={fresh} />}
      <TradeSpotlight />
      <HistoryBeingMade stories={history.stories} day={history.date} close={close.slice(0, 4)} through={homeUpdated.through} />
      <header className="mb-10 border-b border-white/15 pb-8 md:mb-12">
        <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-5xl md:text-7xl">A Basketball <span className="text-[var(--team-accent)]">Omnia</span></h1>
        <p className="mt-4 text-lg font-medium text-slate-200 md:text-xl">Discover the Realm of Basketball Analytics</p>
      </header>
      <AskBox className="mb-10" />
      <HistoryHome sections={{ ...made, close, day: onThisDay(today) }} through={homeUpdated.through} day={today} />
      <Greatness list={greatness()} />
      <section aria-label="Money" className="mb-12">
        <a href="/financial-history" className="group mb-3 flex min-h-44 flex-col justify-between gap-6 rounded-2xl border border-white/20 bg-gradient-to-br from-slate-900 to-slate-950 p-6 transition-colors hover:border-[var(--team-accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--team-accent)] md:flex-row md:items-center md:p-8">
          <span className="max-w-2xl"><span className="flex items-center gap-3"><HandCoins aria-hidden="true" className="size-8 text-[var(--team-accent)]" /><span className="text-2xl font-bold tracking-tight md:text-3xl">NBA Financial History</span></span><span className="mt-2 block text-slate-300">How owners, contracts, luxury taxes and labor deals shaped the league. With timelines, records and calculators.</span></span>
          <span className="flex items-end justify-between gap-6"><span><span className="block text-4xl font-bold tabular-nums md:text-5xl">124%</span><span className="block text-sm text-slate-400">of the cap went to Jordan in 1996–97</span></span><ArrowUpRight aria-hidden="true" className="size-6 shrink-0 text-slate-400 transition-colors group-hover:text-white" /></span>
        </a>
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {[
            { title: 'Player Salary', href: '/player-salary', detail: 'Every salary since 1990, then and in today’s dollars', icon: Wallet },
            { title: 'Team Salary', href: '/team-salary', detail: 'Every payroll since 1990, then and in today’s dollars', icon: Landmark },
            { title: 'Unfulfilling Salaries', href: '/unfulfilling-salaries', detail: 'Contracts that paid far more than they got back, and the story of each', icon: TrendingDown },
            { title: 'Salary Dumps', href: '/salary-dumps', detail: 'Trades made to move a salary, and the picks it took', icon: Truck },
          ].map(({ title, href, detail, icon: Icon }) => (
            <li key={href}>
              <a href={href} className="group flex h-full min-h-44 flex-col justify-between gap-6 rounded-2xl border border-white/20 bg-gradient-to-br from-slate-900 to-slate-950 p-6 transition-colors hover:border-[var(--team-accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--team-accent)] md:p-8">
                <span className="flex items-center justify-between"><Icon aria-hidden="true" className="size-8 text-[var(--team-accent)]" /><ArrowUpRight aria-hidden="true" className="size-6 text-slate-400 transition-colors group-hover:text-white" /></span>
                <span><span className="block text-2xl font-bold tracking-tight md:text-3xl">{title}</span><span className="mt-2 block text-slate-300">{detail}</span></span>
              </a>
            </li>
          ))}
        </ul>
      </section>
      <div id="categories" className="space-y-12">
        {groups.map(group => (
          <section key={group.title} aria-label={group.title}>
            <h2 className="mb-4 text-xl font-semibold tracking-tight md:text-2xl">{group.title}</h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {group.items.map(({ title, href, detail, icon: Icon }) => (
                <li key={href}>
                  <a href={href} className="group flex h-full min-h-36 flex-col justify-between gap-4 rounded-2xl border border-white/15 bg-slate-950/75 p-5 shadow-sm transition-colors hover:border-[var(--team-accent)] hover:bg-slate-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--team-accent)]">
                    <div className="flex items-center justify-between gap-3">
                      <span className="grid size-10 place-items-center rounded-xl border border-white/10 bg-white/5 text-[var(--team-accent)]"><Icon aria-hidden="true" className="size-5" /></span>
                      <ArrowUpRight aria-hidden="true" className="size-5 text-slate-400 transition-colors group-hover:text-white" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold leading-tight">{title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{detail}</p>
                    </div>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  )
}
