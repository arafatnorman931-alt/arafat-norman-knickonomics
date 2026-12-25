// Reads public news feeds and keeps only headlines about players, trades and disputes. Pure: no network here.
// A headline never changes a story by itself. It is shown with its source, and the story's own words wait for a person.
export const FEEDS = [
  { id: 'espn', name: 'ESPN', url: 'https://www.espn.com/espn/rss/nba/news', host: /(^|\.)espn\.com$/ },
  { id: 'hoopsrumors', name: 'Hoops Rumors', url: 'https://www.hoopsrumors.com/feed', host: /(^|\.)hoopsrumors\.com$/ },
  { id: 'cbs', name: 'CBS Sports', url: 'https://www.cbssports.com/rss/headlines/nba/', host: /(^|\.)cbssports\.com$/ },
  { id: 'yahoo', name: 'Yahoo Sports', url: 'https://sports.yahoo.com/nba/rss/', host: /(^|\.)yahoo\.com$/ },
]
const clean = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
const pick = (s, tag) => { const m = s.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`)); return m ? clean(m[1]) : '' }
export const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[.’']/g, '')
/** Only links on the feed's own site, so a feed cannot send a reader somewhere else. */
export function parse(xml, feed) {
  const out = []
  for (const [, item] of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/g)) {
    const title = pick(item, 'title'), link = pick(item, 'link'), at = Date.parse(pick(item, 'pubDate')); let url
    try { url = new URL(link) } catch { continue }
    if (!title || title.length > 220 || !Number.isFinite(at) || !/^https?:$/.test(url.protocol) || !feed.host.test(url.hostname)) continue
    url.protocol = 'https:'; url.search = ''; url.hash = ''; out.push({ id: url.href, title, url: url.href, source: feed.name, at: new Date(at).toISOString() })
  }
  return out
}
const TOPIC = /\b(trad(e|es|ed|ing)|request|wants? out|unhappy|frustrat\w*|buyout|bought out|waiv\w*|releas\w*|part(ing)? ways|split|extension|suitors?|interest(ed)?|shopping|available|benched|suspend\w*|fined|refus\w*|away from (the )?team|deal|rumou?rs?|landing spots?|destinations?|deni\w*)\b/i
/** A hint at what the headline says. Shown as the headline's claim, never as ABO's status. */
export function tagOf(title) {
  const t = title.toLowerCase(), hedge = /\b(could|should|would|might|if|proposal|mock|idea|ideas|fits?|landing spots?|rumou?rs?|suggest\w*|pitch\w*|hypothetical|grades?)\b/.test(t)
  if (/\bden(y|ies|ied)\b/.test(t)) return 'Rumor denied'
  if (hedge) return null
  if (/\b(buyout|bought out|waived?|waives|waiving)\b/.test(t)) return 'Contract buyout'
  if (/\b(acquire[sd]?|traded to|trade [\w ]+ to)\b/.test(t)) return 'Potential agreement'
  if (/\b(requests?|requested|asks? for|wants?) (a )?(trade|out)\b/.test(t)) return 'Trade requested'
  if (/\b(frustrat|unhappy|benched|suspend|fined|refus|away from)/.test(t)) return 'Reported dissatisfaction'
  if (/\b(trade talks|talks with|discuss|exploring|shopping|split|part ways|parting ways)\b/.test(t)) return 'Trade discussions reported'
  if (/\b(interest|suitors?|eyeing|monitoring)\b/.test(t)) return 'Trade interest reported'
  return null
}
/** names: [id, full name][]. A headline must hold the full name, or a last name no one else in the league has. */
export function match(items, names) {
  const last = new Map(); for (const [id, n] of names) { const k = fold(n).replace(/ (jr|sr|ii|iii|iv)$/, '').split(' ').at(-1); last.set(k, last.has(k) ? null : id) }
  const words = names.map(([id, n]) => [id, fold(n).replace(/ (jr|sr|ii|iii|iv)$/, '')])
  return items.filter((i) => TOPIC.test(i.title)).flatMap((i) => {
    const t = ` ${fold(i.title).replace(/[^a-z0-9 -]/g, ' ').replace(/\s+/g, ' ')} `, ids = new Set(words.filter(([, n]) => t.includes(` ${n} `)).map(([id]) => id))
    for (const [k, id] of last) if (id && k.length >= 5 && !COMMON.has(k) && t.includes(` ${k} `)) ids.add(id)
    return ids.size ? [{ ...i, players: [...ids].slice(0, 4), tag: tagOf(i.title) }] : []
  })
}
const COMMON = new Set(['green', 'white', 'black', 'brown', 'young', 'holiday', 'banks', 'butler', 'george', 'christmas', 'brooks', 'jackson', 'miller', 'martin', 'turner', 'bridges', 'rivers', 'grant', 'wells', 'james', 'davis', 'johnson'])
