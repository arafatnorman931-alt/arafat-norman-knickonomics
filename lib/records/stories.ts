// Server-only: turns what the engine found into the featured stories at the top of the home page.
// Rules only, no player is named. A story needs ABO's own count, or an nba.com announcement until the box score arrives.
import confirmedJson from '@/data/records/confirmed.json'
import feedJson from '@/data/media/feed.json'
import postsJson from '@/data/media/posts.json'
import { seasonLabel } from '@/lib/history/engine'
import { LAST, LIVE_ROWS, ROWS, bioOf, nameOf } from '@/lib/history/store'
import { videoFor, type MediaItem } from '@/lib/media-feeds.mjs'
import { MARKS, NEAR, NOW, TEAM_EVENTS, and, careerList, eventCard, n0, nearCard, nick, ord, rankOf, teamFull, varied, type Ev } from '@/lib/records/store'
import { teamListed } from '@/lib/records/feats'
import { listHref, type Mark } from '@/lib/records/links'
import { CAT, longDay, type Card } from '@/lib/records/words'

export type Story = {
  key: string; id: string; name: string; team: string; date: string; kicker: string; headline: string; text: string; why: string[]
  stats: { label: string; value: string; note: string; href?: string }[]; table: { title: string; cols: string[]; rows: { id: string; name: string; team: string; cells: [string, string][]; me: boolean }[] } | null
  before: { title: string; people: { id: string; name: string; note: string }[] } | null; with: { id: string; name: string; team: string } | null
  /** More official videos from the same day. */ clips?: { id: string; title: string; source: string }[]
  sources: { label: string; url: string }[]; video: { id: string; title: string; source: string } | null; posts: { embed: string; url: string; source: string; fix: string; info: string }[]
  href: string; board: string; /** The list the headline comes from, and phrases below it that open their own. */ list: string; marks: Mark[]; provisional: boolean; score: number
}
type Confirmed = Ev & { src: string }
/** Announced by the league, not in the box scores yet. */
export const EARLY = (confirmedJson.events as unknown as Confirmed[]).filter((e) => e.d > NOW.through && new URL(e.src).hostname.endsWith('nba.com'))
const early = new Map(EARLY.filter((e) => e.k === 'rank' && !e.p).map((e) => [e.id + e.c, e]))
const total = (id: string, c: string) => early.get(id + c)?.v ?? rankOf(id, c)?.value ?? 0
const rankNow = (id: string, c: string) => { const v = total(id, c); return v ? 1 + careerList(c).filter((x) => x.id !== id && total(x.id, c) > v).length : 9999 }

// ——— Two lists at once ———
const PAIR = ['pts', 'ast', 'trb', 'stl', 'blk', 'tp'] as const
const LEVELS = [3, 5, 10, 20, 25]
const topOf = (c: string, t: number) => careerList(c).slice(0, t + 5).map((x) => x.id).concat([...early.values()].filter((e) => e.c === c).map((e) => e.id)).filter((x, i, a) => a.indexOf(x) === i && rankNow(x, c) <= t)
export type Combo = { level: number; cats: [string, string]; members: string[] }
/** Did this climb put him in the top N of two career lists, where few others stand? */
export function comboOf(e: Ev): Combo | null {
  if (e.k !== 'rank' || e.p || !PAIR.includes(e.c as 'pts')) return null
  const was = e.r! + (e.n ?? 1), found: Combo[] = []
  for (const level of LEVELS) if (e.r! <= level && was > level) for (const c of PAIR) if (c !== e.c && rankNow(e.id, c) <= level) {
    const other = new Set(topOf(c, level)), members = topOf(e.c!, level).filter((id) => other.has(id)).sort((a, b) => rankNow(a, 'pts') - rankNow(b, 'pts'))
    if (members.includes(e.id) && members.length <= 5) found.push({ level, cats: [c, e.c!].sort((a, b) => PAIR.indexOf(a as 'pts') - PAIR.indexOf(b as 'pts')) as [string, string], members })
  }
  return found.sort((a, b) => a.members.length - b.members.length || a.level - b.level)[0] ?? null
}
/** Players who stood in both top Ns when an earlier season ended, and no longer do: id → last such season. */
const pastCache = new Map<string, Map<string, number>>()
export function onceInBoth(level: number, [a, b]: [string, string]) {
  const key = level + a + b; let out = pastCache.get(key); if (out) return out
  out = new Map(); const run = new Map<string, { a: number; b: number }>(), by = new Map<number, typeof ROWS>()
  for (const r of ROWS) if (!r.phase) by.set(r.end, [...(by.get(r.end) ?? []), r])
  // Lists mean little until the league has a history: ten seasons of counting for the younger of the two.
  const start = Math.max(...[a, b].map((c) => ({ stl: 1974, blk: 1974, tp: 1980, trb: 1951 })[c] ?? 1947)) + 10
  for (let y = 1947; y <= LAST; y++) {
    for (const r of by.get(y) ?? []) { const t = run.get(r.id) ?? run.set(r.id, { a: 0, b: 0 }).get(r.id)!; const v = r as unknown as Record<string, number | null>; t.a += v[a] ?? 0; t.b += v[b] ?? 0 }
    if (y < start) continue
    const l = [...run], cut = (k: 'a' | 'b') => l.map((x) => x[1][k]).sort((p, q) => q - p)[level - 1], ca = cut('a'), cb = cut('b')
    for (const [id, t] of l) if (t.a >= ca && t.b >= cb) out.set(id, y)
  }
  for (const id of [...out.keys()]) if (rankNow(id, a) <= level && rankNow(id, b) <= level) out.delete(id)
  pastCache.set(key, out); return out
}

export const teamOf = (id: string) => LIVE_ROWS.find((r) => r.id === id)?.team ?? bioOf(id)?.teams.at(-1) ?? ''
const upper = (s: string) => s[0].toUpperCase() + s.slice(1)
const live = (id: string) => LIVE_ROWS.find((r) => r.id === id)
export function careerStats(id: string, first?: string, second?: string) {
  const lead = (c: string) => (c === first ? 0 : c === second ? 1 : 2)
  const l = PAIR.map((c) => ({ c, v: total(id, c), r: rankNow(id, c) })).filter((x) => x.v > 0).sort((a, b) => lead(a.c) - lead(b.c) || a.r - b.r).slice(0, 4)
  return l.map((x) => ({ label: `Career ${CAT[x.c]}`, value: n0(x.v), note: x.r <= 500 ? `${ord(x.r)} all-time` : '', href: listHref({ board: x.c, focus: id }) }))
}
const ranksTable = (cats: string[], ids: string[], me: string, title: string): Story['table'] => ({ title, cols: cats.map((c) => upper(CAT[c])), rows: ids.map((id) => ({ id, name: nameOf(id), team: teamOf(id), me: id === me, cells: cats.map((c) => [ord(rankNow(id, c)), n0(total(id, c))]) })) })

const FEED = feedJson.items as MediaItem[]
type Post = { url: string; source: string; date: string; player: string; cat: string; title?: string; fix?: string; info?: string }
const near2 = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) <= 86_400_000
/** Only these platforms, and only their own embed address. */
export function embedOf(url: string): string | null {
  const t = url.match(/^https:\/\/www\.threads\.(?:com|net)\/@([\w.]+)\/post\/([\w-]+)\/?$/); if (t) return `https://www.threads.com/@${t[1]}/post/${t[2]}/embed`
  const i = url.match(/^https:\/\/www\.instagram\.com\/(?:[\w.]+\/)?(p|reel)\/([\w-]+)\/?$/); return i ? `https://www.instagram.com/${i[1]}/${i[2]}/embed/captioned/` : null
}
function media(e: Ev, name: string): Pick<Story, 'sources' | 'video' | 'posts'> {
  const mine = (p: Post) => p.player === e.id && p.cat === (e.c ?? '') && near2(p.date, e.d)
  const posts = (postsJson.posts as Post[]).filter(mine).flatMap((p) => { const embed = embedOf(p.url); return embed ? [{ embed, url: p.url, source: p.source, fix: p.fix ?? '', info: p.info ?? '' }] : [] }), v = videoFor(FEED, { name, date: e.d, teams: [nick(e.t), nick(e.o)] })
  const src = (e as Confirmed).src, articles = (postsJson.articles as Post[]).filter(mine)
  return {
    video: v ? { id: v.v, title: v.title, source: v.source } : null, posts,
    sources: [...articles.map((a) => ({ label: `${a.source}: ${a.title}`, url: a.url })), ...(src && !articles.some((a) => a.url === src) ? [{ label: 'NBA.com', url: src }] : []), ...posts.map((p) => ({ label: `${p.source} on ${p.url.includes('instagram') ? 'Instagram' : 'Threads'}${p.info ? ' (' + p.info.replace(/\.$/, '') + ')' : ''}`, url: p.url })), ...(v ? [{ label: `${v.source} on YouTube: ${v.title}`, url: `https://www.youtube.com/watch?v=${v.v}` }] : []), ...(src ? [] : [e.d === NOW.night ? { label: 'Box score data: Highlightly', url: 'https://highlightly.net/nba-api/' } : { label: 'Box score data: SportsDataverse (CC BY 4.0)', url: 'https://github.com/sportsdataverse/hoopR-nba-data' }])],
  }
}

const LISTED = [...PAIR, 'fg', 'ft', 'g', 'min'] as string[]
export function playerStory(e: Ev): Story {
  const card = eventCard(e), name = card.name, combo = comboOf(e), c = e.c ?? 'pts', isEarly = 'src' in e
  let headline = card.title, table: Story['table'] = null, before: Story['before'] = null, buddy: Story['with'] = null; const why: string[] = []
  if (combo) {
    const [a, b] = combo.cats, others = combo.members.filter((x) => x !== e.id), lists = `the all-time top ${combo.level} in both ${CAT[a]} and ${CAT[b]}`
    headline = others.length === 0 ? `${name} is the only player in ${lists}` : others.length === 1 ? `${name} joins ${nameOf(others[0])} as the only players in ${lists}` : `${name} becomes one of ${combo.members.length} players in ${lists}`
    table = ranksTable(combo.cats, combo.members, e.id, `Top ${combo.level} in both, today`)
    if (others.length) buddy = { id: others[0], name: nameOf(others[0]), team: teamOf(others[0]) }
    const past = [...onceInBoth(combo.level, combo.cats)].sort((x, y) => y[1] - x[1])
    why.push(`${upper(CAT[a])} and ${CAT[b]} reward different skills, so the two lists share few names. Of everyone who has played in the NBA, ${combo.members.length === 1 ? 'one player is' : `${combo.members.length} players are`} in the top ${combo.level} of both today.`)
    if (past.length) { before = { title: 'Stood in both before, then were passed', people: past.slice(0, 6).map(([id, y]) => ({ id, name: nameOf(id), note: `last in ${seasonLabel(y)}` })) }; why.push(`He is not the first ever to stand in both. ${and(past.slice(0, 3).map(([id]) => nameOf(id)))}${past.length > 3 ? ` and ${past.length - 3} more` : ''} did too, on the shorter lists of their time.`) }
    else why.push('No one else has stood in both when a season ended.')
  } else {
    if (e.k === 'club') { headline = e.n === 1 ? `${name} is the first player ever with ${feats(e)}` : `${name} is the ${ord(e.n!)} player ever with ${feats(e)}`; why.push('Many players reach one of these marks. Very few last long enough, at a high enough level, to reach them all.') }
    if (card.why) why.push(card.why)
    if (e.k === 'rank' && !e.p && LISTED.includes(c)) { const l = careerList(c).filter((x) => x.id !== e.id), at = l.findIndex((x) => total(x.id, c) <= e.v!), ids = [...l.slice(Math.max(0, at - 2), at).map((x) => x.id), e.id, ...l.slice(at, at + 2).map((x) => x.id)].sort((x, y) => rankNow(x, c) - rankNow(y, c)); table = ranksTable([c], ids, e.id, `All-time ${CAT[c]}`) }
    if (card.peers.length) before = { title: ['rank', 'fran', 'pos', 'season', 'rseason'].includes(e.k) ? 'Players he passed' : e.k === 'tie' ? 'Level with' : e.k === 'age' || e.k === 'fgame' || e.k === 'record' || (e.k === 'mix' && e.m !== undefined) ? 'Held it before' : 'Did it before him', people: card.peers }
    else if (e.k === 'game' && e.q?.[0]) before = { title: 'The last to do it', people: [{ id: e.q[0][0], name: nameOf(e.q[0][0]), note: longDay(String(e.q[0][2])) }] }
  }
  if (combo) { const up = careerList(c).filter((x) => x.id !== e.id && total(x.id, c) > e.v!).at(-1); if (up) why.push(`Next ahead of him in ${CAT[c]}: ${nameOf(up.id)}, ${n0(total(up.id, c) - e.v! + 1)} away.`) }
  const own = e.k === 'fran' ? [{ label: `${upper(CAT[c])} for the ${nick(e.t)}`, value: n0(e.v!), note: `${ord(e.r!)} in team history`, href: card.href }] : e.k === 'rank' && !PAIR.includes(c as 'pts') ? [{ label: `Career ${CAT[c]}`, value: n0(e.v!), note: `${ord(e.r!)} all-time`, href: card.href }] : e.k === 'rseason' ? [{ label: `${upper(CAT[c])} as a rookie`, value: n0(e.v!), note: `${ord(e.r!)} all-time`, href: card.href }] : []
  const list = combo ? listHref({ board: `both-${combo.level}-${combo.cats.join('-')}`, focus: e.id }) : card.href, marks: Mark[] = combo ? [...card.marks, ...(combo.members.length > 1 ? [[`${combo.members.length} players are`, list] as Mark] : [])] : card.marks
  const lines = e.b ? [{ label: 'Points', value: String(e.b[0]), note: 'that night' }, { label: 'Rebounds', value: String(e.b[1]), note: 'that night' }, { label: 'Assists', value: String(e.b[2]), note: 'that night' }, { label: 'Shooting', value: `${e.b[7]}/${e.b[8]}`, note: 'that night' }] : null
  return { key: card.key, id: e.id, name, team: e.t, date: e.d, kicker: isEarly ? 'History Made' : card.status, headline, text: isEarly ? card.text.replace('and now has', 'and reached') : card.text, why, stats: lines ?? [...own, ...careerStats(e.id, e.c, combo?.cats.find((x) => x !== e.c))].slice(0, 4), table, before, with: buddy, ...media(e, name), href: `/player/${e.id}#history`, board: list, list, marks, provisional: isEarly, score: score(e, combo) }
}
const feats = (e: Ev) => and(Object.entries(e.f!).map(([k, v]) => `${n0(v)} ${CAT[k]}`))
/** The team list an event belongs to, opened at that night or that run. */
export const teamHref = (e: Ev, own = !!e.fr || !teamListed(e.c!, e.t, false, e.v!)) => listHref({ board: `team-${e.c}`, team: own ? e.t : undefined, focus: e.t, on: !teamListed(e.c!, e.t, own, e.v!) ? undefined : e.c === 'streak' ? e.from : e.d })
const TEAM_WORD: Record<string, string> = { pts: 'points', tp: 'three-pointers', ast: 'assists' }
export function teamStory(e: Ev): Story {
  const name = teamFull(e.t), c = e.c!, v = e.v!, q = (e.q ?? []) as unknown as [string, number, string][], franchise = !!e.fr, where = franchise ? `in franchise history since 2001–02` : 'since 2001–02'
  const what = c === 'streak' ? `${v} wins in a row` : c === 'margin' ? `a ${v}-point win` : `${v} ${TEAM_WORD[c]} in a game`
  const top = q[0], tied = !!top && top[1] === v
  const headline = c === 'streak' ? `${name}: ${what}${franchise ? ', their longest run since 2001–02' : `, ${e.r === 1 ? 'the longest' : `the ${ord(e.r!)}-longest`} run since 2001–02`}` : `${name}: ${what}, ${franchise || e.r === 1 ? (tied ? 'level with the most' : c === 'margin' ? 'the biggest' : 'the most') : `the ${ord(e.r!)}-${c === 'margin' ? 'biggest' : 'most'}`} ${where}`
  return { key: `team_${e.d}_${e.t}_${c}`, id: '', name, team: e.t, date: e.d, kicker: 'Team History', headline, text: c === 'streak' ? `The run began on ${longDay(e.from!)}.` : `They beat or met the ${nick(e.o)}: ${e.score![0]}–${e.score![1]}.`.replace('beat or met', e.score![0] > e.score![1] ? 'beat' : 'lost to'), why: [franchise && top ? `Their best had been ${top[1]}, on ${longDay(top[2])}.` : q.length ? `The best before: ${and(q.map(([t, n, d]) => `${teamFull(t)} (${n}, ${longDay(d, { month: 'short', year: 'numeric' })})`))}.` : '', 'Team records on ABO are counted from box scores, which begin in 2001–02. Older marks can be higher.'].filter(Boolean), stats: c === 'streak' ? [{ label: 'Straight wins', value: String(v), note: 'regular season' }] : [{ label: upper(TEAM_WORD[c] ?? 'winning margin'), value: String(v), note: 'that night' }, { label: 'Final score', value: `${e.score![0]}–${e.score![1]}`, note: `against the ${nick(e.o)}` }], table: null, before: null, with: null, ...media(e, name), href: `/records?view=teams&team=${e.t}`, board: teamHref(e), list: teamHref(e), marks: [], provisional: false, score: e.s }
}
/** How much a story matters: what the engine gave it, plus rarity. */
export function score(e: Ev, combo: Combo | null) {
  let s = e.s
  if (combo) s += 26 - combo.members.length * 3 + (combo.level <= 10 ? 8 : 0)
  if (e.k === 'fran' && e.r === 1) s += 10
  if (e.k === 'rank' && e.r === 1) s += 20
  if ((e.k === 'mile' || e.k === 'club') && e.n! <= 5) s += 12
  return s
}
const days = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 86_400_000)
/** Still true today, and big enough to lead the page. */
export const stands = (e: Ev) => (e.k === 'rank' && !e.p && LISTED.includes(e.c!) ? rankNow(e.id, e.c!) <= e.r! : e.k === 'fran' ? e.r! <= 2 : true)
/** The stories to show: newest and rarest first, one for each player. Quiet weeks look further back. */
export function featured(n = 8): Story[] {
  const pool = [...EARLY, ...(NOW.season > LAST ? NOW.events : [])], latest = pool.reduce((m, e) => (e.d > m ? e.d : m), NOW.through)
  for (const window of [10, 21, 45, 400]) {
    const l = pool.filter((e) => days(latest, e.d) <= window && !['count', 'first', 'high', 'tie', 'pos'].includes(e.k) && e.s >= 50 && stands(e)).map((e) => ({ id: e.id, e, w: score(e, comboOf(e)) - days(latest, e.d) * 2.5 })).filter((x) => score(x.e, null) >= 56 || x.w >= 56)
    const teams = TEAM_EVENTS.filter((e) => e.y === NOW.season && days(latest, e.d) <= window && e.s >= 60).map((e) => ({ id: 'team' + e.t, e, w: e.s - days(latest, e.d) * 2.5 }))
    const best = varied([...l, ...teams].sort((a, b) => b.w - a.w), n)
    if (best.length >= 5 || window === 400) return best.map((x) => (x.e.k === 'team' ? teamStory(x.e) : playerStory(x.e)))
  }
  return []
}
/** Close marks, without one the league has just announced as reached. */
export const approaching = (l: Card[]) => l.filter((c) => { const e = early.get(c.id + c.cat); return !(e && c.progress && e.v! >= c.progress.target) })
export { MARKS, NEAR, nearCard, live }
