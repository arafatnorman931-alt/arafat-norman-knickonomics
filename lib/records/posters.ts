// Server-only: the all-time top 50 posters (ten show first) on the Records page. Every list is a Record Books board, so a poster and its full list always agree.
import correctionsJson from '@/data/careers/corrections.json'
import publishedJson from '@/data/careers/playoff-published.json'
import { THROUGH, bioOf, nameOf, playerOf, rowsOf } from '@/lib/history/store'
import { franchiseAbbr } from '@/lib/media'
import { listHref } from '@/lib/records/links'
import { boardOf, gapNote, table, type BoardRow } from '@/lib/records/books'

export type PosterRow = { id: string; end: number | null; rank: number; name: string; value: string; sub: string; active: boolean }
export type Poster = { id: string; label: string; title: string; band: string; rows: PosterRow[]; more: PosterRow[]; star: PosterRow & { team: string; note: string }; rule: string; notes: string[]; moreNotes: string[]; href: string; /** The full list, opened at the player on the poster. */ at: string }
export type PosterView = 'career' | 'averages' | 'season' | 'playoffs'
type Def = [board: string, label: string, title: string]

const TOTALS: Def[] = [['pts', 'Points', 'Scoring leaders'], ['ast', 'Assists', 'Assists leaders'], ['trb', 'Rebounds', 'Rebounding leaders'], ['stl', 'Steals', 'Steals leaders'], ['blk', 'Blocks', 'Blocks leaders'], ['tp', 'Threes', 'Three-point leaders'], ['fg', 'Field goals', 'Field goals leaders'], ['ft', 'Free throws', 'Free throws leaders'], ['g', 'Games', 'Games played leaders'], ['min', 'Minutes', 'Minutes leaders']]
const AVERAGES: Def[] = [['avg-pts', 'Points', 'Points per game'], ['avg-ast', 'Assists', 'Assists per game'], ['avg-trb', 'Rebounds', 'Rebounds per game']]
export const POSTER_VIEWS: { id: PosterView; label: string; band: string; phase: 0 | 1; lists: Def[] }[] = [
  { id: 'career', label: 'Career totals', band: 'All-time regular season', phase: 0, lists: [...TOTALS, ['td', 'Triple-doubles', 'Triple-doubles leaders'], ['orb', 'Offensive rebounds', 'Offensive rebounds'], ['drb', 'Defensive rebounds', 'Defensive rebounds']] },
  { id: 'averages', label: 'Averages and shooting', band: 'All-time regular season', phase: 0, lists: [...AVERAGES, ['pct-fg', 'Field goal %', 'Field goal percentage'], ['pct-tp', 'Three-point %', 'Three-point percentage'], ['pct-ft', 'Free throw %', 'Free throw percentage']] },
  { id: 'season', label: 'Single seasons', band: 'Best single seasons', phase: 0, lists: [['season-pts', 'Points', 'Points in a season'], ['season-ast', 'Assists', 'Assists in a season'], ['season-trb', 'Rebounds', 'Rebounds in a season'], ['season-stl', 'Steals', 'Steals in a season'], ['season-blk', 'Blocks', 'Blocks in a season'], ['season-tp', 'Threes', 'Threes in a season']] },
  { id: 'playoffs', label: 'Playoffs', band: 'All-time playoffs', phase: 1, lists: [...TOTALS, ...AVERAGES.map(([a, , c]): Def => [a, c, c])] },
]
/** The main six, for the strip at the top of the Records page. */
export const MAIN = TOTALS.slice(0, 6).map((d) => d[0])

// Totals that are one or two away from the published figure, so a reader who compares is told.
const WORD: Record<string, string> = { pts: 'points', ast: 'assists', trb: 'rebounds', stl: 'steals', blk: 'blocks', tp: 'three-pointers', g: 'games' }
const OPEN = [...correctionsJson.open, ...publishedJson.open].map((t) => { const m = /^(.+?), (playoff )?([a-z-]+) ([\d,]+) \((?:published )?([\d,]+)\)$/.exec(t); if (!m) throw new Error(`Not readable: ${t}`); return { name: m[1], phase: m[2] ? 1 : 0, word: m[3], published: m[5] } })

/** The franchise a retired player gave the most games, so Olajuwon is a Rocket and not a Raptor. */
export function homeTeam(id: string) {
  const n = new Map<string, number>()
  for (const r of rowsOf(id, 0)) if (r.team !== 'TOT') { const t = franchiseAbbr(r.team); if (t) n.set(t, (n.get(t) ?? 0) + r.g) }
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? bioOf(id)?.teams.at(-1) ?? ''
}

const DEEP = 50
/** Playoff steals and blocks are checked against a published top 25, and players below it may be missing. */
const depth = (id: string, phase: number) => (phase === 1 && (id === 'stl' || id === 'blk') ? 25 : DEEP)

export function posters(view: PosterView, only?: string[]): Poster[] {
  const v = POSTER_VIEWS.find((x) => x.id === view)!, used = new Set<string>()
  return v.lists.filter(([id]) => !only || only.includes(id)).map(([id, label, title]) => {
    const b = boardOf(id), all = table(b, { phase: v.phase, from: 1947, to: THROUGH, team: '' }, { pos: '', status: '', age: '' }), top = all.slice(0, 10), rest = all.slice(10, depth(id, v.phase))
    const active = (r: BoardRow) => playerOf(r.id)!.active, climb = top.filter((r) => (r.move ?? 0) > 0).sort((x, y) => y.move! - x.move! || x.rank - y.rank)
    // The face of a poster: whoever climbed most this season, then the highest active player, then number one. No face twice while there is another.
    const live = [...climb, ...top.filter(active)], pick = live.find((r) => !used.has(r.id)) ?? (used.has(top[0].id) ? undefined : top[0]) ?? live[0] ?? top[0]
    used.add(pick.id)
    const row = (r: BoardRow): PosterRow => ({ id: r.id, end: r.end ?? null, rank: r.rank, name: nameOf(r.id), value: r.show, sub: b.season ? r.sub : '', active: active(r) })
    const team = pick.team && pick.team !== 'TOT' ? pick.team : (active(pick) && playerOf(pick.id)!.team) || homeTeam(pick.id)
    const open = (l: BoardRow[]) => OPEN.filter((o) => o.phase === v.phase && o.word === WORD[id] && l.some((r) => nameOf(r.id) === o.name)).map((o) => `The published total for ${o.name} is ${o.published}.`)
    const end = 10 + rest.length, stop = end >= DEEP ? '' : id === 'td' ? `The list stops at ${end} because published counts for older players stop there.` : depth(id, v.phase) < DEEP ? `The list stops at ${end}, the part that could be checked against published totals.` : ''
    return { id, label, title, band: v.band, rows: top.map(row), more: rest.map(row), star: { ...row(pick), team: franchiseAbbr(team) ?? '', note: (pick.move ?? 0) > 0 ? `Up ${pick.move} ${pick.move === 1 ? 'place' : 'places'} this season` : active(pick) ? 'Active' : '' }, rule: b.rule && !b.season ? (v.phase ? '25 playoff games' : id.startsWith('avg') ? '400 games' : b.rule.split(' in a career')[0]) : '', notes: [id === 'td' ? '' : b.season ? '' : b.note ?? '', gapNote(id, v.phase), ...open(top)].filter(Boolean), moreNotes: [stop, ...open(rest)].filter(Boolean), href: listHref({ board: id, games: v.phase || undefined }), at: listHref({ board: id, games: v.phase || undefined, focus: pick.id, y: pick.end }) }
  })
}
