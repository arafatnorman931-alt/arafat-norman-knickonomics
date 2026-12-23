// Joins the two current-season files into one row per player. Used by every page and job, so a
// player's numbers cannot differ from page to page.
//   data/current-season.json  exact shooting totals (and other totals once the game feed runs)
//   data/league/current.json  per-game stats, advanced stats, salaries, injuries, rookies
const strip = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

export function mergeLeague(league, totals) {
  if (totals.season !== league.season) return []
  const byId = (rows) => new Map(rows.map((r) => [r.id, r]))
  const adv = byId(league.advanced.rows)
  const tot = new Map(totals.players.map((p) => [p.playerId, p]))
  const rookies = new Set(league.rookies.map(strip))
  const contracts = new Map()
  for (const c of league.salaries.rows) contracts.set(c.id, [...(contracts.get(c.id) ?? []), c])
  const injuries = byId(league.injuries.rows)
  return league.box.rows.flatMap((b) => {
    const t = tot.get(b.id)
    if (!t || t.g !== b.g) return [] // files out of step: never mix two dates for one player
    const deals = contracts.get(b.id) ?? []
    // Contracts list a player's team on the day they were read. A game played for another team after
    // that day means he has moved since, and his salary moved with him.
    const moved = Boolean(b.last) && b.last > league.salaries.asOf
    const team = !moved && deals.length && !deals.some((c) => c.team === b.team) ? deals[deals.length - 1].team : b.team
    const deal = deals.find((c) => c.team === team) ?? (moved ? deals[deals.length - 1] : undefined)
    const { id: _id, ...a } = adv.get(b.id) ?? {}
    return [{
      ...a, ...b, team, statTeam: b.team, nbaId: t.nbaId,
      startShare: b.gs === null || b.gs === undefined ? null : b.gs / (b.gsGames ?? b.g),
      tp: t.tp / t.g,
      fgT: t.fg, fgaT: t.fga, tpT: t.tp, tpaT: t.tpa, ftT: t.ft, ftaT: t.fta, ptsT: t.pts,
      trbT: t.trb ?? null, astT: t.ast ?? null, stlT: t.stl ?? null, blkT: t.blk ?? null, tovT: t.tov ?? null, mpT: t.min ?? null,
      rookie: rookies.has(strip(b.name)),
      salary: deal?.amount ?? null,
      injury: injuries.get(b.id) ?? null,
    }]
  })
}
