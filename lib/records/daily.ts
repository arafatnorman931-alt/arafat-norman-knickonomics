// Server-only: "History Being Made" for one day. Each day replaces the last.
// Order: feats the NBA's own channel announced that day, feats ABO's box scores found for that day, then that day's finished games.
import { nick, pair, recap } from '@/lib/holiday/games'
import { STORIES } from '@/lib/holiday/holidays'
import { LAST, LIVE_ROWS, nameOf } from '@/lib/history/store'
import type { LiveGame } from '@/lib/live/nba'
import { franchiseAbbr } from '@/lib/media'
import { reelFor, reels, type MediaItem } from '@/lib/media-feeds.mjs'
import { EARLY, careerStats, featured, playerStory, score, stands, comboOf, teamOf, teamStory, type Story } from '@/lib/records/stories'
import { EVENTS, eventCard, NOW, TEAM_EVENTS, varied } from '@/lib/records/store'
import { listHref } from '@/lib/records/links'
import { longDay } from '@/lib/records/words'

const FEAT = /\b(history|historic|all[- ]time|records?|passes|milestone|career[- ]high|youngest|oldest|first (?:player|father|time|ever)|triple[- ]double)\b/i
const NOT = /\b(full game highlights|top \d+|best (?:of|plays)|mini[- ]?movie|interview|reacts?|reaction|throwback|on this (?:day|date)|classic|every|recap|preview|countdown)\b/i
const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’`]/g, "'")
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** The game day a video is about: the date in its title, or the New York day it went up. Before 10 in the morning that is still last night. */
export function dayOf(i: { title: string; at: string }): string {
  const m = i.title.match(/([A-Z][a-z]+) (\d{1,2}), (\d{4})/), mo = m ? MONTHS.indexOf(m[1]) : -1
  if (m && mo >= 0) return `${m[3]}-${String(mo + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`
  return new Date(Date.parse(i.at) - 10 * 3_600_000).toLocaleDateString('en-CA', { timeZone: 'America/New_York' })
}
const KEEP = new Set(['NBA', 'MVP', 'WNBA', 'USA', 'II', 'III', 'IV', 'OT', 'LA', 'MSG', 'TJ', 'CJ', 'RJ', 'AJ', 'PJ', 'OG', 'VJ', 'DJ', 'JJ']), SMALL = new Set(['a', 'an', 'the', 'and', 'or', 'of', 'in', 'on', 'at', 'as', 'to', 'for', 'with', 'by', 'from', 'vs'])
/** The NBA's title without shouting, emoji, date or stat line. Its early stat lines are often corrected later, so ABO leaves the numbers to the box score. */
export function calm(title: string): string {
  const t = title.split('|')[0].replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').replace(/\s+with \d.*$/i, '').replace(/\b(uncut|full highlights)\b/gi, '').replace(/(\d\+?) (PTS|REB|AST|STL|BLK)\b/g, (_, n, k) => `${n} ${{ PTS: 'Points', REB: 'Rebounds', AST: 'Assists', STL: 'Steals', BLK: 'Blocks' }[k as 'PTS']}`).replace(/[!.\s]+$/, '').replace(/\s+/g, ' ').trim()
  return t.split(' ').map((w, i) => { const x = w.replace(/[^A-Za-z]/g, ''); return x.length > 1 && x === x.toUpperCase() && !KEEP.has(x) ? (i && SMALL.has(x.toLowerCase()) ? w.toLowerCase() : w[0] + w.slice(1).toLowerCase()) : w }).join(' ')
}
const NAMES = LIVE_ROWS.map((r) => ({ id: r.id, name: nameOf(r.id) })).map((p) => ({ ...p, key: fold(p.name) }))
/** The current player a title names first, or null. */
export function playerIn(title: string) { const t = ` ${fold(title)} `; return NAMES.map((p) => ({ p, at: t.search(new RegExp(`[^a-z]${p.key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^a-z]`)) })).filter((x) => x.at >= 0).sort((a, b) => a.at - b.at || b.p.key.length - a.p.key.length)[0]?.p ?? null }
export const isFeat = (i: MediaItem) => i.source === 'NBA' && FEAT.test(i.title) && !NOT.test(i.title)
const clip = (i: MediaItem) => ({ id: i.v, title: i.title, source: i.source })
const code = (t: string) => franchiseAbbr(t) ?? t

/** What ABO itself found for him that night, once the box score is in. Until then the league's headline opens his place in history. */
const own = (id: string, date: string) => { const e = EVENTS.find((x) => x.id === id && x.d === date); return e ? eventCard(e) : null }
function official(id: string, name: string, list: MediaItem[], date: string, games: LiveGame[]): Story {
  // The title that says it most plainly leads; the rest are listed.
  const l = [...list].sort((a, b) => Number(/makes? .*history/i.test(b.title)) - Number(/makes? .*history/i.test(a.title)) || (a.at < b.at ? 1 : -1)), top = l[0]
  const team = teamOf(id), g = games.find((x) => [x.home.tricode, x.away.tricode].includes(code(team))), last = name.split(' ').at(-1)!
  const note = g && STORIES[date]?.[pair(g)], said = note?.title.includes(last) ? note.lines : note?.lines.filter((x) => x.includes(last)) ?? []
  const others = l.slice(1).map((x) => calm(x.title)).filter((x, i, a) => a.indexOf(x) === i)
  const more = others.length ? [`Also from the NBA that day: ${others.join('. ')}.`] : []
  const lines = [...(said.length ? said : g && g.status === 'final' ? [recap(g)!] : []), ...more].filter(Boolean)
  return {
    key: `nba_${date}_${id}`, id, name, team, date, kicker: 'History Made', headline: calm(top.title), text: lines[0] ?? `Announced by the NBA on ${longDay(date)}.`, why: lines.slice(1), stats: careerStats(id), table: null, before: null, with: null,
    sources: [...(said.length && note ? [note.source] : []), ...l.map((x) => ({ label: `NBA on YouTube: ${x.title}`, url: `https://www.youtube.com/watch?v=${x.v}` }))].filter((x, i, a) => a.findIndex((y) => y.url === x.url) === i),
    video: clip(top), clips: l.slice(1, 5).map(clip), posts: [], href: `/player/${id}#history`, board: own(id, date)?.href ?? careerStats(id)[0]?.href ?? '/record-books', list: own(id, date)?.href ?? `/player/${id}#history`, marks: [], provisional: date > NOW.through, score: 60 + l.length * 5,
  }
}
function gameStory(g: LiveGame, date: string, items: MediaItem[]): Story {
  const [w, l] = g.home.score! > g.away.score! ? [g.home, g.away] : [g.away, g.home], note = STORIES[date]?.[pair(g)], list = reels(items), key = { date, away: nick(g.away), home: nick(g.home) }, r = reelFor(list, key), x = reelFor(list, key, true)
  return {
    key: `game_${g.gameId}`, id: '', name: w.name, team: w.tricode, date, kicker: 'Final', headline: note?.title ?? `${nick(w)} beat the ${nick(l)}, ${w.score}–${l.score}`, text: note?.lines[0] ?? recap(g)!, why: note?.lines.slice(1) ?? [],
    stats: [{ label: 'Final score', value: `${w.score}–${l.score}`, note: `${nick(w)} over ${nick(l)}` }, { label: 'Winning margin', value: String(w.score! - l.score!), note: '' }], table: null, before: null, with: null,
    sources: [...(note ? [note.source] : []), ...(r ? [{ label: `NBA on YouTube: ${r.title}`, url: `https://www.youtube.com/watch?v=${r.v}` }] : []), { label: 'Score: BALLDONTLIE', url: 'https://nba.balldontlie.io/' }],
    video: r ? { id: r.v, title: r.title, source: 'NBA' } : null, clips: x ? [{ id: x.v, title: x.title, source: 'NBA' }] : [], posts: [], href: `/records?view=teams&team=${w.tricode}`, board: listHref({ board: 'team-margin', team: w.tricode }), list: `/records?view=teams&team=${w.tricode}`, marks: [], provisional: false, score: 0,
  }
}

export function storiesFor(date: string, items: MediaItem[], games: LiveGame[], n = 8): Story[] {
  const mine = games.filter((g) => g.date === date), said = new Map<string, { name: string; l: MediaItem[] }>()
  for (const i of items) if (isFeat(i) && dayOf(i) === date) { const p = playerIn(i.title); if (p) said.set(p.id, { name: p.name, l: [...(said.get(p.id)?.l ?? []), i] }) }
  // What the league has confirmed for this night leads until the box score arrives.
  const events = NOW.season > LAST ? [...EARLY, ...NOW.events].filter((e) => e.d === date && !['count', 'first', 'high', 'tie', 'pos'].includes(e.k) && e.s >= 44 && stands(e)) : []
  const counted = varied(events.map((e) => ({ id: e.id, e, w: score(e, comboOf(e)) })).sort((a, b) => b.w - a.w), n).map(({ e, w }): Story => {
    const s = playerStory(e), v = said.get(e.id); said.delete(e.id)
    return { ...s, score: w, clips: (v?.l ?? []).filter((x) => x.v !== s.video?.id).slice(0, 4).map(clip) }
  })
  const teams = TEAM_EVENTS.filter((e) => e.d === date && e.s >= 60).map(teamStory)
  const feats = [...[...said].map(([id, v]) => official(id, v.name, v.l, date, mine)), ...counted, ...teams].sort((a, b) => b.score - a.score).slice(0, n)
  const told = new Set(feats.map((s) => code(s.team)))
  const rest = mine.filter((g) => g.status === 'final' && recap(g) && !told.has(g.home.tricode) && !told.has(g.away.tricode)).map((g) => gameStory(g, date, items)).sort((a, b) => Number(!!b.video) - Number(!!a.video) || Number(a.stats[1].value) - Number(b.stats[1].value))
  return [...feats, ...rest.slice(0, Math.max(0, 5 - feats.length))]
}
/** Today's stories as soon as there is one, otherwise the last day that has any. */
export function daily(today: string, items: MediaItem[], games: LiveGame[]): { date: string; stories: Story[] } {
  const seen = [...new Set([...games.filter((g) => g.status === 'final').map((g) => g.date!), ...items.filter(isFeat).map(dayOf), ...EARLY.map((e) => e.d)])].filter((d) => d <= today).sort().reverse()
  for (const d of seen.slice(0, 7)) { const stories = storiesFor(d, items, games); if (stories.length) return { date: d, stories } }
  const old = featured(); return { date: old[0]?.date ?? today, stories: old }
}
