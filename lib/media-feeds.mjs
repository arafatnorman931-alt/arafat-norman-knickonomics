// Reads public video feeds and matches them to ABO's own stories. Pure: no network here.
// A feed never creates a story. ABO's statistics do; a feed only adds a video to one.
const channel = (id, name, uc, long = false) => { const playlist = (long ? 'UULF' : 'UU') + uc; return { id, name, check: name, playlist, url: `https://www.youtube.com/feeds/videos.xml?playlist_id=${playlist}` } }
export const FEEDS = [
  channel('nba', 'NBA', 'WJ2lWNubArHWmf3FIHbfcQ', true), channel('nba-all', 'NBA', 'WJ2lWNubArHWmf3FIHbfcQ'),
  channel('espn', 'ESPN', 'iWLfSweyRNmLpgEHekhoAg'), channel('br', 'Bleacher Report', '9-OpMMVoNP5o10_Iyq7Ndw'), channel('hoh', 'House of Highlights', 'qQo7ewe87aYAe7ub5UqXMw'),
]
const text = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim()
const pick = (s, tag) => { const m = s.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`)); return m ? text(m[1]) : '' }
export function parseFeed(xml, feed) {
  if (!pick(xml, 'name').includes(feed.check)) throw new Error(`${feed.id}: this feed belongs to “${pick(xml, 'name')}”`)
  const out = []
  for (const [, e] of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) { const id = pick(e, 'yt:videoId'), at = pick(e, 'published'); if (/^[\w-]{11}$/.test(id) && Number.isFinite(Date.parse(at))) out.push({ v: id, title: pick(e, 'title').slice(0, 200), at: new Date(at).toISOString(), source: feed.name }) }
  return out
}
/** The same list from the YouTube Data API. */
export function parseApi(json, feed) {
  return (json.items ?? []).map((x) => x.snippet).filter((s) => s?.channelTitle?.includes(feed.check) && /^[\w-]{11}$/.test(s.resourceId?.videoId ?? '') && Number.isFinite(Date.parse(s.publishedAt))).map((s) => ({ v: s.resourceId.videoId, title: String(s.title).slice(0, 200), at: new Date(s.publishedAt).toISOString(), source: feed.name }))
}
const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, "'")
const HISTORY = /\b(history|historic|all[- ]time|record|records|passes|passed|surpass\w*|milestone|career[- ]high|first player|youngest|oldest|joins|ties|most .* ever|top[- ]10|\d{2},\d{3}|triple[- ]double|rookie)\b/i
/** Worth keeping: a full game reel, or a title about a player that sounds like history. */
export function useful(item, names) {
  if (/FULL GAME HIGHLIGHTS/i.test(item.title)) return true
  const t = fold(item.title); return HISTORY.test(item.title) && names.some((n) => t.includes(fold(n)))
}
const MONTH = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
/** "CAVALIERS at WIZARDS | FULL GAME HIGHLIGHTS | December 23, 2026" → { away, home, date }. */
export function gameOf(title) {
  const m = title.match(/^(.+?) (?:at|vs\.?) (.+?)\s*\|\s*FULL GAME HIGHLIGHTS\s*\|\s*([A-Za-z]+) (\d{1,2}), (\d{4})/i); if (!m) return null
  const mo = MONTH.indexOf(m[3].toLowerCase()); return mo < 0 ? null : { away: m[1].trim().toLowerCase(), home: m[2].trim().toLowerCase(), date: `${m[5]}-${String(mo + 1).padStart(2, '0')}-${m[4].padStart(2, '0')}` }
}
/** The best video for one story: { name, date, teams: [nickname, nickname] }. A clip about the feat beats the game reel. */
export function videoFor(items, story) {
  const day = Date.parse(story.date + 'T17:00:00Z'), last = fold(story.name).replace(/ (jr|sr|ii|iii|iv)\.?$/, ''), nicks = story.teams.map((t) => t.toLowerCase()), hit = []
  for (const i of items) {
    const g = gameOf(i.title)
    if (g) { if (g.date === story.date && nicks.every((n) => n === g.away || n === g.home)) hit.push([1, i]); continue }
    const dt = Date.parse(i.at) - day; if (dt < 0 || dt > 3 * 86_400_000 || !last || !fold(i.title).includes(last) || !HISTORY.test(i.title)) continue
    hit.push([2, i])
  }
  return hit.sort((a, b) => b[0] - a[0] || (a[1].at < b[1].at ? -1 : 1))[0]?.[1] ?? null
}
/** Official full-game reels only, with the game each title names. The title's date is the game's date in New York, whatever day it was uploaded. */
export function reels(items) {
  return items.flatMap((i) => { if (i.source !== 'NBA') return []; const ext = /^\s*EXTENDED:\s*/i.test(i.title), g = gameOf(i.title.replace(/^\s*EXTENDED:\s*/i, '')); return g ? [{ v: i.v, title: i.title, at: i.at, ext, ...g }] : [] })
}
/** The reel for one game: { date, away, home } with team nicknames. Both teams and the date must match. */
export function reelFor(list, game, ext = false) {
  const [a, h] = [game.away.toLowerCase(), game.home.toLowerCase()]
  return list.filter((r) => r.ext === ext && r.date === game.date && [r.away, r.home].sort().join() === [a, h].sort().join()).sort((x, y) => (x.at < y.at ? -1 : 1))[0] ?? null
}
