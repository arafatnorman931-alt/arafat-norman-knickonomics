// Server-only: which averages in a vote table match a list of seasons. Short codes, so the page stays small: "2544|2016" → "pra".
import { allScored } from '@/lib/awards/analysis'
import { nbaPersonId } from '@/lib/media'
import { opened } from '@/lib/records/focus'
import { listHref } from '@/lib/records/links'

export const LINE_BOARDS = { p: 'season-avg-pts', r: 'season-avg-trb', a: 'season-avg-ast' } as const
export function voteLines(): Record<string, string> {
  const out: Record<string, string> = {}, at = Object.fromEntries(Object.entries(LINE_BOARDS).map(([k, board]) => { const { rows } = opened(listHref({ board })); return [k, new Map(rows.map((r) => [`${r.id}|${r.end}`, r.value]))] }))
  for (const v of allScored()) for (const c of v.candidates) {
    const id = nbaPersonId(c.id), key = `${id}|${Number(v.season.slice(0, 4)) + 1}`; if (!id || key in out) continue
    out[key] = ([['p', c.pts], ['r', c.trb], ['a', c.ast]] as const).filter(([k, n]) => { const x = at[k].get(key); return x !== undefined && Math.abs(x - n) <= 0.0501 }).map(([k]) => k).join('')
  }
  return out
}
