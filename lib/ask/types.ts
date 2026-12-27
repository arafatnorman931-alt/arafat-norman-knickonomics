// Shapes shared by the question engine (server) and the Ask ABO page (browser).
import type { Mark } from '@/lib/records/links'
export type Cell = string | number | null
export type Column = { key: string; label: string; kind?: 'text' | 'num' | 'money' | 'pct' | 'player' | 'team' }
export type TableRow = { href?: string; nba?: string; team?: string; cells: Cell[]; /** Cells that open a historical list, by position. */ to?: Record<number, string> }
export type Block =
  | { type: 'table'; title?: string; columns: Column[]; rows: TableRow[]; note?: string }
  | { type: 'bars'; title: string; unit: 'money' | 'num' | 'pct'; items: { label: string; value: number }[] }
  | { type: 'line'; title: string; unit: 'money' | 'num' | 'pct'; x: string[]; series: { name: string; values: (number | null)[] }[] }
  | { type: 'people'; items: { nba: string; name: string; team: string; sub: string; href: string }[] }
  | { type: 'facts'; title?: string; items: [label: string, value: string, href?: string][] }
export type Link = { label: string; href: string }
export type Tag = 'Reported' | 'Estimated' | 'Hypothetical' | 'Not on file'
/** What a follow-up question can build on. Checked again on the server. */
export type Context = { plan: Partial<Plan>; ids: string[] }
export type Answer = { ok: boolean; title: string; text: string; tag: Tag; read: string; blocks: Block[]; coverage: string; asOf: string | null; sources: Link[]; links: Link[]; next: string[]; context: Context | null; /** The complete historical list this answer comes from. */ proof?: Link | null; /** Phrases in the text that open a list. */ marks?: Mark[] }
export type StatKey = 'pts' | 'trb' | 'ast' | 'stl' | 'blk' | 'tp' | 'tov' | 'min' | 'g' | 'fgPct' | 'tpPct' | 'ftPct' | 'ts' | 'efg' | 'per' | 'usg' | 'bpm' | 'vorp'
export type Cond = { stat: StatKey | 'salary' | 'cap'; op: 'min' | 'max'; value: number }
export type Topic =
  | 'leaders' | 'filter' | 'compare' | 'player' | 'line' | 'team' | 'salary' | 'payroll' | 'capline' | 'convert' | 'earnings' | 'value' | 'steals' | 'overpaid' | 'legends' | 'worth' | 'finesse' | 'decline' | 'idle' | 'wasted' | 'titles' | 'champion'
  | 'award' | 'draft' | 'standings' | 'scores' | 'injuries' | 'race' | 'club' | 'rare' | 'roster' | 'news' | 'winvalue' | 'bio' | 'best' | 'define' | 'squad' | 'avgpay' | 'deals' | 'peakyear' | 'games' | 'rating' | 'dumps'
export type Pos = '' | 'G' | 'F' | 'C' | 'PG' | 'SG' | 'SF' | 'PF'
export type Plan = {
  topic: Topic; ids: string[]; teams: string[]; stat: StatKey; mode: 'pergame' | 'total' | 'per36'; scope: 'season' | 'career'; phase: 0 | 1; from: number | null; to: number | null; pos: Pos
  limit: number; low: boolean; conds: Cond[]; award: string; money: number | null; pick: number | null; peak: boolean; age: number | null; noTitle: boolean; five: boolean; /** A count ('td') or a single-game high ('hi:pts') or a rating ('rt:diff', 'rt:team', 'rt:lineup'). */ game: string
}
