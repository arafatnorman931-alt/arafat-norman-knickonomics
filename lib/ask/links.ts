// Server-only: gives an answer the historical lists behind it. One place for every question, and nothing is written by hand:
// the question's own plan names the list, and the list is opened first. If it is missing, or does not agree with the answer, there is no link.
import type { Answer, Plan, StatKey, TableRow } from '@/lib/ask/types'
import { LAST } from '@/lib/ask/rows'
import { boardOf } from '@/lib/records/books'
import { broken, locate, opened } from '@/lib/records/focus'
import { featId, listHref, type Mark, type To } from '@/lib/records/links'

type Draft = Pick<Answer, 'title' | 'text' | 'blocks' | 'tag'> & { proof?: Answer['proof']; marks?: Mark[] }
const TOTAL = new Set<string>(['pts', 'trb', 'ast', 'stl', 'blk', 'tp', 'g', 'min']), AVERAGE = new Set<string>(['pts', 'trb', 'ast', 'stl', 'blk']), SHARE: Partial<Record<StatKey, string>> = { ts: 'ts', fgPct: 'fg', tpPct: 'tp', ftPct: 'ft' }
const AWARD: Record<string, string> = { mvp: 'mvp', fmvp: 'fmvp', dpoy: 'dpoy', 'all-nba': 'all-nba', 'all-defensive': 'all-defensive', 'all-star': 'stars' }
/** A list that opens and holds what it points to, or null. */
export const listed = (t: To): string | null => { const h = listHref(t); return broken(h) ? null : h }
/** The same, but only when the list shows the value the answer shows. The answer may be rounded to one or two places. */
function agreed(t: To, shown: unknown): string | null {
  const h = listed(t); if (!h) return null
  const { a, rows } = opened(h), r = rows[locate(rows, a)], v = Number(String(shown).replace(/[,%]/g, '')), size = /%/.test(String(shown)) ? 100 : 1
  return r && Number.isFinite(v) && Math.abs(r.value * size - v) <= (Number.isInteger(r.value) && Number.isInteger(v) ? 0 : 0.0501) ? h : null
}
export const proofOf = (t: To, label?: string): Answer['proof'] => { const href = listed(t); return href ? { href, label: label ?? boardOf(t.board).title } : null }

/** The Record Book for a statistic: a career or a season, a total, an average or a percentage. */
function bookOf(k: StatKey, career: boolean, total: boolean): string | null {
  if (k === 'per') return career ? null : 'season-per'
  if (SHARE[k]) return career ? `pct-${SHARE[k]}` : `season-pct-${SHARE[k]}`
  if (career) return total || k === 'g' || k === 'min' ? (TOTAL.has(k) ? k : null) : AVERAGE.has(k) ? `avg-${k}` : null
  return total ? (AVERAGE.has(k) || k === 'tp' ? `season-${k}` : null) : AVERAGE.has(k) ? `season-avg-${k}` : null
}
const link = (r: TableRow, cell: number, to: To) => { const href = agreed(to, r.cells[cell]); if (href) (r.to ??= {})[cell] = href }
const endOf = (c: unknown) => { const m = /^(\d{4})[–-]\d{2}/.exec(String(c)); return m ? Number(m[1]) + 1 : null }

/** Career lists a player can be opened on, with his total and his average. */
function careerMarks(p: Plan, id: string, text: string): Mark[] {
  const out: Mark[] = [], k = p.stat, games = p.phase || undefined, total = /([\d,]+) in total/.exec(text), avg = /([\d.]+) per game/.exec(text), t = TOTAL.has(k) && total ? agreed({ board: k, games, focus: id }, total[1]) : null, a = AVERAGE.has(k) && avg ? agreed({ board: `avg-${k}`, games, focus: id }, avg[1]) : null
  if (total && t) out.push([total[0], t]); if (avg && a) out.push([avg[0], a])
  if (k === 'g') { const g = /([\d,]+) games/.exec(text), h = g && agreed({ board: 'g', games, focus: id }, g[1]); if (g && h) out.push([g[0], h]) }
  return out
}
/** A season-by-season table: every full season opens the list of seasons it is ranked on. */
function seasons(rows: TableRow[], id: string, phase: 0 | 1) {
  const cols: [number, string][] = [[3, 'pts'], [4, 'trb'], [5, 'ast']]
  for (const [cell, k] of cols) for (const r of rows) { const y = endOf(r.cells[0]); if (y && y <= LAST && r.cells[cell] !== null) link(r, cell, { board: `season-avg-${k}`, games: phase || undefined, focus: id, y }) }
}

export function withLists<T extends Draft>(o: T, p: Plan): T {
  if (o.tag === 'Not on file' && p.topic !== 'award') return o
  const table = o.blocks.find((b) => b.type === 'table'), games = p.phase || undefined, all = p.from === null && !p.teams.length && !p.pos, id = p.ids[0]
  switch (p.topic) {
    case 'leaders': case 'best': {
      const k = p.topic === 'best' ? 'per' : p.stat, career = p.topic === 'leaders' && p.scope === 'career' && !['usg', 'bpm', 'vorp'].includes(k) && k !== 'per', board = bookOf(k, career, p.mode === 'total'); if (!board || !table) break
      const span: Partial<To> = p.from !== null && p.from === p.to && !career ? { season: p.from } : p.from !== null && p.to === p.from + 9 && p.from % 10 === 1 ? { decade: `${p.from - 1}s` } : {}, exact = (p.from === null || Object.keys(span).length > 0) && !p.conds.length && !p.low && p.teams.length <= 1 && ['', 'G', 'F', 'C'].includes(p.pos) && !p.ids.length
      const to: To = { board, games, team: exact ? p.teams[0] : undefined, pos: exact ? p.pos || undefined : undefined, ...(exact ? span : {}) }
      for (const r of table.rows) if (r.nba) link(r, 2, { ...to, focus: r.nba, y: career ? undefined : endOf(r.cells[1]) ?? undefined })
      // The list is offered as the answer's own only when both put the same player, and the same season, first.
      if (exact) { const l = opened(listHref(to)).rows, top = table.rows[0]; if (l.length && l[0].id === top.nba && (career || l[0].end === endOf(top.cells[1]))) o.proof = proofOf(to) }
      break
    }
    case 'filter': { const board = o.proof && new URL(o.proof.href, 'https://x').searchParams.get('board'); if (board && table) for (const r of table.rows) if (r.nba) link(r, 2, { board, focus: r.nba, y: endOf(r.cells[1]) ?? undefined }); break }
    case 'line': if (id) {
      if (table) seasons(table.rows, id, p.phase)
      const one = table?.rows.length === 1 ? endOf(table.rows[0].cells[0]) : null, board = bookOf(p.stat, !one, !AVERAGE.has(p.stat) || !!(one && p.mode === 'total'))
      if (!one && p.from === null && !p.peak) { o.marks = careerMarks(p, id, o.text); o.proof = (TOTAL.has(p.stat) ? proofOf({ board: p.stat, games, focus: id }) : null) ?? (board ? proofOf({ board, games, focus: id }) : null) }
      else if (one && board) o.proof = proofOf({ board, games, focus: id, y: one })
    } break
    case 'player': if (id) {
      for (const b of o.blocks) { if (b.type === 'table') seasons(b.rows, id, p.phase); if (b.type === 'facts') b.items = b.items.map((x) => { const a = honor(x[0]), h = a && listed({ board: a, focus: id }); return h ? [x[0], x[1], h] : x }) }
      o.proof = proofOf({ board: 'pts', games, focus: id }, 'His place on the all-time scoring list')
    } break
    case 'rare': for (const b of o.blocks) if (b.type === 'facts') b.items = b.items.map((x) => { const a = x[2] ? null : honor(x[0]), h = a && listed({ board: a, focus: id }); return h ? [x[0], x[1], h] : x }); break
    case 'compare': if (table && p.from === null && !p.peak && p.age === null) for (const r of table.rows) {
      const w = String(r.cells[0]), k = { PTS: 'avg-pts', REB: 'avg-trb', AST: 'avg-ast', STL: 'avg-stl', BLK: 'avg-blk', 'TS%': 'pct-ts', Games: 'g' }[w] ?? honor(w)
      if (k) p.ids.slice(0, 6).forEach((who, i) => { if (r.cells[i + 1] && r.cells[i + 1] !== '—') link(r, i + 1, { board: k, games: ['mvp', 'fmvp', 'dpoy', 'all-nba', 'all-defensive', 'stars'].includes(k) ? undefined : games, focus: who }) })
    } break
    case 'games': {
      const high = p.game.startsWith('hi:') ? p.game.slice(3) : null, board = high ? `high-${high}` : p.game === 'td' || p.game === 'qd' ? featId({}, { kind: p.game, who: true }) : p.game, g = high || p.game === 'dd' || p.game[0] === 'p' ? games : p.phase
      if (table) for (const r of table.rows) if (r.nba && !p.ids.length) link(r, 1, { board, games: g, focus: r.nba })
      if (all) o.proof = proofOf({ board, games: g, focus: id }, p.game === 'td' ? 'Most triple-doubles' : p.game === 'qd' ? 'Most quadruple-doubles' : undefined)
      break
    }
    case 'peakyear': { const y = table && endOf(/(\d{4}[–-]\d{2})/.exec(o.title)?.[1]), v = /highest at (\d+\.?\d*)/.exec(o.text), to: To = { board: 'season-per', focus: id, y: y || undefined }; if (y && v && !p.phase && agreed(to, v[1])) o.proof = proofOf(to); break }
    case 'award': {
      const board = AWARD[p.award]; if (!board || p.teams.length) break
      // One year's award opens the all-time list at the player who won it.
      if (p.from !== null) { const won = o.blocks.find((b) => b.type === 'people'); if (p.from === p.to && won?.type === 'people' && won.items.length === 1) o.proof = proofOf({ board, focus: won.items[0].nba }); break }
      if (table && !id) for (const r of table.rows) if (r.nba) link(r, 1, { board, focus: r.nba }); o.proof = proofOf({ board, focus: p.ids.length === 1 ? id : undefined }); break
    }
    case 'champion': if (p.ids.length === 1) o.proof = proofOf({ board: 'rings', focus: id }, 'His place on the all-time championships list'); break
    case 'club': o.proof = proofOf({ board: 'club-504090', focus: id }) ?? proofOf({ board: 'club-504090' }); break
  }
  return o
}
/** The honor a label is about. */
function honor(label: string): string | null {
  const l = label.toLowerCase()
  return /finals (mvp|most valuable)/.test(l) ? 'fmvp' : /^(mvp|(kia )?(nba )?most valuable player)\b/.test(l) ? 'mvp' : /defensive player of the year|top defender/.test(l) ? 'dpoy' : /^all-nba/.test(l) ? 'all-nba' : /^all-defensive/.test(l) ? 'all-defensive' : null
}
