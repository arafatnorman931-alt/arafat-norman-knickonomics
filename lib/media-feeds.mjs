// Reads public video and headline feeds and matches them to ABO's own stories. Pure: no network here.
// A feed never creates a story. ABO's statistics do; a feed only adds a video or an article to one.
export const FEEDS = [
  { id: 'nba', name: 'NBA', kind: 'video', url: 'https://www.youtube.com/feeds/videos.xml?playlist_id=UULFWJ2lWNubArHWmf3FIHbfcQ', check: 'NBA' },
  { id: 'nba-all', name: 'NBA', kind: 'video', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCWJ2lWNubArHWmf3FIHbfcQ', check: 'NBA' },
  { id: 'espn-yt', name: 'ESPN', kind: 'video', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCiWLfSweyRNmLpgEHekhoAg', check: 'ESPN' },
  { id: 'br', name: 'Bleacher Report', kind: 'video', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UC9-OpMMVoNP5o10_Iyq7Ndw', check: 'Bleacher Report' },
  { id: 'hoh', name: 'House of Highlights', kind: 'video', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCqQo7ewe87aYAe7ub5UqXMw', check: 'House of Highlights' },
  { id: 'espn', name: 'ESPN', kind: 'article', url: 'https://www.espn.com/espn/rss/nba/news', check: 'NBA', host: 'espn.com' },
]
const text = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim()
const pick = (s, tag) => { const m = s.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`)); return m ? text(m[1]) : '' }
export function parseFeed(xml, feed) {
  if (!pick(xml, 'title').includes(feed.check) && !pick(xml, 'name').includes(feed.check)) throw new Error(`${feed.id}: this feed belongs to “${pick(xml, 'title')}”`)
  const out = []
  if (feed.kind === 'video') for (const [, e] of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) { const id = pick(e, 'yt:videoId'), at = pick(e, 'published'); if (/^[\w-]{11}$/.test(id) && Number.isFinite(Date.parse(at))) out.push({ v: id, title: pick(e, 'title').slice(0, 200), at: new Date(at).toISOString(), source: feed.name }) }
  else for (const [, e] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) { const url = pick(e, 'link').split('?')[0], at = pick(e, 'pubDate').replace(/EST$/, '-0500').replace(/EDT$/, '-0400'); let host = ''; try { const u = new URL(url); host = u.protocol === 'https:' ? u.hostname : '' } catch { /* skipped below */ } if (host.endsWith(feed.host) && Number.isFinite(Date.parse(at))) out.push({ url, title: pick(e, 'title').slice(0, 200), at: new Date(at).toISOString(), source: feed.name }) }
  return out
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
/** Media for one story: { name, date, teams: [nickname, nickname] }. Best first. */
export function mediaFor(items, story) {
  const day = Date.parse(story.date + 'T17:00:00Z'), last = fold(story.name).replace(/ (jr|sr|ii|iii|iv)\.?$/, ''), nicks = story.teams.map((t) => t.toLowerCase()), hit = []
  for (const i of items) {
    const g = gameOf(i.title)
    if (g) { if (g.date === story.date && nicks.every((n) => n === g.away || n === g.home)) hit.push([1, i]); continue }
    const dt = Date.parse(i.at) - day; if (dt < 0 || dt > 3 * 86_400_000 || !last || !fold(i.title).includes(last) || !HISTORY.test(i.title)) continue
    hit.push([2, i])
  }
  const ranked = hit.sort((a, b) => b[0] - a[0] || (a[1].at < b[1].at ? -1 : 1)).map((x) => x[1])
  return { video: ranked.find((i) => i.v) ?? null, articles: ranked.filter((i) => i.url).slice(0, 3) }
}
