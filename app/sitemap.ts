import type { MetadataRoute } from 'next'
import { raceOf } from '@/lib/awards/cases'
import { BASE, SECTIONS } from '@/lib/finhist/sections'
import { RACES } from '@/lib/awards/live'
import { FINESSORS } from '@/lib/finessors/data'
import { INDEX } from '@/lib/history/store'
import { VIEWS } from '@/lib/ratings/views'
import { SITE } from '@/lib/site.mjs'
import { SITUATIONS } from '@/lib/trades/view'

const PAGES = ['', '/about', '/analytic-breakers', '/analytics-lab', '/ask', '/awards', '/champions', '/compare', '/contracts', '/data-status', '/directory', '/fifty-forty-ninety', '/finances', '/financial-history', '/leaders', '/methodology', '/nba-model', '/net-rating', '/news', '/player-salary', '/player-worth', '/players', '/record-books', '/records', '/roster-builder', '/salary-dumps', '/simulator', '/stats', '/team-salary', '/trades', '/trades/simulator', '/unfulfilling-salaries', '/value-index']

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...PAGES,
    ...SECTIONS.map((s) => `${BASE}/${s.id}`),
    ...VIEWS.map((v) => `/net-rating/${v.id}`),
    ...RACES.flatMap((r) => [`/awards/${r.id}`, ...(raceOf(r.id)?.list ?? []).map((c) => `/awards/${r.id}/${c.key}`)]),
    ...SITUATIONS.map((s) => `/trades/${s.slug}`),
    ...FINESSORS.map((f) => `/unfulfilling-salaries/${f.slug}`),
    ...INDEX.map((p) => `/player/${p.id}`),
  ].map((path) => ({ url: SITE + path }))
}
