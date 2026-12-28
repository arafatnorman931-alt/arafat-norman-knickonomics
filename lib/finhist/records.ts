// Leaderboards for the records page. Every row links to its source and, where there is one, to a page on this site.
import { championSeasons } from '@/lib/champions'
import { EXTENSIONS, seasonEndLabel } from '@/lib/contracts'
import { toNow } from '@/lib/cpi'
import type { DataLabel, Source } from '@/lib/data-labels'
import { TITLE_COSTS } from '@/lib/finhist/champions'
import { PENDING_SALE, SALES } from '@/lib/finhist/money'
import { BASE, BOARDS, type BoardId } from '@/lib/finhist/sections'
import { TAX_ROWS } from '@/lib/finhist/tax'
import { nbaPersonId } from '@/lib/media'
import { mil } from '@/lib/salary/format'
import { ALL, PAYROLL_HISTORY } from '@/lib/salary/history'
import { capFor } from '@/lib/salary-cap'
import { PAYROLLS, PAYROLL_META } from '@/lib/team-payroll'
import { FULL_NAME } from '@/lib/salary/team-names'

export type Entry = { name: string; sub: string; value: number; show: string; abbr: string; player?: string; href?: string; detail: string; source: Source; label: DataLabel; tag?: string }
export type Board = { id: BoardId; title: string; intro: string; coverage: string; rows: Entry[]; extra?: Entry }
const TOP = 50
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return 'Source' } }
const src = (u: string): Source => ({ label: host(u), url: u })
const share = (n: number, season: string) => { const c = capFor(season); return c ? `${Math.round((n / c) * 100)}% of the cap` : '' }

const current = PAYROLLS.flatMap((t) => [...t.sure, ...t.shared].map((p) => ({ ...p, team: t.team }))), once = new Map(current.map((p) => [p.id, p]))
type Pay = { name: string; nba: string; season: string; year: number; abbr: string; salary: number; source: Source }
const pays: Pay[] = [
  ...ALL.filter((r) => r.salary).map((r): Pay => ({ name: r.name, nba: r.nba ?? '', season: r.season, year: r.year, abbr: r.abbr || FULL_NAME[r.team] || '', salary: r.salary!, source: src(r.source) })),
  ...[...once.values()].map((p): Pay => ({ name: p.name, nba: String(nbaPersonId(p.id) ?? ''), season: PAYROLL_META.season, year: Number(PAYROLL_META.season.slice(0, 4)) + 1, abbr: p.team, salary: p.amount, source: PAYROLL_META.source })),
]
const salary = (p: Pay, now: boolean): Entry => { const n = toNow(p.salary, p.year); return { name: p.name, sub: p.season, value: now ? n ?? 0 : p.salary, show: mil(now ? n ?? 0 : p.salary), abbr: p.abbr, player: p.nba || undefined, href: p.nba ? `/player/${p.nba}` : undefined, detail: [now ? `Paid ${mil(p.salary)} at the time` : n && Math.abs(n - p.salary) > 1 ? `${mil(n)} in today’s dollars` : '', share(p.salary, p.season)].filter(Boolean).join('. ') + '.', source: p.source, label: now ? 'Calculated' : 'Reported' } }

const LANDMARK: [string, string, string, number, number, number, Source][] = [ // name, nba id, team, years, first end year, total
  ['Jaylen Brown', '1627759', 'BOS', 5, 2025, 304_000_000, src('https://en.wikipedia.org/wiki/NBA_salary_cap')], ['Stephen Curry', '201939', 'GSW', 5, 2018, 201_000_000, src('https://en.wikipedia.org/wiki/NBA_salary_cap')],
  ['Kevin Garnett', '708', 'MIN', 6, 1999, 126_000_000, src('https://en.wikipedia.org/wiki/1998%E2%80%9399_NBA_lockout')], ['Glenn Robinson', '299', 'MIL', 10, 1995, 68_000_000, src('https://keyt.com/stacker-basketball/2026/10/22/8-wild-nba-contract-stories-that-changed-the-league-forever/')],
]
const ids = new Map(pays.filter((p) => p.nba).map((p) => [p.name, p.nba]))
const deals: Entry[] = [
  ...EXTENSIONS.map((e): Entry => ({ name: e.name, sub: `${e.years} years from ${seasonEndLabel(e.start)}`, value: e.total, show: mil(e.total), abbr: e.team, player: ids.get(e.name), href: ids.get(e.name) ? `/player/${ids.get(e.name)}` : undefined, detail: [`${mil(e.total / e.years)} a year`, e.note].filter(Boolean).join('. ') + '.', source: e.source, label: e.basis === 'Reported' ? 'Reported' : 'Estimated', tag: e.basis === 'Projected' ? 'Depends on a future cap' : undefined })),
  ...LANDMARK.map(([name, id, abbr, years, start, total, source]): Entry => ({ name, sub: `${years} years from ${seasonEndLabel(start)}`, value: total, show: mil(total), abbr, player: id, href: `/player/${id}`, detail: `${mil(total / years)} a year. Rounded, as reported.`, source, label: 'Reported' })),
]
const by = (l: Entry[]) => l.sort((a, b) => b.value - a.value).slice(0, TOP)
const text: Record<BoardId, [string, string]> = {
  salary: ['One season’s pay, in the dollars of the day.', 'Covers 1990–91 to today for most players, and earlier seasons for some stars.'],
  'salary-now': ['Every salary turned into today’s dollars with consumer prices, then ranked.', 'Same seasons as the list above. The season under way needs no adjustment.'],
  contracts: ['The whole value of one contract.', 'Covers extensions signed since 2024 and a few landmark older deals. Free-agent deals are not all on file, so this is not a complete list.'],
  payroll: ['What a team’s listed salaries added up to, without tax.', 'Finished seasons from 1990–91 on.'],
  tax: ['One team’s bill for one season.', 'Every bill since the tax began in 2002–03.'],
  combined: ['Salaries plus luxury tax for one season.', 'Seasons since 2002–03. Before that there was no tax.'],
  sales: ['Reported prices or valuations when a team changed hands.', 'Sales with a source on file. Some prices include an arena or other teams, as noted.'],
  efficient: ['Share of one salary cap spent for each win, over 82 games. Lower is better.', 'The last 30 champions. Salaries and tax are both counted.'],
}
const rows: Record<BoardId, Entry[]> = {
  salary: by(pays.map((p) => salary(p, false))), 'salary-now': by(pays.filter((p) => toNow(p.salary, p.year) !== null).map((p) => salary(p, true))), contracts: by(deals),
  payroll: by(PAYROLL_HISTORY.map((p): Entry => ({ name: p.team, sub: p.season, value: p.payroll, show: mil(p.payroll), abbr: p.abbr, href: `/team-salary?view=history`, detail: `${p.now ? `${mil(p.now)} in today’s dollars. ` : ''}${share(p.payroll, p.season)}.`, source: p.source, label: 'Reported', tag: p.title ? 'Champion' : undefined }))),
  tax: by(TAX_ROWS.filter((r) => r.tax > 0).map((r): Entry => ({ name: r.team, sub: r.season, value: r.tax, show: mil(r.tax), abbr: r.abbr, href: `${BASE}/luxury-tax?team=${r.abbr}`, detail: `${mil(r.over)} over the line${r.repeater ? ', at the repeater rate' : ''}. ${mil(r.now)} in today’s dollars.`, source: r.source, label: r.precision === 'Worked out' ? 'Calculated' : 'Reported', tag: r.result ?? undefined }))),
  combined: by(TAX_ROWS.map((r): Entry => ({ name: r.team, sub: r.season, value: r.combined, show: mil(r.combined), abbr: r.abbr, href: `${BASE}/luxury-tax?team=${r.abbr}`, detail: `${mil(r.payroll)} in salary and ${mil(r.tax)} in tax.`, source: r.source, label: 'Calculated', tag: r.result ?? undefined }))),
  sales: by(SALES.map((s): Entry => ({ name: FRANCHISE_NAME(s.abbr), sub: `${s.year}, to ${s.buyer}`, value: s.price, show: mil(s.price), abbr: s.abbr, href: `${BASE}/franchises?team=${s.abbr}`, detail: `${s.basis}.${s.now && Math.abs(s.now - s.price) > 1e5 ? ` ${mil(s.now)} in today’s dollars.` : ''}`, source: s.source, label: 'Reported' }))),
  efficient: [...TITLE_COSTS].sort((a, b) => a.capPerWin - b.capPerWin).map((t): Entry => ({ name: t.team, sub: t.season, value: t.capPerWin, show: `${(t.capPerWin * 100).toFixed(2)}%`, abbr: t.abbr, href: `/champions?season=${encodeURIComponent(t.season)}`, detail: `${mil(t.combined)} for ${t.wins} wins, or ${mil(t.perWin)} a win.`, source: t.payrollSource, label: 'Calculated' })),
}
function FRANCHISE_NAME(abbr: string) { return Object.entries(FULL_NAME).find(([, a]) => a === abbr)?.[0] ?? abbr }
export const BOARD_DATA: Board[] = BOARDS.map((b) => ({ ...b, intro: text[b.id][0], coverage: text[b.id][1], rows: rows[b.id], extra: b.id === 'sales' ? { name: 'Los Angeles Lakers', sub: `${PENDING_SALE.year}, to ${PENDING_SALE.buyer}`, value: PENDING_SALE.price, show: mil(PENDING_SALE.price), abbr: 'LAL', detail: `${PENDING_SALE.basis}.`, source: PENDING_SALE.source, label: 'Reported', tag: 'Not final' } : undefined }))
export const TITLES_ON_FILE = championSeasons.length
