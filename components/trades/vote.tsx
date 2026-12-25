'use client'

import { useEffect, useState } from 'react'
import { LINE, PANEL } from '@/components/trades/parts'

type State = 'loading' | 'off' | 'on' | 'error'
type Answer = { connected?: boolean; totals?: Record<string, number> }
const read = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const write = (k: string, v: string | null) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k) } catch { /* no storage: the pick lasts for this visit */ } }
let visit: string | null = null
/** A random number for this browser, so a changed vote replaces the old one. It says nothing about the person. */
const voter = () => { const v = read('abo.voter') ?? visit ?? crypto.randomUUID(); visit = v; write('abo.voter', v); return v }

/** Visitors' picks. Totals come only from the voting database. Without it the pick stays on the device and no totals are shown. */
export function Vote({ id, question, options }: { id: string; question: string; options: { id: string; label: string }[] }) {
  const key = `abo.vote.${id}`, [mine, setMine] = useState<string | null>(null), [state, setState] = useState<State>('loading'), [totals, setTotals] = useState<Record<string, number>>({}), [busy, setBusy] = useState(false)
  const take = (a: Answer) => { if (a.connected && a.totals) { setTotals(a.totals); setState('on') } else setState('off') }
  useEffect(() => {
    setMine(read(key)); let gone = false
    fetch(`/api/votes?poll=${encodeURIComponent(id)}`).then(async (r) => { if (!r.ok) throw new Error(); const a = (await r.json()) as Answer; if (!gone) take(a) }).catch(() => { if (!gone) setState('error') })
    return () => { gone = true }
  }, [id, key])
  const pick = async (v: string) => {
    const old = mine, next = mine === v ? null : v; setMine(next); write(key, next)
    if (state === 'off') return
    setBusy(true)
    try { const r = await fetch('/api/votes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ poll: id, voter: voter(), choice: next }) }); if (!r.ok) throw new Error(); take((await r.json()) as Answer) } catch { setMine(old); write(key, old); setState('error') } finally { setBusy(false) }
  }
  const on = state === 'on', sum = options.reduce((t, o) => t + (totals[o.id] ?? 0), 0)
  return (
    <fieldset disabled={busy || state === 'loading'} className={`${PANEL} mt-5 px-3 pb-3 sm:px-4`}><legend className="float-left w-full pt-3 text-2xl font-bold leading-none">{question}</legend>
      <div className="clear-both flex flex-wrap gap-2 pt-3">{options.map((o) => { const n = totals[o.id] ?? 0; return <button key={o.id} type="button" aria-pressed={mine === o.id} onClick={() => pick(o.id)} className={`min-h-11 rounded border px-3.5 text-lg font-semibold ${mine === o.id ? 'border-[var(--team-accent)] bg-[var(--team-accent)] text-slate-950' : 'border-white/30 hover:border-white'}`}>{o.label}{on && sum > 0 && <span className="ml-2 font-medium tabular-nums opacity-80">{Math.round((100 * n) / sum)}%<span className="sr-only">, {n} {n === 1 ? 'vote' : 'votes'}</span></span>}</button> })}</div>
      <p aria-live="polite" className={`mt-3 border-t pt-2 text-base text-slate-400 ${LINE}`}>{on ? `${sum.toLocaleString('en-US')} ${sum === 1 ? 'vote' : 'votes'}. ${mine ? 'Tap your pick again to take it back.' : 'Pick one.'} One vote per device. This is not a scientific poll.` : state === 'error' ? 'Votes could not be reached. Try again in a minute.' : state === 'loading' ? 'Loading votes.' : `${mine ? 'Your pick is saved on this device.' : 'Pick one.'} Totals from all visitors will show once ABO’s voting database is connected.`}</p>
    </fieldset>
  )
}
