/** The current-season team table and chart. Plain functions and types, safe for the browser. */
export type Split = { w: number; l: number; poss: number; pts: number; against: number }
export type Games = 'all' | 'home' | 'away' | 'last10'
/** A part of the season without games is null. It is never shown as zero. */
export type BoardTeam = { code: string; name: string } & Record<Games, Split | null>
export type BoardKey = 'rank' | 'team' | 'g' | 'wl' | 'o' | 'd' | 'net' | 'home' | 'away' | 'last10'
export type BoardRow = { code: string; name: string; rank: number; g: number; w: number; l: number; o: number; d: number; net: number; home: number | null; away: number | null; last10: number | null }

export const GAMES: { id: Games; text: string }[] = [{ id: 'all', text: 'All games' }, { id: 'home', text: 'Home' }, { id: 'away', text: 'Away' }, { id: 'last10', text: 'Last 10' }]
/** Points scored minus points allowed, per 100 possessions. */
export const netOf = (s: Split | null) => (s && s.poss > 0 ? (100 * (s.pts - s.against)) / s.poss : null)
export const signed = (v: number | null) => (v === null ? '—' : `${v > 0.049 ? '+' : ''}${v.toFixed(1)}`.replace('-0.0', '0.0').replace('-', '−'))
export const tone = (v: number | null) => (v === null || Math.abs(v) < 0.05 ? 'text-slate-200' : v > 0 ? 'text-emerald-300' : 'text-rose-300')

/** Teams with games of the chosen kind, best net rating first. The rank stays with the team however the table is sorted. */
export function board(teams: BoardTeam[], games: Games): BoardRow[] {
  return teams.flatMap((t) => { const s = t[games]; return s && s.poss > 0 ? [{ code: t.code, name: t.name, rank: 0, g: s.w + s.l, w: s.w, l: s.l, o: (100 * s.pts) / s.poss, d: (100 * s.against) / s.poss, net: netOf(s)!, home: netOf(t.home), away: netOf(t.away), last10: netOf(t.last10) }] : [] })
    .sort((a, b) => b.net - a.net || a.name.localeCompare(b.name)).map((r, i) => ({ ...r, rank: i + 1 }))
}
/** Which way a first tap sorts: best on top. */
export const startsUp = (k: BoardKey) => k === 'rank' || k === 'team' || k === 'd'
export function sortBoard(rows: BoardRow[], key: BoardKey, up: boolean): BoardRow[] {
  const v = (r: BoardRow) => (key === 'wl' ? r.w / Math.max(1, r.g) : key === 'team' ? 0 : r[key])
  return [...rows].sort((a, b) => {
    if (key === 'team') return (up ? 1 : -1) * a.name.localeCompare(b.name)
    const x = v(a), y = v(b)
    if (x === null || y === null) return x === y ? a.rank - b.rank : x === null ? 1 : -1 // missing numbers stay at the bottom
    return (up ? 1 : -1) * (x - y) || a.rank - b.rank
  })
}
