// Server-only: where the players in a story stand in history. Uses the same checked facts as their player pages; nothing is written for a story.
import { factsFor } from '@/lib/history/store'
import type { Story } from '@/lib/news/store'

export type Past = { id: string; name: string; title: string; text: string; href: string }
/** A place too far down a list says little beside the news. */
const far = (s: string) => { const m = /(?:^|ranks )([\d,]+)(?:st|nd|rd|th)\b/.exec(s); return m ? Number(m[1].replace(',', '')) > 50 : false }
export function pastOf(s: Story): Past[] {
  return s.players.flatMap((p) => factsFor(p.id).filter((f) => f.href && !far(f.title) && !far(f.text)).slice(0, s.players.length > 1 ? 1 : 2).map((f) => ({ id: p.id, name: p.name, title: f.title, text: f.text, href: f.href! })))
}
