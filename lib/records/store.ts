// Server-only: reads what scripts/build-records.mjs found and words it. No player is named in this file.
import archiveJson from '@/data/records/archive.json'
import countsJson from '@/data/records/counts.json'
import gamesJson from '@/data/records/games.json'
import marksJson from '@/data/records/marks.json'
import memoryJson from '@/data/records/memory.json'
import rareJson from '@/data/records/rare.json'
import nowJson from '@/data/records/now.json'
import teamsJson from '@/data/records/teams.json'
import { seasonLabel } from '@/lib/history/engine'
import { INDEX, LAST, LIVE_ROWS, bioOf, leaders, defaults, nameOf, playerOf, rowsOf } from '@/lib/history/store'
import { LEAGUE_ROWS } from '@/lib/league/store'
import { STORED } from '@/lib/live/feed'
import { TEAM_NOW } from '@/lib/salary/team-names'
import confirmedJson from '@/data/records/confirmed.json'
import { mixId } from '@/lib/records/mix.mjs'
import { gameScore, isNotable } from '@/lib/records/engine.mjs'
import { clubId, featId, listHref, profileHref, type Mark } from '@/lib/records/links'
import { CAT, RUN, longDay, type Card, type Section } from '@/lib/records/words'

export type Ev = { k: string; d: string; id: string; t: string; o: string; c?: string; p: number; v?: number; r?: number; n?: number; u?: number; m?: number; s: number; y: number; q?: [string, number, (string | number)?][]; b?: number[]; f?: Record<string, number>; from?: string; age?: number; young?: number; pos?: string; mine?: number; g?: string; fr?: number; score?: [number, number]; /** Combined feats: his place among those who did it for the team, and who came before him. */ tr?: number; tq?: [string, number][]; /** What the NBA says holds for all of its history, not only since 2001–02. */ all?: ('age' | 'team')[]; src?: string }
export type Near = { id: string; team: string; kind: string; c: string; p: number; have: number; target: number; need: number; now?: number; r?: number; n?: number; q?: [string, number]; s: number; pos?: string; fran?: string; rate: number; games: number; last: string }
type Now = { season: number; through: string; /** The newest day whose box scores came the same night, from Highlightly. */ night?: string; updatedAt: string; events: Ev[]; upcoming: Near[]; streaks: { id: string; team: string; c: string; n: number; from: string; to: string; r: number }[]; counts: CountRow[]; teams: Record<string, number[][]>; best: Record<string, [string, [number, string, string]][]>; games: GameRow[]; teamEvents?: Ev[] }
export type CountRow = [string, number[] | 0, number[] | 0, number[] | 0, number[] | 0]
export type GameRow = [string, number, number, string, string, string, number, number, number, number, number, number, number, number, number, number, number]
export const NOW = nowJson as unknown as Now
export const ARCHIVE = archiveJson as unknown as { since: number; through: number; events: Ev[]; climbs: [string, number, string, number, number][] }
export const MARKS = marksJson as unknown as { source: { label: string; url: string }; games: [string, number, [string, string, string][]][]; streaks: [string, number, string, string][]; tripleDoubles: { source: { label: string; url: string }; rows: [string, number][] }; allStarMvp: { source: { label: string; url: string }; rows: [number, string][] } }
export const GAMES = [...(gamesJson.rows as unknown as GameRow[]), ...NOW.games]
/** The new season's files may already hold a season that this morning's file still lists. Count it once. */
const fresh = NOW.season > LAST
/** One big night can open several clubs at once. The smallest one is the news. */
const oneClub = (l: Ev[]) => { const best = new Map<string, Ev>(); for (const e of l) if (e.k === 'club') { const k = e.d + e.id, b = best.get(k); if (!b || e.n! < b.n!) best.set(k, e) } return l.filter((e) => e.k !== 'club' || best.get(e.d + e.id) === e) }
export const EVENTS: Ev[] = oneClub([...(fresh ? NOW.events : []), ...ARCHIVE.events.concat(rareJson.events as unknown as Ev[]).sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : b.s - a.s))])
/** Team feats, newest first. They have no player, so they are kept apart from EVENTS. */
export const TEAM_EVENTS: Ev[] = [...(fresh ? NOW.teamEvents ?? [] : []), ...(rareJson.teams as unknown as Ev[]).slice().sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : b.s - a.s))]
export const COUNT_KEYS = countsJson.keys, FINALS_KEYS = countsJson.finals
export const COUNTS = new Map((countsJson.rows as unknown as CountRow[]).map((r) => [r[0], r]))
if (fresh) for (const r of NOW.counts) COUNTS.set(r[0], r)
export const KNOWN = new Set([...(memoryJson.known as string[]), ...LIVE_ROWS.map((r) => r.id).filter((id) => !COUNTS.has(id) || NOW.counts.some((c) => c[0] === id && !(countsJson.rows as unknown as CountRow[]).some((x) => x[0] === id)))])
export const BEST_RUNS = (fresh ? NOW.best : (memoryJson.bestRuns as unknown)) as Now['best']
/** Franchise → rows of [id, ...FRANCHISE totals], this season included. */
export const TEAM_KEYS = teamsJson.fields as string[]
export const TEAM_TOTALS = Object.fromEntries(Object.entries(teamsJson.teams as unknown as Record<string, (string | number)[][]>).map(([t, rows]) => { const m = new Map(rows.map((r) => [String(r[0]), r])); if (fresh) for (const r of (NOW.teams[t] ?? []) as unknown as (string | number)[][]) m.set(String(r[0]), r); return [t, [...m.values()]] }))
export const count = (id: string, key: string, phase: 0 | 1 | 2) => { const r = COUNTS.get(id)?.[(phase + 1) as 1]; return r ? r[COUNT_KEYS.indexOf(key)] : 0 }

const n0 = (n: number) => Math.round(n).toLocaleString('en-US')
export const ord = (n: number) => n.toLocaleString('en-US') + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')
const place = (r: number) => (r === 1 ? 'first' : ord(r))
const and = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`)
const team = (t: string) => TEAM_NOW[t] ?? t
const nick = (t: string) => { const n = team(t); return n === 'Portland Trail Blazers' ? 'Trail Blazers' : n.split(' ').at(-1)! }
const PHASE = ['', 'playoff ', 'Finals ']
const WHERE = ['', ' in the playoffs', ' in the NBA Finals']
const one = (c: string, n: number) => (n === 1 ? CAT[c].replace(/^games/, 'game').replace(/(?<!^game.*)s$/, '') : CAT[c])
export const lineOf = (b: number[]) => [[b[0], 'points'], [b[1], 'rebounds'], [b[2], 'assists'], [b[3], 'steals'], [b[4], 'blocks'], [b[5], 'threes']].filter(([v, w]) => (w === 'steals' || w === 'blocks' ? (v as number) >= 4 : w === 'threes' ? (v as number) >= 6 : w === 'points' ? true : (v as number) >= 5)).map(([v, w]) => `${v} ${w}`)
const AGE_WORDS: Record<string, string> = { pts30: 'a 30-point game', pts40: 'a 40-point game', pts50: 'a 50-point game', pts60: 'a 60-point game', td: 'a triple-double', td30: 'a 30-point triple-double', td40: 'a 40-point triple-double', trb20: 'a 20-rebound game', ast15: 'a 15-assist game', ast20: 'a 20-assist game', tp8: 'eight threes in a game', tp10: 'ten threes in a game', blk8: 'eight blocks in a game' }
const POSITION: Record<string, string> = { G: 'guards', F: 'forwards', C: 'centers' }

// ——— Combined feats ———
/** Marks the NBA itself has confirmed for all of its history. ABO's own count begins in 2001–02, so only these may say more. */
const TOLD = new Map((confirmedJson.events as unknown as Ev[]).filter((e) => e.k === 'mix' && e.f).map((e) => [e.d + e.id + mixId(e.f!), e]))
const told = (e: Ev) => TOLD.get(e.d + e.id + mixId(e.f!))
/** Announced, with no box score on file yet: the lists cannot show the game, so they open without it. */
const waiting = (e: Ev) => !!e.src && e.d > NOW.through
const mixWords = (f: Record<string, number>) => and(Object.entries(f).map(([k, v]) => `${v}+ ${k === 'tp' ? 'threes' : CAT[k]}`))
const ageText = (a: number) => `${Math.floor(a)} years, ${Math.floor((a % 1) * 365)} days`

// ——— Who led before, and since when ———
const firsts = new Map<string, { id: string; when: string; year: number }[]>()
{
  for (const [id, y, c, r] of ARCHIVE.climbs) if (r === 1) { const k = c + 0; firsts.set(k, [...(firsts.get(k) ?? []), { id, when: seasonLabel(y), year: y }]) }
  for (const e of EVENTS) if (e.k === 'rank' && e.r === 1 && e.c) { const k = e.c + e.p, l = firsts.get(k) ?? []; const had = l.find((x) => x.id === e.id && Math.abs(x.year - e.y) < 1); if (had) had.when = longDay(e.d); else l.push({ id: e.id, when: longDay(e.d), year: e.y }); firsts.set(k, l) }
}
/** Everyone who has held first place on an all-time career list, oldest first. */
export const reigns = (c: string, p = 0) => [...(firsts.get(c + p) ?? [])].sort((a, b) => a.year - b.year)
const reignOf = (c: string, p: number, id: string) => reigns(c, p).filter((x) => x.id === id).at(-1)

/** Full career list, best first, this season included. */
const lists = new Map<string, { id: string; value: number; rank: number }[]>()
export function careerList(c: string, p: 0 | 1 = 0) {
  const k = c + p; let l = lists.get(k)
  if (!l) { l = leaders({ ...defaults, stat: c, mode: 'total', phase: p, to: p ? LAST : defaults.to }).filter((r) => r.value > 0); lists.set(k, l) }
  return l
}
const nextUp = (c: string, id: string) => { const l = careerList(c), i = l.findIndex((x) => x.id === id); if (i <= 0) return null; let j = i - 1; while (j > 0 && l[j].value === l[i].value) j--; return l[j].value > l[i].value ? { ...l[j], need: l[j].value - l[i].value + 1 } : null }

const schedule = STORED.games.filter((g) => g.state === 'scheduled' || g.state === 'live')
const nextGame = (t: string) => { const g = schedule.find((x) => x.home.tricode === t || x.away.tricode === t); return g ? { date: g.date, opp: g.home.tricode === t ? g.away.tricode : g.home.tricode, home: g.home.tricode === t, startUtc: g.startUtc ?? null } : null }
const injuries = new Map(LEAGUE_ROWS.filter((r) => r.injury && r.nbaId).map((r) => [String(r.nbaId), { O: 'Out', D: 'Day to day', S: 'Out for the season' }[r.injury!.status] ?? null]))
/** Box-score field a live feed uses for each statistic. */
const LIVE: Record<string, string> = { pts: 'pts', trb: 'reb', ast: 'ast', stl: 'stl', blk: 'blk', tp: 'tpm', fg: 'fgm', ft: 'ftm' }

const HIGHS = new Set(['pts', 'trb', 'ast', 'stl', 'blk', 'tp', 'ft', 'fg']), ROOKIE_MIN: Record<string, number> = { pts: 30, trb: 20, ast: 15, stl: 5, blk: 5, tp: 8 }, TEAM_MIN: Record<string, number> = { ...ROOKIE_MIN, tp: 7 }
/** The list behind an event, opened at the player, the game or the season it is about. One rule for each kind of event, never for a player. */
export function eventLinks(e: Ev): { href: string; marks: Mark[] } {
  const c = e.c ?? 'pts', id = e.id, games = e.p || undefined, focus = id, on = e.d
  const rank = (o: object = {}) => listHref({ board: c, games, focus, ...o }), ahead = (n: number) => `Only ${n0(n)} ${n === 1 ? 'player has' : 'players have'} more`
  switch (e.k) {
    case 'rank': case 'tie': case 'lead': return { href: rank(), marks: [...(e.r! > 1 && e.k === 'rank' ? [[ahead(e.r! - 1), rank({ part: 'above' })] as Mark] : []), ...(e.k === 'rank' && e.r === 1 && reigns(c, e.p).length > 1 ? [['ever held first place', rank({ part: 'led' })] as Mark] : []), [n0(e.v!), rank()]] }
    case 'record': case 'tierecord': return { href: listHref({ board: HIGHS.has(c) ? `high-${c}` : c, focus, on }), marks: [] }
    case 'mile': { const to = listHref({ board: `over-${c}-${e.m}`, games, focus }); return { href: to, marks: [[e.n === 1 ? 'the first player in NBA history' : `the ${ord(e.n!)} player in NBA history`, to]] } }
    case 'count': return { href: rank(), marks: [] }
    case 'club': { const to = listHref({ board: clubId(e.f!), focus }); return { href: to, marks: [[e.n === 1 ? 'No other player in NBA history' : `Only ${e.n} players in NBA history`, to]] } }
    case 'game': {
      const f = e.f ?? {}, board = featId(f), to = listHref({ board, focus, on }), last = e.q?.[0], u = (e.u ?? 0) + (e.mine ? 0 : 1)
      return { href: to, marks: e.n ? [[`${n0(e.n + 1)} games`, to], [`${n0(u)} ${u === 1 ? 'player' : 'players'}`, listHref({ board: featId(f, { who: true }), focus })], ...(last ? [[nameOf(last[0]), listHref({ board, focus: last[0], on: String(last[2]) })] as Mark] : [])] : [] }
    }
    case 'streak': return { href: listHref({ board: `run-${c}`, focus }), marks: [] }
    case 'season': return { href: listHref({ board: `season-${c}`, focus, y: e.y }), marks: [] }
    case 'fran': return { href: rank({ team: e.t }), marks: [[n0(e.v!), rank({ team: e.t })]] }
    case 'fgame': return { href: e.v! < (TEAM_MIN[c] ?? 0) ? profileHref(id) : listHref({ board: `high-${c}`, games: e.p || undefined, team: e.t, focus, on }), marks: [] }
    case 'pos': return { href: rank({ pos: e.pos }), marks: [] }
    case 'rook': return { href: listHref({ board: featId({ [c]: ROOKIE_MIN[c] }, { rookie: true }), focus, on }), marks: [] }
    case 'rseason': return { href: listHref({ board: `rookie-${c}`, focus, y: e.y }), marks: [] }
    case 'age': return { href: listHref({ board: `${e.m ? 'oldest' : 'youngest'}-${e.g}`, focus }), marks: [] }
    case 'mix': {
      const f = e.f!, off = waiting(e), at = off ? {} : { focus, on }, games = listHref({ board: featId(f), ...at }), own = listHref({ board: featId(f), team: e.t, ...at }), age = `${e.m ? 'oldest' : 'youngest'}-${mixId(f)}`
      const marks: Mark[] = [...(off ? [] : [[`${n0(e.n! + 1)} games`, games], [`${n0(e.u!)} players`, listHref({ board: featId(f, { who: true }), focus })]] as Mark[]), ...(e.m !== undefined && e.q ? [[nameOf(e.q[0][0]), listHref({ board: age, focus: e.q[0][0] })] as Mark] : []), ...(e.tr ? (e.tq ?? []).filter(([p]) => p !== e.q?.[0]?.[0]).map(([p]) => [nameOf(p), listHref({ board: featId(f), team: e.t, focus: p })] as Mark) : [])]
      return { href: e.m === undefined ? own : listHref({ board: age, ...(off ? {} : { focus }) }), marks }
    }
    case 'perf': return { href: listHref({ board: featId({}, { kind: 'perfect' }), focus, on }), marks: [[`${n0(e.n!)} games`, listHref({ board: featId({}, { kind: 'perfect' }), focus, on })]] }
    case 'first': return { href: listHref({ board: c === 'td' ? featId({}, { kind: 'td' }) : featId({ pts: Number(c.slice(1)) }), focus, on }), marks: [] }
    case 'high': return { href: listHref({ board: featId({ pts: Math.max(30, e.v! - (e.v! % 5)) }), focus, on }), marks: [] }
    default: return { href: profileHref(id), marks: [] }
  }
}
export function eventCard(e: Ev): Card {
  const name = nameOf(e.id), c = e.c ?? 'pts', w = CAT[c] ?? '', ph = PHASE[e.p] ?? '', where = WHERE[e.p] ?? '', vs = `against the ${nick(e.o)}`
  const card: Card = { key: [e.d, e.id, e.k, e.c ?? '', e.p, e.m ?? '', e.pos ?? ''].join('_'), id: e.id, name, team: e.t, type: e.k === 'tierecord' || e.k === 'record' ? 'record' : e.k === 'tie' || e.k === 'lead' ? 'rank' : e.k === 'count' ? 'mile' : e.k, cat: c, status: 'History Made', title: '', text: '', why: '', facts: [], peers: [], date: e.d, season: seasonLabel(e.y), score: e.s, board: '', ...eventLinks(e), phase: e.p === 2 ? 'NBA Finals' : e.p ? 'Playoffs' : 'Regular season' }
  const peers = (e.q ?? []).map(([id, v]) => ({ id, name: nameOf(id), note: v ? n0(v) : '' }))
  const passed = and(peers.map((p) => p.name)) + ((e.n ?? 0) > peers.length ? ` and ${e.n! - peers.length} more` : '')
  switch (e.k) {
    case 'record': case 'tierecord': {
      const m = MARKS.games.find((x) => x[0] === c)!; card.status = e.k === 'record' ? 'Record Surpassed' : 'Record Tied'
      card.title = `${name} ${e.k === 'record' ? 'breaks' : 'ties'} the NBA record with ${e.v} ${w} in a game`; card.text = `${and(lineOf(e.b!))} ${vs}.`
      card.why = `The record was ${m[1]}, held by ${and(m[2].filter((x) => x[0] !== e.id).map(([id, d]) => `${nameOf(id)} (${longDay(d)})`))}.`; card.peers = m[2].filter((x) => x[0] !== e.id).map(([id, d]) => ({ id, name: nameOf(id), note: longDay(d) })); break
    }
    case 'rank': {
      const r = e.r!; card.status = r === 1 ? 'Record Surpassed' : 'History Made'
      card.title = r === 1 ? `${name} is the NBA’s all-time ${ph}leader in ${w}` : `${name} moves into ${place(r)} all-time in ${ph}${w}`
      const long = r === 1 && e.q ? reignOf(c, e.p, e.q[0][0]) : null
      card.text = `He passed ${passed} ${vs} and now has ${n0(e.v!)}.`
      card.why = r === 1 ? `${long ? `${peers[0].name} had led since ${long.when}. ` : ''}${reigns(c, e.p).length > 1 ? `Only ${((n) => `${n} ${n === 1 ? 'player has' : 'players have'}`)(reigns(c, e.p).filter((x) => x.year <= e.y).length)} ever held first place${c === 'td' ? ' since box scores begin' : ''}.` : ''}` : `Only ${n0(r - 1)} ${r === 2 ? 'player has' : 'players have'} more in NBA history.`
      card.facts = [['All-time rank', place(r)], ['Total', n0(e.v!)], ['Passed', passed]]; break
    }
    case 'tie': card.status = 'Record Tied'; card.title = `${name} ties for ${place(e.r!)} all-time in ${ph}${w}`; card.text = `He pulled level with ${passed} on ${n0(e.v!)}, ${vs}.`; card.why = 'One more and he has the place to himself.'; card.facts = [['All-time rank', `Tied for ${place(e.r!)}`], ['Total', n0(e.v!)]]; break
    case 'lead': card.status = 'Record Surpassed'; card.title = `${name} extends his all-time record past ${n0(e.m!)} ${ph}${w}`; card.text = `He is alone at the top with ${n0(e.v!)}, after playing ${vs}.`; card.why = 'Nobody in NBA history has reached this number.'; card.peers = []; break
    case 'mile': {
      const u = `${n0(e.m!)} career ${ph}${w}`
      card.title = `${name} reaches ${u}`; card.text = `He got there ${vs}.${e.age ? ` He was ${Math.floor(e.age)}.` : ''}`
      card.why = `${e.n === 1 ? 'He is the first player in NBA history to do it.' : `He is the ${ord(e.n!)} player in NBA history to do it.`}${e.young ? ` No one has done it younger.` : ''}`; card.facts = [['Players who have done it', n0(e.n!)]]
      card.peers = careerList(c, e.p === 1 ? 1 : 0).filter((x) => x.id !== e.id && x.value >= e.m!).slice(0, 5).map((x) => ({ id: x.id, name: nameOf(x.id), note: n0(x.value) })); break
    }
    case 'count': card.title = `${name} reaches ${n0(e.m!)} career ${w}`; card.text = `The ${ord(e.m!)} came ${vs}.`; card.why = 'Counted game by game over his whole career.'; card.facts = [['Career total', n0(e.v!)]]; break
    case 'club': {
      const set = Object.entries(e.f!).map(([k, v]) => `${n0(v)} ${CAT[k]}`)
      card.title = e.n === 1 ? `${name} does something no player has done before` : `${name} joins a club of ${e.n}`; card.text = `At least ${and(set)} in a career.`
      card.why = e.n === 1 ? 'No other player in NBA history has all of these.' : `Only ${e.n} players in NBA history have all of these.`; card.facts = [['Players in the club', n0(e.n!)]]; card.peers = (e.q ?? []).map(([id]) => ({ id, name: nameOf(id), note: '' })); break
    }
    case 'game': {
      const l = lineOf(e.b!), f = Object.entries(e.f ?? {}).map(([k, v]) => `${v}+ ${CAT[k] === 'three-pointers' ? 'threes' : CAT[k]}`)
      card.title = `${name}: ${and(l.slice(0, 4))}`; card.text = `${longDay(e.d)}, ${vs}${where}.${e.b![8] ? ` He shot ${e.b![7]} for ${e.b![8]} in ${e.b![6]} minutes.` : ''}`
      if (e.n !== undefined) {
        const last = e.q?.[0]
        card.why = e.n === 0 ? `The first game with ${and(f)} since box scores begin in 2001–02.` : `${n0(e.n + 1)} games with ${and(f)} since 2001–02, by ${n0(e.u! + (e.mine ? 0 : 1))} ${e.u! + (e.mine ? 0 : 1) === 1 ? 'player' : 'players'}.${last ? ` The last was ${nameOf(last[0])} on ${longDay(String(last[2]))}.` : ''}`
        card.facts = [['Games like it since 2001–02', n0(e.n + 1)], ...(e.mine ? [['His own', n0(e.mine + 1)] as [string, string]] : [])]
      }
      card.peers = []; break
    }
    case 'streak': card.title = `${name}: ${e.v} straight games with ${RUN[c]}`; card.text = `The run began on ${longDay(e.from!)}. Regular season, games he played.`; card.why = `${e.r === 1 ? 'The longest' : `The ${ord(e.r!)}-longest`} run since box scores begin in 2001–02.${MARKS.streaks.find((x) => x[0] === c) ? ` The NBA record is ${MARKS.streaks.find((x) => x[0] === c)![1]}, by ${nameOf(MARKS.streaks.find((x) => x[0] === c)![2])}.` : ''}`; break
    case 'season': card.title = `${name} has ${e.r === 1 ? 'the most' : `the ${ord(e.r!)}-most`} ${w} in a season, ever`; card.text = `${n0(e.v!)} and counting in ${seasonLabel(e.y)}.`; card.why = `He passed ${and((e.q ?? []).map(([id, v, y]) => `${nameOf(id)} (${n0(v)} in ${seasonLabel(Number(y))})`))}.`; break
    case 'fran': card.title = e.r === 1 ? `${name} is the ${nick(e.t)}${nick(e.t).endsWith('s') ? '’' : '’s'} all-time leader in ${w}` : `${name} moves to ${place(e.r!)} in ${nick(e.t)} history in ${w}`; card.text = `He passed ${passed} ${vs} and has ${n0(e.v!)} for the franchise.`; { const last = e.r === 1 && e.q ? rowsOf(e.q[0][0], 0).at(-1)?.end : 0; card.why = last && e.y - last >= 2 ? `${nameOf(e.q![0][0])} had held it since at least ${seasonLabel(last)}, his last season: ${e.y - last} years ago.` : `Franchise history includes every city and name the ${nick(e.t)} have used.` } card.facts = [['Franchise rank', place(e.r!)], ['Total with the team', n0(e.v!)]]; break
    case 'fgame': { const old = e.q![0]; card.title = `${name}: most ${w} in a ${nick(e.t)} game since 2001–02`; card.text = `${e.v} ${w} ${vs}.`; card.why = `The best had been ${old[1]}, by ${nameOf(old[0])} on ${longDay(String(old[2]))}.`; card.peers = [{ id: old[0], name: nameOf(old[0]), note: String(old[1]) }]; break }
    case 'pos': card.title = `${name} moves to ${place(e.r!)} all-time among ${POSITION[e.pos!]} in ${w}`; card.text = `He passed ${passed} and has ${n0(e.v!)}.`; card.why = 'Players are grouped by their listed position.'; card.facts = [[`Rank among ${POSITION[e.pos!]}`, place(e.r!)]]; break
    case 'rook': card.title = `${name} ${e.r === 1 && !e.n ? 'sets' : e.r === 1 ? 'ties' : 'joins'} ${e.r === 1 ? `the rookie game high since 2001–02: ${e.v} ${c === 'tp' ? 'threes' : w}` : `the best rookie games since 2001–02: ${e.v} ${c === 'tp' ? 'threes' : w}`}`; card.status = e.r === 1 ? (e.n ? 'Record Tied' : 'Record Surpassed') : 'History Made'; card.text = `${and(lineOf(e.b!))} ${vs}${where}.`; card.why = e.q?.length ? `${e.r === 1 ? 'Level with' : 'At or above him'}: ${and(e.q.map(([id, v, d]) => `${nameOf(id)} (${v}, ${longDay(String(d), { month: 'short', year: 'numeric' })})`))}.` : `No rookie had done it since box scores begin in 2001–02.`; card.peers = peers; break
    case 'rseason': card.title = `${name} has ${e.r === 1 ? 'the most' : `the ${ord(e.r!)}-most`} ${w} by a rookie, ever`; card.status = e.r === 1 ? 'Record Surpassed' : 'History Made'; card.text = `${n0(e.v!)} in ${seasonLabel(e.y)}, after playing ${vs}.`; card.why = e.q?.length ? `He passed ${and(e.q.map(([id, v, y]) => `${nameOf(id)} (${n0(v)} in ${seasonLabel(Number(y))})`))}.` : ''; card.peers = peers; break
    case 'age': { const old = e.q![0], yrs = (a: number) => `${Math.floor(a)} years, ${Math.floor((a % 1) * 365)} days`; card.title = `${name} is the ${e.m ? 'oldest' : 'youngest'} player with ${AGE_WORDS[e.g!]} since 2001–02`; card.status = 'Record Surpassed'; card.text = `${and(lineOf(e.b!))} ${vs}${where}, at ${yrs(e.v!)}.`; card.why = old[0] === e.id ? `He already held the mark, from ${longDay(String(old[2]))}.` : `${nameOf(old[0])} had held it since ${longDay(String(old[2]))}, at ${yrs(old[1])}.`; card.peers = [{ id: old[0], name: nameOf(old[0]), note: yrs(old[1]) }]; break }
    case 'mix': {
      const what = mixWords(e.f!), t = told(e), since = (k: 'age' | 'team') => (t?.all?.includes(k) ? 'in NBA history' : 'since 2001–02'), mavs = nick(e.t), mates = e.tq ?? [], old = e.m !== undefined ? e.q![0] : null
      const team = !e.tr ? '' : mates.length ? `He joins ${and(mates.map(([id, n]) => `${nameOf(id)} (${n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`})`))} as the only ${mavs} players to do it${t?.all?.includes('team') ? '' : ' since 2001–02'}.` : `No other ${mavs} player has done it${t?.all?.includes('team') ? '' : ' since 2001–02'}.`
      card.status = old ? 'Record Surpassed' : 'History Made'
      card.title = old ? `${name} is the ${e.m ? 'oldest' : 'youngest'} player ${since('age')} with ${what} in a game` : `${name} is the ${place(e.tr!)} ${mavs} player ${t?.all?.includes('team') ? 'ever' : 'since 2001–02'} with ${what} in a game`
      card.text = `${and(lineOf(e.b!))} ${vs}${where}${old ? `, at ${ageText(e.v!)}` : ''}.`
      card.why = [old ? `${nameOf(old[0])} had held it since ${longDay(String(old[2]))}, at ${ageText(old[1])}${t?.all?.includes('age') ? ', by ABO’s count since 2001–02' : ''}.` : '', team, waiting(e) ? '' : `There have been ${n0(e.n! + 1)} games like it since 2001–02, by ${n0(e.u!)} players.`].filter(Boolean).join(' ')
      card.peers = old ? [{ id: old[0], name: nameOf(old[0]), note: ageText(old[1]) }] : mates.map(([id, n]) => ({ id, name: nameOf(id), note: `${n} ${n === 1 ? 'game' : 'games'}` })); break
    }
    case 'perf': card.title = `${name} makes all ${e.v} of his shots`; card.text = `${and(lineOf(e.b!))} ${vs}${where}, without a miss.`; card.why = `${n0(e.n!)} games with ten or more shots and no miss since 2001–02. ${e.r === 1 ? 'Nobody made more.' : `This one ranks ${ord(e.r!)} by shots made.`}`; card.peers = peers; break
    case 'first': card.title = `${name}’s first career ${one(c, 1)}`; card.text = `${and(lineOf(e.b!))} ${vs}${where}.`; card.why = ''; break
    case 'high': card.title = `${name} sets a career high with ${e.v} points`; card.text = `It came ${vs}${where}. His best had been ${e.q![0][1]}.`; card.why = ''; card.peers = []; break
  }
  if (e.k === 'rank' || e.k === 'fran' || e.k === 'pos' || e.k === 'tie') card.peers = peers
  // The button opens the same list as the headline, so the two can never disagree.
  card.board = card.href
  // What comes next, for a player still climbing.
  if (e.y === NOW.season && ['rank', 'mile', 'tie'].includes(e.k) && e.p === 0 && c !== 'td') { const up = nextUp(c, e.id); if (up) card.facts.push(['Next to pass', `${nameOf(up.id)}, ${n0(up.need)} away`]) }
  return card
}

export function nearCard(u: Near): Card {
  const name = nameOf(u.id), w = CAT[u.c], ph = PHASE[u.p], q = u.q, pos = u.pos ? ` among ${POSITION[u.pos]}` : ''
  const next = nextGame(u.team), injury = injuries.get(u.id) ?? null
  const top = u.kind === 'fran' ? `${nick(u.fran!)} history` : 'NBA history'
  const goal = u.kind === 'rank' || u.kind === 'pos' || u.kind === 'fran' ? `${place(u.r!)} ${u.kind === 'fran' ? `in ${top}` : `all-time${pos}`} in ${ph}${w}` : `${n0(u.target)} career ${w}`
  const href = listHref({ board: u.c, focus: u.id, team: u.fran, pos: u.pos }), club = `over-${u.c}-${u.target}`
  const marks: Mark[] = q ? [...(u.r! > 1 ? [[`Only ${n0(u.r! - 1)} ${u.r === 2 ? 'player' : 'players'}`, listHref({ board: u.c, focus: u.id, team: u.fran, pos: u.pos, part: 'above' })] as Mark] : []), [nameOf(q[0]), listHref({ board: u.c, focus: q[0], team: u.fran, pos: u.pos })]] : u.kind === 'mile' && u.n! > 1 ? [[`${n0(u.n! - 1)} ${u.n === 2 ? 'player has' : 'players have'} done it`, listHref({ board: club, focus: u.id })], [`the ${ord(u.n!)} player in NBA history`, listHref({ board: club, focus: u.id })]] : []
  const status = u.games <= 1 ? 'Within Reach' : 'Approaching History'
  const facts: [string, string][] = [[`Career ${w}${u.kind === 'fran' ? ` with the ${nick(u.fran!)}` : ''}`, n0(u.have)]]
  if (u.now) facts.push([u.kind === 'fran' ? 'Franchise rank now' : `Rank now${pos}`, `${u.now === u.r ? 'Tied for ' : ''}${place(u.now)}`])
  facts.push(['Still needed', n0(u.need)], ['At his recent pace', u.games <= 1 ? 'Next game' : `About ${Math.ceil(u.games)} games`])
  if (q) facts.push(['Player ahead', `${nameOf(q[0])}, ${n0(q[1])}`])
  if (u.n) facts.push(['Players who have done it', n0(u.n - 1)])
  const from = u.kind === 'mile' || u.kind === 'count' ? u.target - ({ pts: 1000, trb: 1000, ast: 1000, fg: 1000, ft: 1000, min: 5000, tp: 500, stl: 250, blk: 250, g: 100, td: 25, dd: 100, p30: 50, p40: 25, p50: 5, t5: 50 }[u.c] ?? 100) : u.have - Math.max(u.need, u.rate * 8)
  return {
    key: ['near', u.id, u.kind, u.c, u.p, u.pos ?? ''].join('_'), id: u.id, name, team: u.team, type: u.kind === 'count' ? 'mile' : u.kind, cat: u.c, status, date: null, season: seasonLabel(NOW.season), score: u.s, phase: 'Regular season',
    title: u.kind === 'count' ? `${name} is ${n0(u.need)} away from ${goal}` : `${name} is ${n0(u.need)} ${u.need === 1 ? one(u.c, 1) : w} from ${goal}`,
    text: q ? `${nameOf(q[0])} is next, with ${n0(q[1])}.${playerOf(q[0])?.active && LIVE_ROWS.some((r) => r.id === q[0]) ? ' He is still playing, so the target can move.' : ''}` : u.n === 1 ? 'No player has ever done it.' : u.n ? `${n0(u.n - 1)} ${u.n === 2 ? 'player has' : 'players have'} done it.` : 'Counted game by game over his whole career.',
    why: u.kind === 'mile' || u.kind === 'count' ? (u.n ? `He would be the ${u.n === 1 ? 'first' : ord(u.n)} player in NBA history to get there.` : '') : u.r === 1 ? `It would make him first in ${top}.` : `Only ${n0(u.r! - 1)} ${u.r === 2 ? 'player' : 'players'} in ${top} would be ahead of him.`,
    facts, peers: q ? [{ id: q[0], name: nameOf(q[0]), note: n0(q[1]) }] : [], board: href, href, marks,
    progress: { have: u.have, from: Math.max(0, Math.round(from)), target: u.target, need: u.need, unit: w, games: u.games, next, field: LIVE[u.c] ?? null, injury },
  }
}
export const NEAR: Near[] = fresh ? NOW.upcoming : []
const within = (d: string, days: number) => Date.parse(NOW.through) - Date.parse(d) <= days * 86_400_000
const RECORDS = (e: Ev) => ['record', 'tierecord', 'lead', 'season'].includes(e.k) || (['rank', 'fran'].includes(e.k) && e.r === 1)
export const inSection = (e: Ev, s: Section): boolean => ({
  today: e.d === NOW.through, close: false, records: RECORDS(e), games: ['game', 'high', 'streak', 'first', 'rook', 'age', 'perf', 'mix'].includes(e.k), milestones: ['mile', 'club', 'count', 'rseason'].includes(e.k), ranks: ['rank', 'tie', 'pos', 'lead'].includes(e.k), franchise: ['fran', 'fgame'].includes(e.k) || (e.k === 'mix' && !!e.tr), day: false,
})[s]
/** At most `each` cards for one player, so one big night cannot fill the page. */
export function varied<T extends { id: string }>(l: T[], n: number, each = 1): T[] {
  const seen = new Map<string, number>(), out: T[] = []
  for (const x of l) { const k = seen.get(x.id) ?? 0; if (k >= each) continue; seen.set(x.id, k + 1); out.push(x); if (out.length === n) break }
  return out
}
const recent = fresh ? NOW.events : []
/** The best of each section for the home page. */
export function home(per = 6): Record<Exclude<Section, 'day'>, Card[]> {
  const pick = (s: Section, days: number, min: number) => varied(recent.filter((e) => inSection(e, s) && within(e.d, days) && e.s >= min && (e.k !== 'game' || s === 'today' || eventCard(e).why !== '')).sort((a, b) => b.s - a.s || (a.d < b.d ? 1 : -1)), per).map(eventCard)
  // Close first, but only things worth watching for.
  const close = varied([...NEAR].filter((u) => u.s >= 50 && !injuries.get(u.id)?.includes('season') && within(u.last, 21)).sort((a, b) => b.s - Math.min(30, a.games === b.games ? 0 : b.games * 1.2) - (a.s - Math.min(30, a.games * 1.2))), per).map(nearCard)
  return { today: pick('today', 0, 34), close, records: pick('records', 60, 60), games: pick('games', 14, 44), milestones: pick('milestones', 30, 28), ranks: pick('ranks', 21, 36), franchise: pick('franchise', 30, 42) }
}
export const homeUpdated = { through: NOW.through, at: NOW.updatedAt }

// ——— On this day ———
export function onThisDay(iso: string, n = 6): Card[] {
  const md = iso.slice(5), out: Card[] = []
  for (const e of EVENTS) if (e.y < NOW.season && e.d.slice(5) === md && e.s >= 66 && e.k !== 'fran') out.push(eventCard(e))
  for (const [c, v, holders] of MARKS.games) for (const [id, d, opp] of holders) if (d.slice(5) === md) out.push({ key: `mark_${c}_${id}`, id, name: nameOf(id), team: bioOf(id)?.teams.at(-1) ?? '', type: 'record', cat: c, status: 'History Made', title: `${nameOf(id)} sets the NBA record with ${v} ${CAT[c]} in a game`, text: `${longDay(d)}, against ${opp}.`, why: 'It is still the record.', facts: [], peers: [], date: d, season: '', score: 100, ...((to) => ({ board: to, href: to, marks: [['still the record', to] as Mark] }))(listHref({ board: HIGHS.has(c) ? `high-${c}` : c, focus: id, on: d })), phase: 'Regular season' })
  const births = Object.values(INDEX).filter((p) => bioOf(p.id)?.born?.slice(5) === md).map((p) => ({ p, w: Math.min(careerRank(p.id), 9999) })).filter((x) => x.w <= 60).sort((a, b) => a.w - b.w).slice(0, 2)
  for (const { p } of births) { const born = bioOf(p.id)!.born!, best = bestRank(p.id)!; out.push({ key: `born_${p.id}`, id: p.id, name: p.name, team: p.team || p.teams.at(-1) || '', type: 'birthday', cat: best.c, status: 'Born on this day', title: `${p.name} is born`, text: `${longDay(born)}.`, why: `He is ${place(best.rank)} all-time in career ${CAT[best.c]}.`, facts: [], peers: [], date: born, season: '', score: 80 - best.rank / 2, href: profileHref(p.id), ...((to) => ({ board: to, marks: [[`${place(best.rank)} all-time in career ${CAT[best.c]}`, to] as Mark] }))(listHref({ board: best.c, focus: p.id })), phase: '' }) }
  return varied(out.sort((a, b) => b.score - a.score), n)
}
const RANKED = ['pts', 'ast', 'trb', 'stl', 'blk', 'tp'] as const
const rankMaps = new Map<string, Map<string, { value: number; rank: number }>>()
export const rankOf = (id: string, c: string, p: 0 | 1 = 0) => { const k = c + p; let m = rankMaps.get(k); if (!m) { m = new Map(careerList(c, p).map((x) => [x.id, x])); rankMaps.set(k, m) } return m.get(id) ?? null }
export const bestRank = (id: string) => RANKED.map((c) => ({ c: c as string, ...(rankOf(id, c) ?? { value: 0, rank: 9999 }) })).sort((a, b) => a.rank - b.rank)[0] ?? null
const careerRank = (id: string) => bestRank(id)?.rank ?? 9999

/** His notable games, best first. */
const gamesBy = new Map<string, GameRow[]>()
for (const g of GAMES) { const l = gamesBy.get(g[0]); if (l) l.push(g); else gamesBy.set(g[0], [g]) }
export const lineObj = (g: GameRow) => ({ id: g[0], end: g[1], phase: g[2], date: g[3], team: g[4], opp: g[5], min: g[6], pts: g[7], trb: g[8], ast: g[9], stl: g[10], blk: g[11], tp: g[12], fg: g[13], fga: g[14], ft: g[15], fta: g[16] })
export const notableGames = (id: string) => (gamesBy.get(id) ?? []).map((g) => ({ ...lineObj(g), score: gameScore(lineObj(g)) as number })).sort((a, b) => b.score - a.score || b.pts - a.pts)
export { isNotable, nick, team as teamFull, and, n0, place }
