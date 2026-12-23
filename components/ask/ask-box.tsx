'use client'
import { ArrowRight } from 'lucide-react'
import { useState } from 'react'

/** Works before scripts load too: it is a plain form that opens /ask. */
export function AskBox({ className = '' }: { className?: string }) {
  const [q, setQ] = useState('')
  return (
    <section aria-labelledby="askbox-h" className={`rounded-2xl border border-[var(--team-accent)] bg-gradient-to-br from-slate-900 to-slate-950 p-6 md:p-8 ${className}`}>
      <h2 id="askbox-h" className="text-3xl font-bold tracking-tight md:text-4xl">Ask ABO</h2><p className="mt-1 text-slate-300">Discover basketball beyond the numbers.</p>
      <form action="/ask" className="mt-4 flex gap-2"><label htmlFor="askbox" className="sr-only">Ask anything about basketball</label><input id="askbox" name="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask anything about basketball…" autoComplete="off" maxLength={300} required className="h-12 min-w-0 flex-1 rounded-xl border border-white/20 bg-slate-950 px-4 text-base" /><button type="submit" aria-label="Ask" className="grid size-12 shrink-0 place-items-center rounded-xl bg-[var(--team-accent)] text-slate-950"><ArrowRight aria-hidden="true" className="size-5" /></button></form>
    </section>
  )
}
