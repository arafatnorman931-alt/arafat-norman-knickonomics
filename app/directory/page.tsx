import type { Metadata } from 'next'
import { PlayerHeadshot } from '@/components/media'
import { Pager, control, one, pageOf, submit } from '@/components/history/controls'
import { FRANCHISES } from '@/lib/franchises'
import { INDEX, rowsOf } from '@/lib/history/store'
import { franchiseAbbr } from '@/lib/media'
import { CODES, positionLabel, prepare, searchPlayers } from '@/lib/players/search.mjs'
import indexJson from '@/public/search/players.json'

export const metadata: Metadata = { title: 'NBA Player Directory | A Basketball Omnia', description: 'Browse every NBA player by name, team, position and career status, and open a profile.' }

const PER_PAGE = 48
const PREPARED = prepare(indexJson.players)
const BY_ID = new Map(INDEX.map((p) => [p.id, p]))
const last = (n: string) => n.replace(/\s(Jr\.?|Sr\.?|II|III|IV|V)$/, '').split(' ').slice(1).join(' ') || n
const SORTED = [...INDEX].sort((a, b) => last(a.name).localeCompare(last(b.name)) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id))

export default async function DirectoryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams
  const q = one(sp.q).slice(0, 60)
  const team = FRANCHISES.some((f) => f.abbr === one(sp.team)) ? one(sp.team) : ''
  const pos = ['G', 'F', 'C'].includes(one(sp.pos)) ? one(sp.pos) : ''
  const status = ['active', 'retired'].includes(one(sp.status)) ? one(sp.status) : ''
  const stats = one(sp.stats) === 'yes' ? 'yes' : ''
  const codes = team ? (CODES as Record<string, string[]>)[team] ?? [team] : null
  const base = q.trim() ? searchPlayers(PREPARED, q, INDEX.length).map((p) => BY_ID.get(p.id)!) : SORTED
  const all = base.filter((p) => (!codes || p.teams.some((t) => codes.includes(t))) && (!pos || p.pos === pos) && (!status || (p.active ? 'active' : 'retired') === status) && (!stats || rowsOf(p.id).length > 0))
  const { page, pages } = pageOf(sp.page, all.length, PER_PAGE)
  const rows = all.slice((page - 1) * PER_PAGE, page * PER_PAGE)
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header>
        <h1 className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">Player directory</h1>
        <p className="mt-3 max-w-3xl text-slate-300">{INDEX.length.toLocaleString('en-US')} NBA players, active and retired. Every name opens a profile.</p>
      </header>
      <form action="/directory" className="mt-6 grid grid-cols-2 gap-3 rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:grid-cols-6 md:p-6">
        <label className="col-span-2 text-sm">Name or nickname<input name="q" type="search" defaultValue={q} autoComplete="off" className={control} /></label>
        <label className="text-sm">Team<select name="team" defaultValue={team} className={control}><option value="">All teams</option>{[...FRANCHISES].sort((a, b) => a.name.localeCompare(b.name)).map((f) => <option key={f.abbr} value={f.abbr}>{f.name}</option>)}</select></label>
        <label className="text-sm">Position<select name="pos" defaultValue={pos} className={control}><option value="">All</option>{['G', 'F', 'C'].map((p) => <option key={p} value={p}>{positionLabel(p)}</option>)}</select></label>
        <label className="text-sm">Status<select name="status" defaultValue={status} className={control}><option value="">Everyone</option><option value="active">Active</option><option value="retired">Not active</option></select></label>
        <label className="text-sm">Career history<select name="stats" defaultValue={stats} className={control}><option value="">Any</option><option value="yes">On file</option></select></label>
        <div className="col-span-2 flex items-center gap-3 md:col-span-6"><button type="submit" className={submit}>Find players</button><a href="/directory" className="inline-flex min-h-11 items-center px-2 text-sm underline underline-offset-4">Reset</a></div>
      </form>
      <p role="status" className="mt-6 text-sm text-slate-300">{all.length.toLocaleString('en-US')} {all.length === 1 ? 'player' : 'players'}{(team || pos) ? '. Some players who debuted after 2009–10 have no team or position on file, so they can be missing here' : ''}.</p>
      {rows.length === 0 ? <p className="mt-4 rounded-2xl border border-white/15 p-6 text-slate-300">No player matches. Check the spelling or remove a filter.</p> : (
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((p) => (
            <li key={p.id}><a href={`/player/${p.id}`} className="flex min-h-16 items-center gap-3 rounded-xl border border-white/10 bg-slate-950/70 p-3 hover:border-[var(--team-accent)]">
              <PlayerHeadshot id={`nba-${p.id}`} name={p.name} team={franchiseAbbr(p.team || p.teams[0] || '') ?? undefined} size={44} />
              <span className="min-w-0"><span className="block font-medium leading-tight">{p.name}</span><span className="block text-xs text-slate-400">{[p.team || p.teams.slice(0, 3).join(', '), positionLabel(p.pos), p.years, p.active ? 'Active' : ''].filter(Boolean).join(' · ') || 'Name on file only'}</span></span>
            </a></li>
          ))}
        </ul>
      )}
      <Pager base="/directory" params={{ q, team, pos, status, stats }} page={page} pages={pages} />
    </main>
  )
}
