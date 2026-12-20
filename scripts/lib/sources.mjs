// Data sources for the daily update. No API keys, no paid services.
//
// 1. Basketball-Reference season totals page — one request per run, well inside Sports
//    Reference's published limit for automated traffic (20 requests/minute). Attributed on the
//    site. https://www.sports-reference.com/bot-traffic.html
// 2. NBA.com stats (stats.nba.com), the league's own public stats endpoint used by nba.com.
//    Fallback only: it often refuses requests from cloud servers.
//
// Every parser returns rows in one shape and never invents values: a row with any missing
// shooting number is dropped, not filled in.

const UA = 'Mozilla/5.0 (compatible; ChamponomicsStatsBot/1.0; +https://github.com/arafatnorman931-alt/arafat-norman-knickonomics)'

export function seasonEndYear(date = new Date()) {
  // NBA regular season starts in October. From August on, "current season" = the one ending next year.
  return date.getUTCMonth() >= 7 ? date.getUTCFullYear() + 1 : date.getUTCFullYear()
}

export function seasonLabel(endYear) {
  return `${endYear - 1}–${String(endYear).slice(-2)}`
}

const ENTITIES = { '&amp;': '&', '&#39;': "'", '&quot;': '"', '&lt;': '<', '&gt;': '>', '&nbsp;': ' ' }
const decode = (s) => s.replace(/&(amp|#39|quot|lt|gt|nbsp);/g, (m) => ENTITIES[m]).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
const text = (html) => decode(html.replace(/<[^>]+>/g, '')).trim()

// data-stat names: 2025+ Basketball-Reference layout first, then the older names.
const STAT = {
  name: ['name_display', 'player'],
  team: ['team_name_abbr', 'team_id'],
  g: ['games', 'g'],
  fg: ['fg'],
  fga: ['fga'],
  tp: ['fg3'],
  tpa: ['fg3a'],
  ft: ['ft'],
  fta: ['fta'],
  pts: ['pts'],
  min: ['mp', 'minutes'], gs: ['games_started', 'gs'], ast: ['ast'], trb: ['trb'], stl: ['stl'], blk: ['blk'], tov: ['tov'],
}

/** Parses Basketball-Reference's per-season player totals table. Multi-team players keep their combined row. */
export function parseBrefTotals(html) {
  const unwrapped = html.replace(/<!--|-->/g, '')
  const tableStart = unwrapped.search(/<table[^>]+id="(?:totals_stats|player_stats)"/)
  if (tableStart < 0) throw new Error('Totals table not found on the page')
  const table = unwrapped.slice(tableStart, unwrapped.indexOf('</table>', tableStart))
  const rows = []
  const seen = new Set()
  for (const tr of table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
    const cells = {}
    let id = null
    for (const c of tr[1].matchAll(/<t[dh]([^>]*)>([\s\S]*?)<\/t[dh]>/g)) {
      const stat = /data-stat="([^"]+)"/.exec(c[1])?.[1]
      if (!stat) continue
      cells[stat] = c[2]
      const csv = /data-append-csv="([^"]+)"/.exec(c[1])?.[1]
      if (csv && STAT.name.includes(stat)) id = csv
    }
    if (!id) {
      const href = /\/players\/[a-z]\/([a-z0-9]+)\.html/.exec(cells.name_display ?? cells.player ?? '')
      id = href?.[1] ?? null
    }
    if (!id || seen.has(id)) continue
    const get = (k) => {
      for (const s of STAT[k]) if (cells[s] !== undefined) return text(cells[s])
      return undefined
    }
    const name = get('name')
    if (!name || name === 'League Average') continue
    const nums = {}
    let ok = true
    for (const k of ['g', 'fg', 'fga', 'tp', 'tpa', 'ft', 'fta', 'pts']) {
      const raw = get(k)
      const v = raw === '' || raw === undefined ? NaN : Number(raw)
      if (!Number.isInteger(v)) ok = false
      nums[k] = v
    }
    if (!ok) continue
    // Optional totals are preserved only when explicitly published; missing values stay absent.
    for (const k of ['min','gs','ast','trb','stl','blk','tov']) {
      const raw = get(k)
      const v = raw == null || raw === '' ? NaN : Number(raw)
      if (Number.isFinite(v) && v >= 0 && (k === 'min' || Number.isInteger(v)) && (k !== 'gs' || v <= nums.g)) nums[k] = v
    }
    seen.add(id)
    rows.push({ playerId: id, name: name.replace(/\*$/, ''), team: get('team') || '', ...nums })
  }
  return rows
}

export async function fetchBref(endYear, fetchImpl = fetch) {
  const url = `https://www.basketball-reference.com/leagues/NBA_${endYear}_totals.html`
  const res = await fetchImpl(url, { headers: { 'User-Agent': UA, Accept: 'text/html' } })
  if (!res.ok) throw new Error(`Basketball-Reference responded ${res.status}`)
  const rows = parseBrefTotals(await res.text())
  return { rows, source: { label: `Basketball-Reference ${seasonLabel(endYear)} player totals`, url } }
}

/** Parses NBA.com leaguedashplayerstats (PerMode=Totals). `idMap` maps NBA person IDs → Basketball-Reference IDs. */
export function parseNbaStats(json, idMap = {}) {
  const set = json.resultSets?.[0] ?? json.resultSet
  if (!set) throw new Error('Unexpected NBA stats response')
  const h = Object.fromEntries(set.headers.map((name, i) => [name, i]))
  const need = ['PLAYER_ID', 'PLAYER_NAME', 'TEAM_ABBREVIATION', 'GP', 'FGM', 'FGA', 'FG3M', 'FG3A', 'FTM', 'FTA', 'PTS']
  for (const k of need) if (!(k in h)) throw new Error(`NBA stats response missing ${k}`)
  return set.rowSet
    .map((r) => {
      const nbaId = Number(r[h.PLAYER_ID])
      const optional = {}
      for (const [k, header] of Object.entries({ min:'MIN', gs:'GS', ast:'AST', trb:'REB', stl:'STL', blk:'BLK', tov:'TOV' })) {
        const v = r[h[header]]
        if (typeof v === 'number' && Number.isFinite(v) && v >= 0 && (k === 'min' || Number.isInteger(v)) && (k !== 'gs' || v <= r[h.GP])) optional[k] = v
      }
      return {
        ...optional,
        playerId: idMap[nbaId] ?? `nba-${nbaId}`,
        nbaId,
        name: String(r[h.PLAYER_NAME]),
        team: String(r[h.TEAM_ABBREVIATION] ?? ''),
        g: r[h.GP], fg: r[h.FGM], fga: r[h.FGA], tp: r[h.FG3M], tpa: r[h.FG3A], ft: r[h.FTM], fta: r[h.FTA], pts: r[h.PTS],
      }
    })
    .filter((r) => ['g', 'fg', 'fga', 'tp', 'tpa', 'ft', 'fta', 'pts'].every((k) => Number.isInteger(r[k])))
}

export const NBA_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
  Referer: 'https://www.nba.com/',
  Origin: 'https://www.nba.com',
  'x-nba-stats-origin': 'stats',
  'x-nba-stats-token': 'true',
}

export async function fetchNba(endYear, idMap, fetchImpl = fetch) {
  const season = `${endYear - 1}-${String(endYear).slice(-2)}`
  const url = `https://stats.nba.com/stats/leaguedashplayerstats?LeagueID=00&MeasureType=Base&PerMode=Totals&Season=${season}&SeasonType=Regular%20Season&LastNGames=0&Month=0&OpponentTeamID=0&PaceAdjust=N&Period=0&PlusMinus=N&Rank=N&TeamID=0`
  const res = await fetchImpl(url, { headers: NBA_HEADERS, signal: AbortSignal.timeout(30_000) })
  if (!res.ok) throw new Error(`NBA stats responded ${res.status}`)
  const rows = parseNbaStats(await res.json(), idMap)
  return { rows, source: { label: `NBA.com stats ${seasonLabel(endYear)} player totals`, url: `https://www.nba.com/stats/players/traditional?Season=${season}&PerMode=Totals` } }
}

/** Throws unless the rows look like a real, complete league table. */
export function validateRows(rows, { previousCount = 0 } = {}) {
  const errors = []
  if (rows.length < 150) errors.push(`only ${rows.length} players (expected 150+)`)
  if (previousCount >= 150 && rows.length < previousCount * 0.6) errors.push(`player count fell from ${previousCount} to ${rows.length}`)
  const ids = new Set()
  for (const r of rows) {
    if (ids.has(r.playerId)) errors.push(`duplicate ${r.playerId}`)
    ids.add(r.playerId)
    for (const k of ['g', 'fg', 'fga', 'tp', 'tpa', 'ft', 'fta', 'pts']) if (!Number.isInteger(r[k]) || r[k] < 0) errors.push(`${r.name}: bad ${k}`)
    if (r.fg > r.fga || r.tp > r.tpa || r.ft > r.fta) errors.push(`${r.name}: makes exceed attempts`)
    if (r.tp > r.fg || r.tpa > r.fga) errors.push(`${r.name}: threes exceed field goals`)
    if (r.pts !== 2 * r.fg + r.tp + r.ft) errors.push(`${r.name}: points do not reconcile (${r.pts} vs ${2 * r.fg + r.tp + r.ft})`)
    for (const k of ['min','gs','ast','trb','stl','blk','tov']) {
      if (r[k] !== undefined && (!Number.isFinite(r[k]) || r[k] < 0 || (k !== 'min' && !Number.isInteger(r[k])) || (k === 'gs' && r[k] > r.g))) errors.push(`${r.name}: bad ${k}`)
    }
    if (r.g > 90) errors.push(`${r.name}: ${r.g} games`)
  }
  if (errors.length) throw new Error(`Validation failed:\n- ${errors.slice(0, 15).join('\n- ')}${errors.length > 15 ? `\n…and ${errors.length - 15} more` : ''}`)
  return true
}
