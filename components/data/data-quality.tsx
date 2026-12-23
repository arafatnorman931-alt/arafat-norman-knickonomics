import report from '@/data/quality/report.json'

const panel = 'rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6'
const n = (v: number) => v.toLocaleString('en-US')
const when = (iso: string) => new Date(iso).toLocaleString('en-US', { month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }) + ' ET'
const pct = (have: number, total: number) => { const p = (100 * have) / total; return p === 100 ? '100%' : p > 99.9 ? 'over 99.9%' : `${p.toFixed(1)}%` }
const FEEDS: Record<string, string> = { 'player-stats': 'Player box scores (SportsDataverse)', results: 'Scores and standings (BALLDONTLIE)', injuries: 'Injury report', contracts: 'Contract list' }
type Check = { id: string; label: string; ok: boolean; level: string; problems: number; of: number | null; examples: string[]; note: string }

/** The stored result of the daily data check. Everything here is counted by scripts/audit-data.mjs. */
export function DataQuality() {
  const checks = report.checks as Check[], open = checks.filter((c) => !c.ok), sets = [...report.sets].sort((a, b) => a.have / a.total - b.have / b.total)
  const facts: [string, string, string][] = [
    ['Data points checked', n(report.total), ''], ['Complete', `${report.completeness.toFixed(2)}%`, 'Mostly box-score numbers; see each part below'], ['Verified', n(report.verified), 'Copied from a source'], ['Calculated', n(report.calculated), 'Added up by ABO'],
    ['Estimated figures', n(report.estimated), 'Labeled wherever shown'], ['Missing', n(report.missing), 'Could exist, not found yet'], ['Not disclosed', n(report.notDisclosed), 'Private to the teams'], ['Do not apply', n(report.notApplicable), 'Such as steals before 1973–74'],
  ]
  return (
    <section className={panel} aria-labelledby="quality-h">
      <h2 id="quality-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Data quality</h2>
      <p className="mt-2 text-sm text-slate-300">Checked {when(report.at)}. Last successful data update: {report.lastSuccess ? when(report.lastSuccess) : 'none on record'}. {open.length ? `${open.length} open ${open.length === 1 ? 'issue' : 'issues'}.` : 'No open issues.'}</p>
      <dl className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">{facts.map(([k, v, note]) => <div key={k} className="rounded-xl bg-white/5 p-3"><dt className="text-xs text-slate-400">{k}</dt><dd className="mt-1 text-xl font-semibold tabular-nums md:text-2xl">{v}</dd>{note && <dd className="mt-0.5 text-xs text-slate-400">{note}</dd>}</div>)}</dl>

      <h3 className="mt-6 font-semibold">How complete each part is</h3>
      <ul className="mt-2 divide-y divide-white/10">
        {sets.map((s) => (
          <li key={s.id} className="py-3">
            <div className="flex items-baseline justify-between gap-3 text-sm"><a href={s.page} className="underline-offset-4 hover:underline">{s.label}</a><span className="shrink-0 font-semibold tabular-nums">{pct(s.have, s.total)}</span></div>
            <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[var(--team-accent)]" style={{ width: `${(100 * s.have) / s.total}%` }} /></div>
            <p className="mt-1 text-xs text-slate-400">{n(s.have)} of {n(s.total)}, {s.kind}{s.missing ? `. ${s.cause}.` : ''}</p>
            {s.examples.length > 0 && <details className="text-xs text-slate-300"><summary className="min-h-9 cursor-pointer py-2 underline underline-offset-4">{s.missing > s.examples.length ? 'Examples of what is missing' : 'What is missing'}</summary><ul className="list-disc space-y-0.5 pb-1 pl-5">{s.examples.map((e) => <li key={e}>{e}</li>)}</ul></details>}
          </li>
        ))}
      </ul>

      <h3 className="mt-6 font-semibold">Daily checks</h3>
      <ul className="mt-2 divide-y divide-white/10 text-sm">
        {[...open, ...checks.filter((c) => c.ok)].map((c) => (
          <li key={c.id} className="flex gap-3 py-2"><span className={`w-20 shrink-0 ${c.ok ? 'text-emerald-300' : c.level === 'error' ? 'text-rose-300' : 'text-amber-200'}`}>{c.ok ? 'Passed' : c.level === 'error' ? 'Problem' : 'Attention'}</span>
            <span className="min-w-0">{c.label}{c.of ? <span className="text-slate-400"> ({c.ok ? `${n(c.of)} checked` : `${n(c.problems)} of ${n(c.of)}`})</span> : null}{c.note && <span className="block text-xs text-slate-400">{c.note}</span>}{!c.ok && <span className="block break-words text-xs text-slate-300">{c.examples.join('; ')}</span>}</span></li>
        ))}
      </ul>

      <h3 className="mt-6 font-semibold">Source reliability</h3>
      <ul className="mt-2 space-y-1 text-sm text-slate-300">{report.sources.map((s) => <li key={s.feed}>{FEEDS[s.feed] ?? s.feed}: {s.ok} of {s.runs} recorded {s.runs === 1 ? 'update' : 'updates'} succeeded</li>)}<li>Failed imports on record: {report.failedImports}</li></ul>
    </section>
  )
}
