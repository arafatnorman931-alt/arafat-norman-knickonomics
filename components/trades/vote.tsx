'use client'

import { useEffect, useState } from 'react'
import { LINE, PANEL } from '@/components/trades/parts'

/** A visitor's own pick, kept in his browser. Shared totals need the voting database, so none are shown and none are made up. */
export function Vote({ id, question, options }: { id: string; question: string; options: { id: string; label: string }[] }) {
  const [mine, setMine] = useState<string | null>(null), key = `abo.vote.${id}`
  useEffect(() => { try { setMine(localStorage.getItem(key)) } catch { /* no storage: the pick lasts for this visit */ } }, [key])
  const pick = (v: string) => { const next = mine === v ? null : v; setMine(next); try { if (next) localStorage.setItem(key, next); else localStorage.removeItem(key) } catch { /* same */ } }
  return (
    <fieldset className={`${PANEL} mt-5 px-3 pb-3 sm:px-4`}><legend className="float-left w-full pt-3 text-2xl font-bold leading-none">{question}</legend>
      <div className="clear-both flex flex-wrap gap-2 pt-3">{options.map((o) => <button key={o.id} type="button" aria-pressed={mine === o.id} onClick={() => pick(o.id)} className={`min-h-11 rounded border px-3.5 text-lg font-semibold ${mine === o.id ? 'border-[var(--team-accent)] bg-[var(--team-accent)] text-slate-950' : 'border-white/30 hover:border-white'}`}>{o.label}</button>)}</div>
      <p aria-live="polite" className={`mt-3 border-t pt-2 text-base text-slate-400 ${LINE}`}>{mine ? 'Your pick is saved on this device.' : 'Pick one.'} Totals from all visitors will show once ABO’s voting database is connected.</p>
    </fieldset>
  )
}
