// Server-only: one player's place in history and his career, year by year. Works for every player on file.
import { AWARD_WINNERS, TIER } from '@/lib/awards/winners'
import { AWARDS } from '@/lib/awards/types'
import { seasonLabel, sum, tsPct, type SeasonRow } from '@/lib/history/engine'
import { INDEX, LAST, LIVE_DATE, LIVE_ROWS, bioOf, nameOf, playerOf, rowsOf, seasonTops, teamName } from '@/lib/history/store'
import { nbaPersonId } from '@/lib/media'
import { CODES, positionLabel } from '@/lib/players/search.mjs'
import { CHAMPIONS, FINALS_TEAMS, RUNNERS_UP, clubsOf, milestone } from '@/lib/records/books'
import { ARCHIVE, EVENTS, KNOWN, MARKS, NEAR, NOW, TEAM_KEYS, TEAM_TOTALS, and, careerList, count, eventCard, lineOf, n0, nearCard, nick, notableGames, ord, rankOf, reigns, varied, type Ev } from '@/lib/records/store'
import { featId, listHref, type Mark } from '@/lib/records/links'
import { CAT, RUN, longDay, type Card } from '@/lib/records/words'
import { floors } from '@/lib/records/engine.mjs'
import { OFFICIAL_MEMBER_SEASONS } from '@/lib/shooting/history'

const franchise = (c: string) => Object.entries(CODES as Record<string, string[]>).find(([, l]) => l.includes(c))?.[0] ?? c
const liveOf = (id: string) => LIVE_ROWS.find((r) => r.id === id)
const place = (r: number) => (r === 1 ? '1st' : ord(r))
const RANKS = ['pts', 'ast', 'trb', 'stl', 'blk', 'tp', 'fg', 'ft', 'g', 'min'] as const
const evBy = new Map<string, Ev[]>()
for (const e of EVENTS) { const l = evBy.get(e.id); if (l) l.push(e); else evBy.set(e.id, [e]) }
const by = <T extends { id: string }>(l: T[]) => { const m = new Map<string, T[]>(); for (const x of l) { const a = m.get(x.id); if (a) a.push(x); else m.set(x.id, [x]) } return m }
const champs = by(CHAMPIONS), losers = by(RUNNERS_UP), awards = new Map(AWARDS.map((a) => [a.id as string, by(AWARD_WINNERS[a.id] ?? [])])), climbs = new Map<string, typeof ARCHIVE.climbs>()
for (const c of ARCHIVE.climbs) climbs.set(c[0], [...(climbs.get(c[0]) ?? []), c])
const teamRank = new Map<string, Map<string, number>>()
for (const [t, rows] of Object.entries(TEAM_TOTALS)) for (let i = 1; i < TEAM_KEYS.length; i++) { const l = [...rows].sort((a, b) => Number(b[i]) - Number(a[i])).slice(0, 10); teamRank.set(t + TEAM_KEYS[i], new Map(l.filter((r) => Number(r[i]) > 0).map((r) => [String(r[0]), 1 + l.filter((x) => Number(x[i]) > Number(r[i])).length]))) }
const straight = (l: number[]) => and(l.map(seasonLabel))

export type Portfolio = {
  bio: string; ranks: { cat: string; phase: 'Regular season' | 'Playoffs'; rank: number; value: number; href: string }[]; team: { team: string; cat: string; rank: number; value: number; href: string }[]
  held: { text: string; href: string }[]; former: { text: string; href: string }[]; clubs: { id: string; name: string; size: number }[]; near: Card[]; season: Card[]
}
export function portfolio(id: string): Portfolio | null {
  const reg = rowsOf(id, 0), live = liveOf(id); if (!reg.length && !live) return null
  const ranks: Portfolio['ranks'] = []
  for (const p of [0, 1] as const) for (const c of RANKS) { const r = rankOf(id, c, p); if (r && r.rank <= (p ? 50 : 250)) ranks.push({ cat: CAT[c], phase: p ? 'Playoffs' : 'Regular season', rank: r.rank, value: r.value, href: listHref({ board: c, games: p || undefined, focus: id }) }) }
  const team: Portfolio['team'] = []
  for (const [t, rows] of Object.entries(TEAM_TOTALS)) for (const c of TEAM_KEYS.slice(1)) { const r = teamRank.get(t + c)!.get(id); if (r) team.push({ team: nick(t), cat: CAT[c], rank: r, value: Number(rows.find((x) => String(x[0]) === id)![TEAM_KEYS.indexOf(c)]), href: listHref({ board: c, team: t, focus: id }) }) }
  const held: Portfolio['held'] = [], former: Portfolio['former'] = []
  for (const [c, v, l] of MARKS.games) for (const [who, d] of l) if (who === id) held.push({ text: `Most ${CAT[c]} in a game: ${v}, on ${longDay(d)}${l.length > 1 ? ' (shared)' : ''}`, href: listHref({ board: ['pts', 'trb', 'ast', 'stl', 'blk', 'tp', 'ft', 'fg'].includes(c) ? `high-${c}` : c, focus: id, on: d }) })
  for (const [s, n, who] of MARKS.streaks) if (who === id && MARKS.streaks.find((x) => x[0] === s)![2] === id) held.push({ text: `Most straight games with ${RUN[s]}: ${n0(n)}`, href: listHref({ board: `run-${s}`, focus: id }) })
  for (const p of [0, 1] as const) for (const c of RANKS) {
    const l = careerList(c, p); const lead = l[0]?.id === id, note = c === 'stl' || c === 'blk' ? ' (kept since 1973–74)' : ''
    if (lead) held.push({ text: `Most career ${p ? 'playoff ' : ''}${CAT[c]}: ${n0(l[0].value)}${note}`, href: listHref({ board: c, games: p || undefined, focus: id }) })
    else { const all = reigns(c, p), i = all.findLastIndex((x) => x.id === id); if (i >= 0) { const next = all[i + 1]; former.push({ text: `Career ${p ? 'playoff ' : ''}${CAT[c]} leader from ${all[i].when}${next ? ` until ${nameOf(next.id)} passed him in ${next.when}` : ''}`, href: listHref({ board: c, games: p || undefined, focus: id }) }) } }
  }
  for (const c of ['pts', 'ast', 'trb', 'stl', 'blk', 'tp'] as const) { const t = seasonBest(c); if (t.id === id) held.push({ text: `Most ${CAT[c]} in a season: ${n0(t[c]!)} in ${seasonLabel(t.end)}`, href: listHref({ board: `season-${c}`, focus: id, y: t.end }) }) }
  for (const t of team) if (t.rank === 1) held.push({ text: `${t.team} career record for ${t.cat}: ${n0(t.value)}`, href: t.href })
  const near = varied(NEAR.filter((u) => u.id === id).map((u) => ({ ...u, id: u.kind + u.c })), 8).map((u) => nearCard({ ...u, id }))
  return { bio: biography(id), ranks: ranks.sort((a, b) => a.rank - b.rank), team: team.sort((a, b) => a.rank - b.rank), held, former, clubs: clubsOf(id).slice(0, 12), near, season: varied((evBy.get(id) ?? []).filter((e) => e.y === NOW.season).sort((a, b) => b.s - a.s).map((e) => ({ ...e, id: e.k + (e.c ?? '') + e.d })), 12).map((e) => eventCard({ ...e, id })) }
}
const tops = new Map<string, SeasonRow>()
function seasonBest(c: 'pts' | 'ast' | 'trb' | 'stl' | 'blk' | 'tp') { let r = tops.get(c); if (!r) { for (const p of INDEX) for (const x of rowsOf(p.id, 0)) if (!r || (x[c] ?? 0) > (r[c] ?? 0)) r = x; tops.set(c, r!) } return r! }

/** The list of games like this one, at the round numbers people would say. */
function gameHref(x: ReturnType<typeof notableGames>[number]) { const f = floors(x); if (!Object.keys(f).length) f.stl = 5; return listHref({ board: featId(f), focus: x.id, on: x.date }) }
/** Built only from facts on file, so it is short for players with little on file. */
export function biography(id: string): string {
  const b = bioOf(id), p = playerOf(id), reg = rowsOf(id, 0), live = liveOf(id), all = live ? [...reg, live] : reg; if (!all.length) return ''
  const t = sum(all), last = nameOf(id).replace(/ (Jr\.|Sr\.|II|III|IV)$/, '').split(' ').slice(1).join(' ') || nameOf(id), out: string[] = []
  const codes = [...new Set([...(b?.teams ?? []), ...(live && live.team !== 'TOT' ? [live.team] : [])].map((c) => teamName(c)))]
  out.push(`${nameOf(id)} ${p?.active ? 'is' : 'was'} an NBA ${positionLabel(b?.pos ?? p?.pos ?? '').toLowerCase() || 'player'}${b?.college ? ` from ${b.college}` : ''}${b?.draft ? `, picked in round ${b.draft[1]} of the ${b.draft[0]} draft${b.draft[2] ? ` (No. ${b.draft[2]} in the round)` : ''} by the ${teamName(b.draft[3])}` : ''}.`)
  out.push(`He has played ${all.length} ${all.length === 1 ? 'season' : 'seasons'}${codes.length ? ` for the ${codes.length > 4 ? `${codes.slice(0, 3).join(', ')} and ${codes.length - 3} other teams` : and(codes)}` : ''}, averaging ${(t.pts / t.g).toFixed(1)} points${t.trb !== null ? `, ${(t.trb / t.g).toFixed(1)} rebounds` : ''} and ${((t.ast ?? 0) / t.g).toFixed(1)} assists in ${n0(t.g)} games.`.replace('He has played', p?.active ? 'He has played' : 'He played'))
  const won = champs.get(id)?.length ?? 0, n = (a: string) => awards.get(a)?.get(id)?.length ?? 0
  const list = [won && `${won} ${won === 1 ? 'championship' : 'championships'}`, n('mvp') && `${n('mvp')} MVP ${n('mvp') === 1 ? 'award' : 'awards'}`, n('fmvp') && `${n('fmvp')} Finals MVP ${n('fmvp') === 1 ? 'award' : 'awards'}`, n('dpoy') && `${n('dpoy')} Defensive Player of the Year ${n('dpoy') === 1 ? 'award' : 'awards'}`, n('all-nba') && `${n('all-nba')} All-NBA ${n('all-nba') === 1 ? 'selection' : 'selections'}`].filter(Boolean) as string[]
  if (list.length) out.push(`${last} has ${and(list)}.`)
  const best = RANKS.filter((c) => c !== 'min' && c !== 'fg').map((c) => ({ c, r: rankOf(id, c)?.rank ?? 9999 })).sort((x, y) => x.r - y.r).filter((x) => x.r <= 100).slice(0, 3)
  if (best.length) out.push(`He ranks ${and(best.map((x) => `${place(x.r)} in career ${CAT[x.c]}`))} in NBA history${LIVE_DATE ? `, through ${LIVE_DATE}` : ''}.`)
  return out.join(' ')
}

const BOOK = new Set(['mvp', 'fmvp', 'dpoy', 'all-nba', 'all-defensive'])
export type Item = { kind: 'award' | 'record' | 'milestone' | 'playoffs' | 'game' | 'career'; text: string; date?: string; big?: boolean; href?: string }
export type Year = { end: number; season: string; team: string; line: string; live: boolean; items: Item[] }
const lead: Record<string, string> = { pts: 'scoring', trb: 'rebounding', ast: 'assists', stl: 'steals', blk: 'blocks' }
const member = by(OFFICIAL_MEMBER_SEASONS.map((m) => ({ id: String(nbaPersonId(m.id) ?? ''), end: Number(m.season.slice(0, 4)) + 1 })))
/** Every season with everything on file for it, oldest first. */
export function timeline(id: string): Year[] {
  const reg = rowsOf(id, 0), live = liveOf(id), rows = live ? [...reg, live] : reg, po = rowsOf(id, 1), out: Year[] = []
  const games = notableGames(id), events = (evBy.get(id) ?? []).filter((e) => e.s >= 50 || ['first', 'high'].includes(e.k)), seen = new Set<string>()
  const crossed = new Map<number, [string, string][]>()
  // Round numbers from before the box scores, placed in their season.
  for (const [k, l] of [['pts', [5000, 10000, 15000, 20000, 25000, 30000, 35000]], ['trb', [5000, 10000, 15000, 20000]], ['ast', [5000, 7500, 10000, 15000]], ['stl', [1000, 1500, 2000, 2500, 3000]], ['blk', [1000, 2000, 3000]], ['tp', [1000, 2000, 3000, 4000]]] as const) for (const m of l) {
    let t = 0; for (const r of rows) { const v = r[k] ?? 0; if (t < m && t + v >= m && r.end < 2002) crossed.set(r.end, [...(crossed.get(r.end) ?? []), [`Passes ${n0(m)} career ${CAT[k]}`, listHref({ board: `over-${k}-${m}`, focus: id })]]); t += v }
  }
  rows.forEach((r, i) => {
    const items: Item[] = [], y = r.end, now = r === live
    const g = r.g, per = (v: number | null) => (v === null ? null : (v / g).toFixed(1))
    if (i === 0) items.push({ kind: 'career', text: `NBA debut season${bioOf(id)?.draft ? `, after being picked by the ${teamName(bioOf(id)!.draft![3])}` : ''}`, big: true })
    else if (r.team !== rows[i - 1].team && r.team !== 'TOT' && rows[i - 1].team !== 'TOT' && franchise(r.team) !== franchise(rows[i - 1].team)) items.push({ kind: 'career', text: `First season with the ${teamName(r.team)}` })
    else if (r.team === 'TOT' || (now && r.team === 'TOT')) items.push({ kind: 'career', text: 'Plays for more than one team' })
    for (const a of AWARDS) for (const w of (awards.get(a.id)?.get(id) ?? []).filter((x) => x.end === y)) items.push({ kind: 'award', text: w.tier ? `${a.name.replace(/ Teams$/, '')} ${TIER[w.tier]}` : a.name, big: !w.tier || w.tier === 1, ...(BOOK.has(a.id) ? { href: listHref({ board: a.id, focus: id }) } : {}) })
    if (MARKS.allStarMvp.rows.some(([e, w]) => e === y && w === id)) items.push({ kind: 'award', text: 'All-Star Game MVP', big: true, href: listHref({ board: 'asmvp', focus: id }) })
    if (bioOf(id)?.stars.includes(y)) items.push({ kind: 'award', text: 'All-Star', href: listHref({ board: 'stars', focus: id }) })
    for (const [k, m] of seasonTops) if (m.get(id)?.includes(y)) items.push({ kind: 'award', text: `Leads the league in ${lead[k] ?? k}, ${per(r[k as 'pts'])} a game`, big: true, href: listHref({ board: `titles-${k}`, focus: id }) })
    if (member.get(id)?.some((x) => x.end === y)) items.push({ kind: 'record', text: '50–40–90 shooting season', big: true, href: listHref({ board: 'club-504090', focus: id }) })
    const p = po.find((x) => x.end === y)
    if (champs.get(id)?.some((x) => x.end === y)) items.push({ kind: 'playoffs', text: `Wins the NBA championship with the ${teamName(FINALS_TEAMS.find((f) => f[0] === y)![1])}`, big: true, href: listHref({ board: 'rings', focus: id }) })
    else if (losers.get(id)?.some((x) => x.end === y)) items.push({ kind: 'playoffs', text: `Reaches the NBA Finals with the ${teamName(FINALS_TEAMS.find((f) => f[0] === y)![2])}`, big: true })
    if (p) items.push({ kind: 'playoffs', text: `Playoffs: ${(p.pts / p.g).toFixed(1)} points${p.trb !== null ? `, ${(p.trb / p.g).toFixed(1)} rebounds` : ''} and ${((p.ast ?? 0) / p.g).toFixed(1)} assists in ${p.g} ${p.g === 1 ? 'game' : 'games'}` })
    for (const t of crossed.get(y) ?? []) items.push({ kind: 'milestone', text: t[0], href: t[1] })
    // Before the box scores there is no day, only the season in which he climbed.
    if (y < 2002) for (const [, , c, rank, v] of (climbs.get(id) ?? []).filter((c) => c[1] === y)) items.push({ kind: 'record', text: rank === 1 ? `Becomes the all-time leader in ${CAT[c]}, with ${n0(v)}` : `Ends the season ${place(rank)} all-time in ${CAT[c]}`, big: rank <= 3, href: listHref({ board: c, focus: id }) })
    // One line for each kind of climb a season: the highest place he reached.
    const mine = events.filter((e) => e.y === y), best = new Map<string, Ev>()
    for (const e of mine) {
      if (e.k === 'game' || e.k === 'tie' || e.k === 'pos' || e.k === 'lead') continue
      const k = ['rank', 'fran', 'streak', 'season'].includes(e.k) ? e.k + e.c + e.p + (e.k === 'fran' ? e.t : '') : e.k + e.c + (e.m ?? e.d); const b = best.get(k); if (!b || (e.r ?? 0) < (b.r ?? 0) || (e.r === b.r && e.d > b.d)) best.set(k, e)
    }
    for (const e of [...best.values()].sort((a, b) => b.s - a.s).slice(0, 9)) { const c = eventCard(e); items.push({ kind: ['mile', 'club', 'count', 'first', 'high'].includes(e.k) ? 'milestone' : 'record', text: c.title.replace(`${nameOf(id)}’s `, '').replace(`${nameOf(id)}: `, '').replace(`${nameOf(id)} `, '').replace(/^./, (x) => x.toUpperCase()), date: longDay(e.d, { month: 'short', day: 'numeric' }), big: e.s >= 80, href: c.href }); seen.add(e.d + e.k) }
    for (const x of games.filter((q) => q.end === y).slice(0, 4)) items.push({ kind: 'game', text: `${and(lineOf([x.pts, x.trb, x.ast, x.stl, x.blk, x.tp]))} against ${x.opp}${x.phase === 2 ? ' in the NBA Finals' : x.phase ? ' in the playoffs' : ''}`, date: longDay(x.date, { month: 'short', day: 'numeric' }), big: x.score >= 74, href: gameHref(x) })
    if (i === rows.length - 1 && !playerOf(id)?.active) items.push({ kind: 'career', text: 'Last NBA season on file' })
    const ts = tsPct(r)
    out.push({ end: y, season: seasonLabel(y), live: now, team: r.team === 'TOT' ? 'More than one team' : teamName(r.team), line: `${n0(g)} games: ${per(r.pts)} points${r.trb !== null ? `, ${per(r.trb)} rebounds` : ''}, ${per(r.ast) ?? '0.0'} assists${ts ? `, ${(ts * 100).toFixed(1)}% true shooting` : ''}`, items })
  })
  return out
}
void KNOWN; void count; void straight; void milestone

// ——— Witnessing Greatness ———
export type Great = { id: string; name: string; team: string; headline: string; points: string[]; marks: Mark[]; /** For the line about the playoffs. */ pmarks: Mark[]; href: string; next: string | null; nextHref: string; score: number }
const RATE: Record<string, number> = { pts: 1, ast: 1, trb: 1, stl: 0.8, blk: 0.8, tp: 1, fg: 0.4, ft: 0.4, g: 0.5, min: 0.3 }
/** Current players ordered by how high they stand in history, by one rule for everybody. */
export function greatness(n = 12): Great[] {
  const out: Great[] = []
  for (const r of LIVE_ROWS) {
    const id = r.id, ranks = RANKS.map((c) => ({ c, r: rankOf(id, c)?.rank ?? 9999 })), pl = RANKS.map((c) => ({ c, r: rankOf(id, c, 1)?.rank ?? 9999 }))
    const a = (k: string, t?: number) => (awards.get(k)?.get(id) ?? []).filter((w) => !t || w.tier === t).length, won = champs.get(id)?.length ?? 0
    let score = 0
    for (const x of ranks) if (x.r <= 100) score += RATE[x.c] * (x.r === 1 ? 40 : x.r <= 3 ? 28 : x.r <= 10 ? 18 : x.r <= 25 ? 9 : x.r <= 50 ? 4 : 1.5)
    for (const x of pl) if (x.r <= 25) score += 0.5 * RATE[x.c] * (x.r === 1 ? 40 : x.r <= 3 ? 28 : x.r <= 10 ? 14 : 5)
    score += a('mvp') * 22 + a('dpoy') * 12 + a('fmvp') * 14 + a('all-nba', 1) * 5 + (a('all-nba') - a('all-nba', 1)) * 3 + won * 6 + (rankOf(id, 'pts') ? 0 : 0)
    const td = count(id, 'td', 0); if (KNOWN.has(id) && td >= 50) score += td >= 150 ? 30 : 14
    const single = MARKS.games.filter(([, , l]) => l.some((x) => x[0] === id)); score += single.length * 25
    if (score < 30) continue
    const top = ranks.filter((x) => x.r <= 25 && x.c !== 'min' && x.c !== 'fg').sort((x, y) => x.r - y.r || RATE[y.c] - RATE[x.c]), points: string[] = []
    if (top.length) points.push(`${top.slice(0, 4).map((x) => `${place(x.r)} in ${CAT[x.c]}`).join(', ')} all-time.`)
    const ptop = pl.filter((x) => x.r <= 5 && x.c !== 'min' && x.c !== 'fg').sort((x, y) => x.r - y.r); if (ptop.length) points.push(`In the playoffs: ${ptop.slice(0, 3).map((x) => `${place(x.r)} in ${CAT[x.c]}`).join(', ')}.`)
    const h = [a('mvp') && `${a('mvp')} MVP${a('mvp') > 1 ? 's' : ''}`, won && `${won} ${won > 1 ? 'titles' : 'title'}`, a('fmvp') && `${a('fmvp')} Finals MVP${a('fmvp') > 1 ? 's' : ''}`, a('dpoy') && `${a('dpoy')} Defensive Player of the Year ${a('dpoy') > 1 ? 'awards' : 'award'}`, a('all-nba') && `${a('all-nba')} All-NBA ${a('all-nba') > 1 ? 'teams' : 'team'}`].filter(Boolean) as string[]; if (h.length) points.push(`${and(h)}.`)
    for (const [c, v] of single.map((m) => [m[0], m[1]] as const)) points.push(`Holds the NBA record of ${v} ${CAT[c]} in a game.`)
    if (KNOWN.has(id) && td >= 32) points.push(`${n0(td)} triple-doubles.`)
    const club = clubsOf(id)[0]; if (club && club.size <= 5) points.push(club.size === 1 ? `The only player ever ${club.name.includes('club') ? 'in the' : 'with'} ${club.name}.` : `One of ${club.size} players ever with ${club.name.includes('club') ? `membership in the ${club.name}` : club.name}.`)
    const near = NEAR.filter((u) => u.id === id && u.s >= 50 && u.kind !== 'pos').sort((x, y) => y.s - x.s || x.games - y.games)[0], card = near ? nearCard(near) : null
    const latest = (evBy.get(id) ?? []).find((e) => e.y === NOW.season && e.s >= 66 && ['rank', 'mile', 'club', 'record', 'lead', 'season'].includes(e.k)), name = nameOf(id), one = top[0]
    const headline = near && near.games <= 10 ? `${name} Is Closing In on Another Piece of History` : one?.r === 1 ? `${name} Keeps Extending the All-Time Record for ${title(CAT[one.c])}` : latest && latest.k === 'rank' ? `${name} Climbs to ${place(latest.r!)} in All-Time ${title(CAT[latest.c!])}` : one ? `${name}: ${place(one.r)} in NBA History in ${title(CAT[one.c])}` : `${name} Is Building a Historic Career`
    out.push({ id, name, team: r.team === 'TOT' ? playerOf(id)?.team ?? '' : franchise(r.team), headline, points: points.slice(0, 4), next: card ? `${card.title.replace(`${name} is `, 'Next: ')}.` : null, nextHref: card ? card.board : one ? listHref({ board: one.c, focus: id }) : `/player/${id}#history`, href: near && near.games <= 10 ? card!.href : latest && one?.r !== 1 && latest.k === 'rank' ? listHref({ board: latest.c!, focus: id }) : one ? listHref({ board: one.c, focus: id }) : `/player/${id}#history`, pmarks: ptop.slice(0, 3).map((x): Mark => [`${place(x.r)} in ${CAT[x.c]}`, listHref({ board: x.c, games: 1, focus: id })]), marks: [...ranks.filter((x) => x.r <= 25).map((x): Mark => [`${place(x.r)} in ${CAT[x.c]}`, listHref({ board: x.c, focus: id })]), ...(td >= 32 ? [[`${n0(td)} triple-doubles`, listHref({ board: 'td', focus: id })] as Mark] : []), ...HONOR.filter(([k]) => (k === 'rings' ? won : a(k))).map(([k, w]): Mark => [`${k === 'rings' ? won : a(k)} ${w}${(k === 'rings' ? won : a(k)) > 1 ? 's' : ''}`, listHref({ board: k, focus: id })]), ...(club && club.size <= 5 ? [[club.size === 1 ? 'The only player ever' : `One of ${club.size} players ever`, listHref({ board: club.id, focus: id })] as Mark] : []), ...single.map((m): Mark => [`the NBA record of ${m[1]} ${CAT[m[0]]} in a game`, listHref({ board: `high-${m[0]}`, focus: id })])], score })
  }
  return out.sort((x, y) => y.score - x.score).slice(0, n)
}
const HONOR = [['mvp', 'MVP'], ['rings', 'title'], ['fmvp', 'Finals MVP'], ['all-nba', 'All-NBA team'], ['dpoy', 'Defensive Player of the Year award']] as const
const title = (s: string) => s.replace(/\b[a-z]/g, (c) => c.toUpperCase())
