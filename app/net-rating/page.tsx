import type { Metadata } from 'next'
import { Guide, Sections, day } from '@/components/ratings/frame'
import { PlayerTable, TeamTable, sortTeams } from '@/components/ratings/tables'
import { control, submit } from '@/components/history/controls'
import { LAST_30, NOW_END, PLAYER_ROWS, TEAM_ROWS, THROUGH, label, list } from '@/lib/ratings/store'
import { VIEWS } from '@/lib/ratings/views'

export const metadata: Metadata = { title: 'Net Rating | A Basketball Omnia', description: 'NBA offensive, defensive, net and on/off ratings for every player, team, season and lineup.' }

export default function NetRatingPage() {
  const teams = sortTeams(TEAM_ROWS.filter((t) => t.end === NOW_END && t.phase === 0), 'net', false)
  const g = Math.max(...teams.map((t) => t.w + t.l)), min = Math.round((g * 12) / 10) * 10
  const players = list({ scope: 'season', phase: 0, from: NOW_END, to: NOW_END, team: '', pos: '', min, find: '', metric: 'onNet', asc: false })
  const count = new Set(PLAYER_ROWS.filter((r) => r.end >= LAST_30).map((r) => r.id)).size
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header>
        <h1 className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">Net Rating</h1>
        <p className="mt-3 max-w-3xl text-slate-300">How many points a team outscores opponents by per 100 possessions, for {count.toLocaleString('en-US')} players from the last 30 seasons and every team since 1946–47. Through {day(THROUGH)}.</p>
      </header>
      <form action="/net-rating/by-player" className="mt-6 flex max-w-xl items-end gap-3"><label className="min-w-0 flex-1 text-sm">Find a player<input name="q" type="search" required placeholder="Nikola Jokic" className={control} /></label><button className={submit}>Search</button></form>
      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {VIEWS.map((v) => <li key={v.id}><a href={`/net-rating/${v.id}`} className="block h-full rounded-2xl border border-white/15 bg-slate-950/80 p-4 hover:border-[var(--team-accent)]"><span className="block font-semibold">{v.title}</span><span className="mt-1 block text-sm text-slate-300">{v.detail}</span></a></li>)}
      </ul>
      <section aria-labelledby="teams-h" className="mt-10"><h2 id="teams-h" className="text-xl font-semibold md:text-2xl">Best teams, {label(NOW_END)}</h2><TeamTable rows={teams.slice(0, 5)} sort="net" up={false} base="/net-rating/current-season" params={{ kind: 'teams' }} caption="Top five teams by net rating" /></section>
      <section aria-labelledby="players-h" className="mt-10"><h2 id="players-h" className="text-xl font-semibold md:text-2xl">Best on-court net ratings, {label(NOW_END)}</h2><p className="mt-1 text-sm text-slate-300">Minimum {min} minutes. This is the team’s rating with him on the floor.</p><PlayerTable rows={players.slice(0, 5)} metric="onNet" up={false} base="/net-rating/current-season" params={{}} caption="Top five players by on-court net rating" /></section>
      <Guide />
      <Sections />
    </main>
  )
}
