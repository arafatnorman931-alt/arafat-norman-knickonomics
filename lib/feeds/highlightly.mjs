// Highlightly: player lines the same night (https://highlightly.net/terms/ allows public display and storage, and forbids
// betting uses and passing the data on). Free plan: 100 requests a day. The key stays in GitHub: HIGHLIGHTLY_API_KEY.
// Parsers are pure and never fill in a missing value.
export const HL = 'https://nba.highlightly.net'
export const HL_SOURCE = { label: 'Highlightly NBA API', url: 'https://highlightly.net/nba-api/' }
const TEAM = { GS: 'GSW', NO: 'NOP', NY: 'NYK', SA: 'SAS', UTAH: 'UTA', WSH: 'WAS', PHO: 'PHX', BRK: 'BKN', CHO: 'CHA', NJ: 'BKN' }
export const hlTeam = (t) => TEAM[String(t ?? '').toUpperCase()] ?? String(t ?? '').toUpperCase()
const STAT = { 'total minutes played': 'min', 'total points scored': 'pts', 'successful field goals': 'fg', 'total field goals': 'fga', 'successful 3pt field goals': 'tp', 'total 3pt field goals': 'tpa', 'successful free throws': 'ft', 'total free throws': 'fta', 'total rebounds': 'trb', 'total offensive rebounds': 'orb', 'total defensive rebounds': 'drb', 'total assists': 'ast', 'total turnovers': 'tov', 'total steals': 'stl', 'total blocks': 'blk', 'total fouls': 'pf', 'plus minus': 'pm' }

export async function hlGet(path, params = {}, key = process.env.HIGHLIGHTLY_API_KEY) {
  const u = new URL(HL + path); for (const [k, v] of Object.entries(params)) u.searchParams.set(k, String(v))
  const r = await fetch(u, { headers: { 'x-rapidapi-key': (key ?? '').trim(), Accept: 'application/json' }, signal: AbortSignal.timeout(20_000) })
  const left = r.headers.get('x-ratelimit-requests-remaining')
  if (!r.ok) throw Object.assign(new Error(`Highlightly answered HTTP ${r.status}`), { status: r.status })
  return { json: await r.json(), left: left === null ? null : Number(left) }
}
export function hlMatches(json) {
  if (!Array.isArray(json?.data)) throw new Error('Highlightly: unexpected list of games')
  return json.data.map((m) => ({ id: String(m.id), date: String(m.date ?? ''), state: String(m.state?.description ?? m.state ?? ''), home: { id: m.homeTeam?.id, team: hlTeam(m.homeTeam?.abbreviation) }, away: { id: m.awayTeam?.id, team: hlTeam(m.awayTeam?.abbreviation) } }))
}
/** The names each team has available for a game. Teams send them shortly before tip-off; until then both lists are empty. */
export function hlLineup(json) {
  const j = Array.isArray(json) ? json[0] : json, of = (s) => (s?.lineup ?? []).map((p) => String(p.player?.name ?? p.player ?? '')).filter(Boolean)
  return { away: of(j?.away), home: of(j?.home) }
}
/** One line per player. A statistic that is not sent stays null. */
export function hlLines(json, match) {
  if (!Array.isArray(json) || json.length !== 2) throw new Error('Highlightly: no box score yet')
  return json.flatMap((side, i) => (side.boxScores ?? []).map((b) => {
    const out = { playerId: String(b.player?.id ?? ''), name: String(b.player?.name ?? ''), team: match ? (side.team?.id === match.home.id ? match.home.team : side.team?.id === match.away.id ? match.away.team : i ? match.away.team : match.home.team) : '', ...Object.fromEntries(Object.values(STAT).map((k) => [k, null])) }
    for (const s of b.statistics ?? []) { const k = STAT[String(s.name).trim().toLowerCase()], v = Number(s.value); if (k && s.value !== null && s.value !== '' && Number.isFinite(v)) out[k] = v }
    return out
  }))
}
