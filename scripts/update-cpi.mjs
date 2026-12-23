// Adds new monthly CPI-U figures from the free BLS public API (no key, no cost).
//   node scripts/update-cpi.mjs            fetch, check and write data/cpi.json
//   node scripts/update-cpi.mjs --file x   read a saved API answer instead (used by the tests)
// Any answer that fails a check stops the run and leaves the last good file in place.
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const API = 'https://api.bls.gov/publicAPI/v1/timeseries/data/CUUR0000SA0'

/** Pure: returns the next version of the file, or throws. `today` is YYYY-MM-DD. */
export function mergeCpi(old, answer, today) {
  if (answer?.status !== 'REQUEST_SUCCEEDED') throw new Error(`BLS answered: ${answer?.status ?? 'nothing'} ${answer?.message ?? ''}`)
  const s = answer.Results?.series?.[0]
  if (s?.seriesID !== old.series) throw new Error(`Wrong series: ${s?.seriesID}`)
  const got = {}
  for (const r of s.data) {
    if (!/^M(0[1-9]|1[0-2])$/.test(r.period)) continue
    const v = Number(r.value)
    if (Number.isFinite(v) && v > 0) got[`${r.year}-${r.period.slice(1)}`] = v
  }
  const months = { ...old.months }, prior = old.latest
  for (const [k, v] of Object.entries(got)) {
    if (k <= prior.month && !(k in months)) continue // older history is held as annual averages
    if (months[k] && Math.abs(months[k] - v) > 0.0005 * v) throw new Error(`${k} changed from ${months[k]} to ${v}. Unadjusted CPI is normally final, so a person should look.`)
    months[k] = v
  }
  const month = Object.keys(months).sort().at(-1), value = months[month]
  if (month > today.slice(0, 7)) throw new Error(`${month} is in the future`)
  if (Math.abs(value / prior.value - 1) > 0.04) throw new Error(`Jump from ${prior.value} to ${value} is too large to accept unread`)
  // A finished year gets its average once all 12 months are in; BLS's annual average is the mean of the months.
  const annual = { ...old.annual }
  for (const y of new Set(Object.keys(months).map((k) => k.slice(0, 4)))) {
    const l = Object.entries(months).filter(([k]) => k.startsWith(y))
    if (l.length === 12) { annual[y] ??= Math.round((l.reduce((t, [, v]) => t + v, 0) / 12) * 1000) / 1000 }
  }
  const latest = month === prior.month ? prior : { month, value, updated: today }
  return { ...old, annual, months: Object.fromEntries(Object.entries(months).sort()), latest }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const at = process.argv.indexOf('--file'), file = new URL('../data/cpi.json', import.meta.url)
  const old = JSON.parse(readFileSync(file, 'utf8'))
  const answer = at > 0 ? JSON.parse(readFileSync(process.argv[at + 1], 'utf8')) : await fetch(API, { signal: AbortSignal.timeout(30000) }).then((r) => { if (!r.ok) throw new Error(`BLS answered ${r.status}`); return r.json() })
  const next = mergeCpi(old, answer, new Date().toISOString().slice(0, 10))
  const before = JSON.stringify(old), after = JSON.stringify(next)
  if (before === after) console.log(`No new month. Latest is still ${old.latest.month} (${old.latest.value}).`)
  else { writeFileSync(file, JSON.stringify(next, null, 1) + '\n'); console.log(`CPI-U ${old.latest.month} ${old.latest.value} → ${next.latest.month} ${next.latest.value}`) }
}
