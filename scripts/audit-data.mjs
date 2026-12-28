#!/usr/bin/env node
// Checks the whole site's data and writes data/quality/report.json, shown on /data-status.
//   node --import ./scripts/lib/register.mjs scripts/audit-data.mjs            data only
//   ... --site https://abasketballomnia.com                   also the live pages, photos and links
//   ... --check                                                                 fail if completeness fell since the stored report
// Nothing is repaired or guessed here. A gap is counted, explained and listed until someone fills it from a source.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const arg = (k) => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1] ?? '' }
const root = (p) => fileURLToPath(new URL('../' + p, import.meta.url)), json = (p) => (existsSync(root(p)) ? JSON.parse(readFileSync(root(p), 'utf8')) : null)
const lib = (p) => import(new URL('../lib/' + p, import.meta.url).href).catch((e) => { if (e.code === 'ERR_MODULE_NOT_FOUND') return {}; throw e })
const [H, L, S, C, F, B, TW, Fin, P25, Tax] = await Promise.all(['history/store.ts', 'league/store.ts', 'salary-records.ts', 'champions.ts', 'franchises.ts', 'season-finance.ts', 'salary/two-way.ts', 'finance.ts', 'payroll-2025-26.ts', 'luxury-tax.ts'].map(lib))
const E = await lib('history/engine.ts')
const R = await lib('ratings/store.ts')
const status = json('data/feeds/status.json'), standings = json('data/feeds/standings.json').rows, scores = json('data/feeds/games.json').games, winners = json('data/awards/winners.json').awards, votes = (await lib('awards/history.ts')).AWARD_VOTES, attendance = json('data/history/attendance.json')
const { fold } = await lib('players/search.mjs')
const now = new Date(), today = now.toISOString().slice(0, 10), days = (d) => Math.floor((Date.parse(today) - Date.parse(String(d).slice(0, 10))) / 86_400_000)

// ——— How complete is each part? ———
const sets = []
/** kind: what the values are. `na` counts values that never existed (steals before 1973–74) and `hidden` ones that are private. */
const set = (id, label, page, kind, total, missing, { na = 0, hidden = 0, cause = '', examples = [] } = {}) => sets.push({ id, label, page, kind, total, have: total - missing, missing, na, hidden, cause: missing ? cause : '', examples: examples.slice(0, 6) })
const since = { trb: 1951, min: 1952, stl: 1974, blk: 1974, orb: 1974, drb: 1974, tov: 1978, tp: 1980, tpa: 1980 }
for (const [phase, id, label] of [[0, 'careers', 'Season statistics since 1946–47'], [1, 'playoffs', 'Playoff statistics since 1949–50']]) {
  let total = 0, missing = 0, na = 0; const where = new Map()
  for (const r of H.ROWS) if (r.phase === phase) for (const f of E.FIELDS) { if (r.end < (since[f] ?? 0)) { na++; continue } total++; if (r[f] === null || r[f] === undefined) { missing++; where.set(`${E.seasonLabel(r.end)} ${f}`, (where.get(`${E.seasonLabel(r.end)} ${f}`) ?? 0) + 1) } }
  set(id, label, '/directory', 'verified', total, missing, { na, cause: phase ? 'The archive has no playoff steals or blocks for 1973–74 to 1976–77, no split of playoff rebounds before 1979–80 and no playoff turnovers for 1977–78 and 1978–79' : 'The older archive has no figure for some players in the first years a statistic was kept', examples: [...where].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}: ${n} players`) })
}
const box = L.LEAGUE.box.rows, boxKeys = ['age', 'pos', 'g', 'gs', 'mp', 'pts', 'trb', 'ast', 'stl', 'blk', 'tov', 'fga', 'fta', 'drb']
const holes = (rows, keys) => rows.flatMap((r) => keys.filter((k) => r[k] === null || r[k] === undefined || r[k] === '' || Number.isNaN(r[k])).map((k) => `${r.name ?? r.id}: ${k}`))
let h = holes(box, boxKeys); set('season', 'This season’s player statistics', '/stats', 'verified', box.length * boxKeys.length, h.length, { cause: 'Not in the box score file', examples: h })
const advKeys = ['per', 'ts', 'dws', 'obpm', 'dbpm', 'bpm', 'vorp'], names = new Map(box.map((r) => [r.id, r.name])), adv = L.LEAGUE.advanced.rows.map((r) => ({ ...r, name: names.get(r.id) }))
h = holes(adv, advKeys); const noAdv = box.length - adv.length; set('advanced', 'This season’s advanced statistics', '/analytics-lab', 'calculated', box.length * advKeys.length, h.length + noAdv * advKeys.length, { cause: 'True shooting cannot be worked out for a player who has not taken a shot', examples: h })
const played = H.INDEX.filter((p) => H.rowsOf(p.id).length || (H.LIVE_ROWS ?? []).some((r) => r.id === p.id)), bioKeys = ['pos', 'h', 'w', 'born']
h = played.flatMap((p) => { const b = H.bioOf(p.id); return bioKeys.filter((k) => !b?.[k]).map((k) => `${p.name}: ${{ pos: 'position', h: 'height', w: 'weight', born: 'birth date' }[k]}`) }); set('bios', 'Player details', '/directory', 'verified', played.length * bioKeys.length, h.length, { cause: 'Not in either open archive', examples: h })
h = H.INDEX.filter((p) => p.active && !H.bioOf(p.id)).map((p) => p.name); set('new-players', 'Details for players on this season’s rosters', '/directory', 'verified', H.INDEX.filter((p) => p.active).length, h.length, { cause: 'Signed after the last import', examples: h })
const paid = new Set((TW.TWO_WAY ?? []).flatMap((t) => (t.bref ? [t.bref] : []))), unpaid = L.LEAGUE_ROWS.filter((r) => r.salary === null && !paid.has(r.id))
set('salaries', 'This season’s salaries', '/player-salary', 'verified', L.LEAGUE_ROWS.length, unpaid.length, { cause: 'Short deals and released players who are not on the contract or two-way lists', examples: unpaid.map((r) => `${r.name} (${r.team})`) })
const past = S.records.filter((r) => r.year < H.LAST + 1); const lost = past.filter((r) => !r.salary)
set('past-salaries', 'Past salaries tracked by the site', '/players', 'verified', past.length, lost.length, { cause: 'No single-season figure found, or published figures disagree', examples: lost.map((r) => `${r.name}, ${r.season}`) })
const fig = [], est = { n: 0 }
for (const s of C.championSeasons) { const b = B.seasonBusiness(s); for (const k of ['revenue', 'operatingIncome', 'franchiseValue', 'luxuryTax']) { fig.push([`${s.team}, ${s.season}: ${{ revenue: 'revenue', operatingIncome: 'operating income', franchiseValue: 'team value', luxuryTax: 'tax' }[k]}`, b[k].value]); if (b[k].label === 'Estimated') est.n++ } fig.push([`${s.team}, ${s.season}: attendance`, s.attendance]) }
h = fig.filter(([, v]) => v === null || v === undefined).map(([k]) => k); set('title-finances', 'Championship team finances', '/champions', 'verified', fig.length, h.length, { hidden: C.championSeasons.flatMap((s) => ['coach', 'executive'].filter((x) => Fin.staffPay && Fin.staffPay(s.season, x).amount === null)).length, cause: 'No figure for that exact season has been found', examples: h })
h = []; let teamTotal = 0
for (const t of F.FRANCHISES) for (const [k, v] of [['2025–26 revenue', t.forbes['2025–26']?.revenue], ['2025–26 operating income', t.forbes['2025–26']?.operatingIncome], ['team value', t.forbes['2025–26']?.value], ['2025–26 payroll', P25.PAYROLL_2025_26?.[t.abbr] ?? C.championSeasons.find((s) => s.abbr === t.abbr && s.season === '2025–26')], ['2025–26 tax bill', Tax.TAX_BILLS_2025_26 ? 1 : null], ['purchase price', t.acquisitions.length ? 1 : null], ['arena owner', t.arenaOwner ? 1 : null], ['2025–26 attendance', attendance?.teams[t.abbr]?.['2026']]]) { teamTotal++; if (v === null || v === undefined) h.push(`${t.name}: ${k}`) }
set('franchises', 'Franchise finances', '/finances', 'verified', teamTotal, h.length, { hidden: F.FRANCHISES.length * 21 /* the lines marked Not disclosed on /finances */, cause: 'Not yet confirmed with a source', examples: h })
{ let total = 0, missing = 0; const ex = []; for (const t of F.FRANCHISES) for (let y = 2002; y <= H.LAST; y++) { if (t.abbr === 'NOP' && y === 2002) continue; if (t.abbr === 'CHA' && (y === 2003 || y === 2004)) continue; total++; if (!attendance?.teams[t.abbr]?.[y]) { missing++; ex.push(`${t.name}, ${E.seasonLabel(y)}`) } } set('attendance', 'Home attendance since 2001–02', '/finances#attendance', 'calculated', total, missing, { cause: 'Not in the schedule files', examples: ex }) }
{ const first = { mvp: 1956, dpoy: 1983, roy: 1953, smoy: 1983, mip: 1986, coy: 1963, clutch: 2023, fmvp: 1969, eoy: 1973, 'cup-mvp': 2024 }; let total = 0; const ex = []; for (const [k, y0] of Object.entries(first)) for (let y = y0; y <= H.LAST; y++) { total++; if (!winners[k]?.some((w) => w[0] === y)) ex.push(`${k.toUpperCase()} ${E.seasonLabel(y)}`) } set('award-winners', 'Major award winners', '/awards', 'verified', total, ex.length, { cause: 'Winner not on file', examples: ex }) }
{ const ex = []; let total = 0; for (const a of ['mvp', 'roy']) for (let y = H.LAST - 29; y <= H.LAST; y++) { total++; if (!votes.some((v) => v.award === a && v.season === E.seasonLabel(y))) ex.push(`${a.toUpperCase()} vote, ${E.seasonLabel(y)}`) } set('award-votes', 'Full MVP and Rookie votes, last 30 seasons', '/awards', 'verified', total, ex.length, { cause: 'Each ballot is copied by hand from the published result, and most have not been done yet', examples: ex.reverse() }) }

// ——— Is anything wrong? ———
const checks = []
const check = (id, label, bad, { level = 'error', of = null, note = '' } = {}) => checks.push({ id, label, ok: bad.length === 0, level, problems: bad.length, of, examples: bad.slice(0, 6), note })
const dup = (l) => { const s = new Set(), d = []; for (const x of l) s.has(x) ? d.push(x) : s.add(x); return d }
check('dup-players', 'No player is listed twice', [...dup(H.INDEX.map((p) => p.id)), ...dup(box.map((r) => r.id))], { of: H.INDEX.length })
check('dup-seasons', 'No season is counted twice', dup([...H.ROWS, ...(H.LIVE_ROWS ?? [])].map((r) => `${r.id}|${r.end}|${r.phase}`)), { of: H.ROWS.length })
const every = [...H.ROWS, ...(H.LIVE_ROWS ?? [])]
check('points', 'Points equal the shots made', every.filter((r) => 2 * r.fg + (r.tp ?? 0) + r.ft !== r.pts).map((r) => `${H.nameOf(r.id)}, ${E.seasonLabel(r.end)}`), { of: every.length })
{ const doc = json('data/careers/corrections.json'), pub = json('data/careers/published-totals.json').totals, open = new Set(doc.open.map((t) => t.replace(/ [\d,]+ \(.*$/, ''))), word = { pts: 'points', fg: 'field goals', trb: 'rebounds', ast: 'assists', stl: 'steals', blk: 'blocks', tp: 'threes', ft: 'free throws', g: 'games' }, bad = []; let of = 0
  for (const [k, l] of Object.entries(pub)) for (const [name, want] of Object.entries(l)) { of++; const got = H.INDEX.filter((p) => p.name === name || fold(p.name) === fold(name)).map((p) => H.rowsOf(p.id, 0).filter((r) => r.end <= 2026).reduce((a, r) => a + (r[k] ?? 0), 0)); if (!got.includes(want) && !open.has(`${name}, ${word[k]}`)) bad.push(`${name}, ${word[k]}: ${got[0]} instead of ${want}`) }
  check('career-totals', 'Career totals match the published lists', bad, { of, note: `${open.size} known gaps of one or two are listed in the corrections file` }) }
{ const bio = Object.entries(json('data/history/bio.json')); check('details', 'Heights, weights and birth dates are possible', bio.filter(([, b]) => (b.born && !/^(19|20)\d\d-\d\d-\d\d$/.test(b.born) && !/^18\d\d-/.test(b.born)) || (b.h && (b.h < 63 || b.h > 91)) || (b.w && (b.w < 120 || b.w > 370))).map(([id]) => H.nameOf(id)), { of: bio.length }) }
check('makes', 'No one made more shots than he took', every.filter((r) => r.fg > r.fga || r.ft > r.fta || (r.tp !== null && r.tp > r.tpa)).map((r) => `${H.nameOf(r.id)}, ${E.seasonLabel(r.end)}`), { of: every.length })
check('finite', 'No broken numbers in this season’s data', [...holes(box.filter((r) => r.g), ['pts', 'mp']), ...adv.filter((r) => advKeys.some((k) => typeof r[k] === 'number' && !Number.isFinite(r[k]))).map((r) => r.name)], { of: box.length })
{ const team = standings.reduce((t, s) => t + s.pf, 0), mine = (json('data/current-season.json').players).reduce((t, p) => t + p.pts, 0), gap = Math.abs(team - mine); const behind = L.LEAGUE.box.asOf < standingsThrough(); check('team-points', 'Player points add up to team points', gap / team > 0.003 && !behind ? [`players ${mine.toLocaleString('en-US')}, teams ${team.toLocaleString('en-US')}`] : [], { of: standings.length, note: `Off by ${gap} of ${team.toLocaleString('en-US')} points` }) }
/** Days with finished games that the statistics do not have yet. Days without games, such as December 24, do not count. */
function daysMissed(asOf = L.LEAGUE.box.asOf) { return new Set(scores.filter((g) => g.state === 'final' && g.date > asOf).map((g) => g.date)).size }
function standingsThrough() { return scores.filter((g) => g.state === 'final').reduce((m, g) => (g.date > m ? g.date : m), '') }
check('standings', 'League wins equal league losses', standings.reduce((t, s) => t + s.w - s.l, 0) ? ['wins and losses differ'] : [], { of: 30 })
{ const bad = []; for (const stat of ['pts', 'trb', 'ast', 'stl', 'blk', 'tp']) { const l = H.leaders({ ...H.defaults, stat }); for (let i = 1; i < l.length; i++) if (l[i].value > l[i - 1].value || l[i].rank < l[i - 1].rank) { bad.push(stat); break } } check('ranks', 'All-time ranks are in order', bad, { of: 6 }) }
check('salary-dupes', 'One salary per player and season', dup(S.records.map((r) => `${r.name}, ${r.season}`)), { of: S.records.length })
{ const R = await lib('records/store.ts'), keys = R.EVENTS.map((e) => R.eventCard(e).key), H = await lib('history/store.ts')
  set('records', 'Records and milestones', '/records', 'verified', R.EVENTS.length, 0, { cause: 'Box scores begin in 2001–02' })
  check('records-dupes', 'No record announced twice', dup(keys), { of: keys.length })
  check('records-totals', 'Milestones agree with career totals', R.NEAR.filter((u) => R.NOW.through === H.LIVE_ISO && u.kind === 'mile' && !u.p && R.careerList(u.c, 0).find((x) => x.id === u.id)?.value !== u.have).map((u) => H.nameOf(u.id)), { of: R.NEAR.length })
  check('fresh-records', 'Records are as new as the statistics', H.LIVE_ISO && R.NOW.through < H.LIVE_ISO ? [`through ${R.NOW.through}`] : [], { level: 'warning', of: 1, note: `Through ${R.NOW.through}` }) }
{ const P = await lib('salary/history.ts'), I = await lib('cpi.ts')
  const first = P.ALL.filter((r) => r.nba), known = H.ROWS.filter((r) => !r.phase && r.end >= 1991 && r.end <= H.LAST), have = new Set(first.map((r) => `${r.nba}|${r.year}`)), seasons = [...new Set(known.map((r) => `${r.id}|${r.end}`))]
  set('salary-history', 'Player salaries since 1990–91', '/player-salary', 'verified', seasons.length, seasons.filter((k) => !have.has(k)).length, { cause: 'Not in an open file, or two sources disagree' })
  set('payroll-history', 'Team payrolls since 1990–91', '/team-salary?view=history', 'verified', P.PAYROLL_HISTORY.length, P.PAYROLL_HISTORY.filter((r) => !r.payroll).length, { cause: 'None' })
  check('salary-history-dupes', 'One past salary per player and season', dup(first.map((r) => `${r.name} (${r.nba}), ${r.season}`)), { of: first.length })
  check('salary-now', 'Every salary and payroll has an amount in today’s dollars', [...P.ALL.filter((r) => I.toNow(r.salary, r.year) === null).map((r) => `${r.name}, ${r.season}`), ...P.PAYROLL_HISTORY.filter((r) => r.now === null).map((r) => `${r.team}, ${r.season}`)], { of: P.ALL.length + P.PAYROLL_HISTORY.length })
  check('fresh-cpi', 'Inflation data is current', days(I.CPI_UPDATED_ISO) > 50 ? [`last updated ${I.CPI_UPDATED_ISO}`] : [], { level: 'warning', of: 1, note: `CPI-U for ${I.CPI_MONTH}` }) }
check('salary-range', 'Salaries are possible amounts', S.records.filter((r) => r.salary !== null && (r.salary < 5_000 || r.salary > 75_000_000)).map((r) => `${r.name}, ${r.season}: ${r.salary}`), { level: 'warning', of: S.records.length })
check('fresh-stats', 'Player statistics are current', daysMissed() > 1 ? [`statistics through ${L.LEAGUE.box.asOf}, games through ${standingsThrough()}`] : [], { note: `Through ${L.LEAGUE.box.asOf}` })
for (const [id, label, asOf, max] of [['salaries', 'Contract list', L.LEAGUE.salaries.asOf, 14], ['injuries', 'Injury report', L.LEAGUE.injuries.asOf, 4], ['two-way', 'Two-way list', TW.TWO_WAY_PAY?.asOf, 21], ['coaches', 'Coach list', json('data/league/coaches.json')?.asOf, 30]]) if (asOf) check(`fresh-${id}`, `${label} is recent`, days(asOf) > max ? [`${days(asOf)} days old`] : [], { level: 'warning', note: `Read by hand ${asOf}` })
const failed = Object.entries(status.feeds).filter(([, f]) => !f.ok)
check('feeds', 'No data feed is failing', failed.map(([k, f]) => `${k}: ${f.error ?? 'failed'}`), { of: Object.keys(status.feeds).length })

if (R.PLAYER_ROWS) {
  const rated = new Set(R.PLAYER_ROWS.map((r) => r.id)), who = H.INDEX.filter((p) => [...H.rowsOf(p.id), ...(H.LIVE_ROWS ?? []).filter((r) => r.id === p.id)].some((r) => r.end >= R.LAST_30 && r.min > 0)), none = who.filter((p) => !rated.has(p.id)).map((p) => p.name)
  set('ratings', 'Net ratings for players of the last 30 seasons', '/net-rating', 'calculated', who.length, none.length, { cause: 'Played, but has no line in the box score file', examples: none })
  const wrong = R.TEAM_ROWS.filter((t) => t.phase === 0 && t.w + t.l >= 10 && !(R.teamRates(t).o > 55 && R.teamRates(t).o < 130 && t.w + t.l <= 82)).map((t) => `${t.team} ${t.end}`)
  check('ratings-range', 'Team ratings are in a possible range', wrong, { of: R.TEAM_ROWS.length })
  const behind = Math.floor((Date.parse(L.LEAGUE.box.asOf) - Date.parse(R.THROUGH)) / 86_400_000)
  check('ratings-fresh', 'Net ratings keep up with the box scores', behind > 2 ? [`Ratings stop at ${R.THROUGH}, box scores at ${L.LEAGUE.box.asOf}`] : [], { of: 1 })
}

// ——— The live site ———
const tries = async (url, opt = {}, n = 3) => { let last; for (let i = 0; i < n; i++) { try { const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(25_000), headers: { 'user-agent': 'ABO data check (+https://github.com/arafatnorman931-alt/arafat-norman-knickonomics)' }, ...opt }); if (r.status < 500 && r.status !== 429) return r; last = r } catch (e) { last = e } await new Promise((ok) => setTimeout(ok, 1500 * 2 ** i)) } if (last instanceof Error) throw last; return last }
const pool = async (list, n, run) => { const q = [...list], out = []; await Promise.all(Array.from({ length: n }, async () => { while (q.length) { const x = q.shift(); const r = await run(x); if (r) out.push(r) } })); return out }
const site = arg('--site'); let web = json('data/quality/report.json')?.web ?? null
if (site) {
  const pages = ['/', '/about', '/analytic-breakers', '/analytics-lab', '/ask', '/awards', '/champions', '/compare', '/contracts', '/data-status', '/directory', '/fifty-forty-ninety', '/finances', '/financial-history', '/financial-history/timeline', '/financial-history/jordan', '/financial-history/luxury-tax', '/financial-history/owners', '/financial-history/champions', '/financial-history/rules', '/financial-history/calculators', '/financial-history/records', '/financial-history/franchises', '/leaders', '/methodology', '/nba-model', '/net-rating', '/salary-dumps', '/news', '/player-salary', '/player-worth', '/players', '/roster-builder', '/simulator', '/stats', '/team-salary', '/trades', '/trades/simulator', '/unfulfilling-salaries', '/value-index']
  // A different set of profiles each day, so every one is opened about once a month.
  const day = Math.floor(Date.now() / 86_400_000), some = H.INDEX.filter((_, i) => i % 30 === day % 30).map((p) => `/player/${p.id}`), links = new Map()
  const broken = await pool([...pages, ...some], 5, async (p) => { try { const r = await tries(site + p); if (!r.ok) return `${p}: HTTP ${r.status}`; const html = (await r.text()).replace(/<script.*?<\/script>/gs, ' '); for (const m of html.matchAll(/href="(https?:[^"]+)"/g)) links.set(m[1].replace(/&amp;/g, '&'), p); const m = html.replace(/<[^>]+>/g, '\u0001').match(/\bundefined\b|\bNaN\b|\[object Object\]|\u0001null\u0001|\bInfinity\b/); return m ? `${p}: shows “${m[0].replace(/\u0001/g, '')}”` : null } catch (e) { return `${p}: ${e.name === 'TimeoutError' ? 'no answer' : e.message}` } })
  check('pages', 'Every page opens without broken text', broken, { of: pages.length + some.length })
  const photo = (id) => `https://cdn.nba.com/headshots/nba/latest/260x190/${id}.png`, live = (H.LIVE_ROWS ?? []).map((r) => r.id)
  const noPhoto = await pool(live, 8, async (id) => { try { const r = await tries(photo(id), { method: 'HEAD' }); return r.ok ? null : H.nameOf(id) } catch { return H.nameOf(id) } })
  check('photos', 'Every current player has a photo', noPhoto, { level: 'warning', of: live.length, note: 'A player without one is shown with his initials' })
  // Many publishers refuse automated checks (401, 403, 429). Only a page that is really gone counts.
  const dead = await pool([...links.keys()].filter((u) => !u.includes('cdn.nba.com')), 6, async (u) => { try { const r = await tries(u, {}, 2); return r.status === 404 || r.status === 410 ? `${u} (on ${links.get(u)})` : null } catch { return null } })
  check('links', 'Source links still work', dead, { level: 'warning', of: links.size })
  web = { at: now.toISOString(), pages: pages.length + some.length, photos: live.length, links: links.size, checks: checks.slice(-3) }
} else if (web) checks.push(...web.checks)

// ——— Totals ———
const sum = (k, l = sets) => l.reduce((t, s) => t + s[k], 0)
let estimated = est.n; if (Fin.staffPay) for (const s of C.championSeasons) for (const r of ['coach', 'executive']) if (Fin.staffPay(s.season, r)?.amount != null) estimated++
const total = sum('total'), have = sum('have'), logs = status.log ?? [], sources = Object.entries(logs.reduce((m, l) => { const x = (m[l.feed] ??= [0, 0]); x[0]++; if (l.ok) x[1]++; return m }, {})).map(([feed, [n, ok]]) => ({ feed, runs: n, ok }))
const old = json('data/quality/report.json'), pct = (a, b) => Math.round((a / b) * 100_000) / 1000
const report = {
  at: now.toISOString(), total, verified: sum('have', sets.filter((s) => s.kind === 'verified')), calculated: sum('have', sets.filter((s) => s.kind === 'calculated')), estimated, missing: total - have, notDisclosed: sum('hidden'), notApplicable: sum('na'), completeness: pct(have, total),
  lastSuccess: Object.values(status.feeds).map((f) => f.lastSuccess).filter(Boolean).sort().at(-1) ?? null, failedImports: logs.filter((l) => !l.ok).length, sources, sets, checks, web,
  history: [...(old?.history ?? []).filter((x) => x[0] !== today), [today, pct(have, total), total - have, checks.filter((c) => !c.ok).length]].slice(-180),
}
for (const s of sets) console.log(`${String(pct(s.have, s.total)).padStart(7)}%  ${s.label}: ${s.missing.toLocaleString('en-US')} missing of ${s.total.toLocaleString('en-US')}`)
for (const c of checks) if (!c.ok) console.log(`${c.level.toUpperCase()}: ${c.label}: ${c.problems}. ${c.examples.join('; ')}`)
console.log(`Completeness ${report.completeness}%. ${checks.filter((c) => c.ok).length} of ${checks.length} checks passed.`)
if (process.argv.includes('--check')) {
  const fell = (old?.sets ?? []).flatMap((o) => { const s = sets.find((x) => x.id === o.id); return !s || s.have / s.total < o.have / o.total - 0.005 ? [`${o.label}: ${pct(o.have, o.total)}% before, ${s ? pct(s.have, s.total) : 0}% now`] : [] }), errors = checks.filter((c) => !c.ok && c.level === 'error')
  if (fell.length || errors.length) { console.error(['Data got worse:', ...fell, ...errors.map((c) => c.label)].join('\n  ')); process.exit(1) }
} else if (!process.argv.includes('--dry-run')) writeFileSync(root('data/quality/report.json'), JSON.stringify(report, null, 1) + '\n')
if (process.argv.includes('--strict') && checks.some((c) => !c.ok && c.level === 'error')) process.exitCode = 1
