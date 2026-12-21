// BALLDONTLIE: the site's permitted live feed (https://www.balldontlie.io/terms allows public
// display, caching and storage; it does not grant league-owned rights).
// The key stays on the server: BALLDONTLIE_API_KEY. BALLDONTLIE_TIER is free | all-star | goat and
// only decides which endpoints are called. Parsers here are pure and never fill in a missing value.

export const BDL = 'https://api.balldontlie.io/v1'
export const BDL_SOURCE = { label: 'BALLDONTLIE NBA API', url: 'https://nba.balldontlie.io/' }
const LEVEL = { free: 0, 'all-star': 1, goat: 2 }
export const TIER_LIMITS = { free: 5, 'all-star': 60, goat: 600 }

export function feedConfig(env = process.env) {
  const key = (env.BALLDONTLIE_API_KEY ?? '').trim()
  const tier = String(env.BALLDONTLIE_TIER ?? 'free').trim().toLowerCase()
  return { key, tier: tier in LEVEL ? tier : 'free', configured: key !== '' }
}
export const allows = (tier, needed) => LEVEL[tier] >= LEVEL[needed]

const num = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v))
const TEAM = { PHO: 'PHX', BRK: 'BKN', CHO: 'CHA' }
export const abbr = (a) => TEAM[a] ?? a ?? ''

export function gameState(g) {
  if (g.postponed === true || ['postponed', 'canceled', 'suspended', 'abandoned'].includes(g.status_state)) return 'postponed'
  if (g.status_state === 'final' || g.status === 'Final') return 'final'
  if (g.status_state === 'in_progress') return 'live'
  if (g.status_state) return 'scheduled'
  return num(g.period) > 0 ? 'live' : 'scheduled'
}

export function parseGame(g) {
  const side = (s) => {
    const t = g[`${s}_team`] ?? {}
    const periods = ['q1', 'q2', 'q3', 'q4', 'ot1', 'ot2', 'ot3'].map((q) => num(g[`${s}_${q}`]))
    while (periods.length && periods[periods.length - 1] === null) periods.pop()
    return { id: num(t.id), tricode: abbr(t.abbreviation), name: t.full_name ?? '', conference: t.conference ?? '', score: num(g[`${s}_team_score`]), periods }
  }
  const state = gameState(g)
  const out = {
    id: String(g.id), date: String(g.date ?? '').slice(0, 10), startUtc: g.datetime ?? null, state,
    status: String(g.status ?? ''), period: num(g.period), clock: state === 'live' && g.time ? String(g.time).trim() : null,
    postseason: g.postseason === true, stage: g.ist_stage ?? null, home: side('home'), away: side('visitor'),
  }
  if (!/^\d+$/.test(out.id) || !/^\d{4}-\d{2}-\d{2}$/.test(out.date) || !out.home.tricode || !out.away.tricode) throw new Error('Unexpected game format')
  return out
}

/** The NBA Cup final is played but does not count in the standings or season statistics. */
export const countsForSeason = (g) => !g.postseason && !/^\s*(championship|finals?)\s*$/i.test(g.stage ?? '')

/** "35:20", "35" or 35 → minutes. */
export function parseMinutes(v) {
  if (v === null || v === undefined || v === '') return null
  const m = /^(\d+)(?::(\d{1,2}))?$/.exec(String(v).trim())
  return m ? Number(m[1]) + Number(m[2] ?? 0) / 60 : null
}

export function parseStat(s) {
  const p = s.player ?? {}
  return {
    game: String(s.game?.id ?? ''), date: String(s.game?.date ?? '').slice(0, 10), playerId: num(p.id),
    name: [p.first_name, p.last_name].filter(Boolean).join(' '), pos: p.position ?? '', jersey: p.jersey_number ?? '', team: abbr(s.team?.abbreviation),
    min: parseMinutes(s.min), fg: num(s.fgm), fga: num(s.fga), tp: num(s.fg3m), tpa: num(s.fg3a), ft: num(s.ftm), fta: num(s.fta),
    drb: num(s.dreb), trb: num(s.reb), ast: num(s.ast), stl: num(s.stl), blk: num(s.blk), tov: num(s.turnover), pts: num(s.pts), pm: num(s.plus_minus),
  }
}

export function parseInjury(i) {
  const p = i.player ?? {}
  const text = `${i.status ?? ''}`
  return {
    playerId: num(p.id), name: [p.first_name, p.last_name].filter(Boolean).join(' '), teamId: num(p.team_id),
    status: /season/i.test(text) ? 'S' : /out/i.test(text) ? 'O' : 'D', timeline: i.return_date ? String(i.return_date) : 'No date given', note: i.description ?? '',
  }
}

export function url(path, params = {}) {
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) for (const x of Array.isArray(v) ? v : [v]) if (x !== undefined && x !== null) q.append(k, String(x))
  const s = q.toString()
  return `${BDL}/${path}${s ? '?' + s : ''}`
}
export function explain(status) {
  if (status === 401) return 'the feed rejected the API key, or the plan does not include this data'
  if (status === 429) return 'the feed rate limit was reached'
  return `the feed responded ${status}`
}

/** Paged reader for the scheduled job: spaces requests to stay under the plan's limit. */
export function pagedClient({ key, tier }, { fetchImpl = fetch, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  const gap = Math.ceil(60_000 / TIER_LIMITS[tier]) + 100
  let last = 0
  let requests = 0
  async function one(u) {
    for (let tries = 0; ; tries++) {
      const wait = last + gap - Date.now()
      if (wait > 0) await sleep(wait)
      last = Date.now()
      requests++
      const res = await fetchImpl(u, { headers: { Authorization: key, Accept: 'application/json' }, signal: AbortSignal.timeout(30_000) })
      if (res.ok) return res.json()
      if (tries < 2 && (res.status === 429 || res.status >= 500)) { await sleep(20_000 * (tries + 1)); continue }
      throw new Error(explain(res.status))
    }
  }
  return {
    get requests() { return requests },
    async all(path, params = {}, maxPages = 400) {
      const out = []
      let cursor
      for (let i = 0; i < maxPages; i++) {
        const j = await one(url(path, { ...params, per_page: 100, cursor }))
        if (!Array.isArray(j?.data)) throw new Error('Unexpected response format')
        out.push(...j.data)
        cursor = j.meta?.next_cursor
        if (!cursor) return out
      }
      throw new Error('Too many pages; stopped to protect the rate limit')
    },
  }
}
