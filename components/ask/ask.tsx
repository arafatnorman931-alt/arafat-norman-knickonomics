'use client'
import { ArrowRight, Mic, RotateCcw, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { BlockView } from '@/components/ask/blocks'
import { HistoryLink, Say } from '@/components/records/say'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { useQuickSearch } from '@/components/quick-search'
import { Tabs, panel } from '@/components/salary/parts'
import type { Answer } from '@/lib/ask/types'

type Turn = { q: string; a: Answer | null; error?: string }
type Mode = 'ask' | 'quick'
const RECENT = 'abo-ask-recent', TALK = 'abo-ask-talk'
const read = <T,>(s: () => Storage, k: string, or: T): T => { try { return (JSON.parse(s().getItem(k) ?? 'null') as T) ?? or } catch { return or } }
const save = (s: () => Storage, k: string, v: unknown) => { try { if (v === null) s().removeItem(k); else s().setItem(k, JSON.stringify(v)) } catch { /* storage is off */ } }
const local = () => window.localStorage, session = () => window.sessionStorage
export const IDEAS = ['Which championship team had the lowest payroll?', 'Compare prime Kobe Bryant and prime Michael Jordan', 'Who averaged 25 points while earning less than $10 million?', 'Build the best NBA roster with $150 million', 'What would Michael Jordan’s salary equal today?', 'Which team wasted the most money on contracts?', 'MVP race', 'What makes Kevin Garnett unique?']
type Speech = { lang: string; interimResults: boolean; onresult: ((e: { results: { 0: { transcript: string } }[] }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null; start: () => void }
const TAG: Record<Answer['tag'], string> = { Reported: 'border-sky-300/40 text-sky-200', Estimated: 'border-violet-300/40 text-violet-200', Hypothetical: 'border-amber-300/40 text-amber-200', 'Not on file': 'border-white/25 text-slate-300' }
const when = (iso: string) => (iso.length === 10 ? new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' }) : new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }))

export function Ask() {
  const [mode, setMode] = useState<Mode>('ask'), [q, setQ] = useState(''), [talk, setTalk] = useState<Turn[]>([]), [recent, setRecent] = useState<string[]>([]), [busy, setBusy] = useState(false), [voice, setVoice] = useState<'no' | 'yes' | 'on'>('no'), [focus, setFocus] = useState(false), [active, setActive] = useState(-1)
  const end = useRef<HTMLLIElement>(null), started = useRef(false), input = useRef<HTMLInputElement>(null)
  const { results, load, failed, waiting } = useQuickSearch(q)
  const send = useCallback(async (question: string, before: Turn[]) => {
    const text = question.trim(); if (!text) return
    setQ(''); setFocus(false); setBusy(true); setMode('ask')
    const context = [...before].reverse().find((t) => t.a?.context)?.a?.context ?? null
    setTalk([...before, { q: text, a: null }])
    setRecent((r) => { const n = [text, ...r.filter((x) => x.toLowerCase() !== text.toLowerCase())].slice(0, 12); save(local, RECENT, n); return n })
    window.history.replaceState(null, '', `${window.location.pathname}?q=${encodeURIComponent(text)}`)
    let turn: Turn
    try { const r = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: text, context }) }); const j = await r.json(); turn = r.ok ? { q: text, a: j as Answer } : { q: text, a: null, error: j.error ?? 'Something went wrong. Try again.' } } catch { turn = { q: text, a: null, error: 'I could not reach the site. Check your connection and try again.' } }
    const next = [...before, turn].slice(-12)
    setTalk(next); save(session, TALK, next); setBusy(false)
    requestAnimationFrame(() => end.current?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }))
  }, [])
  useEffect(() => {
    if (started.current) return
    started.current = true
    setRecent(read(local, RECENT, [] as string[]))
    if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) setVoice('yes')
    const asked = new URLSearchParams(window.location.search).get('q')?.trim(), old = read(session, TALK, [] as Turn[])
    if (asked && old.at(-1)?.q !== asked) void send(asked, old); else setTalk(old)
  }, [send])
  const speak = () => {
    const W = window as unknown as Record<string, new () => Speech>, S = W.SpeechRecognition ?? W.webkitSpeechRecognition; if (!S) return
    const s = new S(); s.lang = 'en-US'; s.interimResults = false; s.onresult = (e) => { setQ(e.results[0][0].transcript); input.current?.focus() }; s.onend = () => setVoice('yes'); s.onerror = () => setVoice('yes'); setVoice('on'); s.start()
  }
  const fresh = () => { setTalk([]); save(session, TALK, null); window.history.replaceState(null, '', window.location.pathname); input.current?.focus() }
  const hints = mode === 'ask' && q.trim() ? [...recent.filter((r) => r.toLowerCase().includes(q.toLowerCase())).slice(0, 2).map((r) => ({ kind: 'recent' as const, text: r })), ...IDEAS.filter((i) => i.toLowerCase().includes(q.toLowerCase())).slice(0, 2).map((r) => ({ kind: 'idea' as const, text: r })), ...results.filter((r) => r.kind !== 'Page' || q.trim().length > 2).slice(0, 5).map((r) => ({ kind: 'result' as const, text: r.title, r }))] : []
  const open = focus && hints.length > 0
  useEffect(() => setActive(-1), [q])
  const take = (h: (typeof hints)[number]) => { if (h.kind === 'result' && h.r.kind === 'Page') window.location.href = h.r.href; else void send(h.text, talk) }
  const list = <ul className="divide-y divide-white/10">{results.map((r) => <li key={r.kind + r.href}><Link href={r.href} className="flex min-h-14 items-center gap-3 py-2 hover:bg-white/5">{r.playerId ? <PlayerHeadshot id={r.playerId} name={r.title} team={r.team} size={40} /> : null}<span className="min-w-0 flex-1"><span className="block font-medium">{r.title}</span><span className="block text-xs text-slate-400">{r.subtitle}</span></span><span className="text-xs text-slate-400">{r.kind}</span></Link></li>)}</ul>
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <Tabs tabs={[['ask', 'Ask ABO'], ['quick', 'Quick Search']] as [Mode, string][]} value={mode} onChange={setMode} label="Search mode" />
      {talk.length > 0 && mode === 'ask' && <ol className="grid grid-cols-[minmax(0,1fr)] gap-6" aria-label="Conversation">{talk.map((t, i) => <li key={i} ref={i === talk.length - 1 ? end : undefined} className="scroll-mt-20"><p className="mb-3 ml-auto w-fit max-w-[85%] rounded-2xl bg-white/15 px-4 py-2">{t.q}</p>
        {t.a ? <Reply a={t.a} at={i} ask={(x) => void send(x, talk)} last={i === talk.length - 1 && !busy} /> : t.error ? <p role="alert" className="rounded-xl border border-rose-300/40 p-4 text-sm">{t.error} <button type="button" className="min-h-9 underline underline-offset-4" onClick={() => void send(t.q, talk.slice(0, i))}>Try again</button></p> : <div role="status" className={panel}><span className="sr-only">Working on it</span><span className="block h-5 w-2/3 animate-pulse rounded bg-white/15 motion-reduce:animate-none" /><span className="mt-3 block h-4 w-full animate-pulse rounded bg-white/10 motion-reduce:animate-none" /><span className="mt-2 block h-32 w-full animate-pulse rounded bg-white/5 motion-reduce:animate-none" /></div>}</li>)}</ol>}
      <form onSubmit={(e) => { e.preventDefault(); if (open && active >= 0) take(hints[active]); else if (mode === 'ask' && !busy) void send(q, talk) }} className="relative">
        <label htmlFor="ask-q" className="sr-only">Ask anything about basketball</label>
        <div className="flex gap-2"><input ref={input} id="ask-q" value={q} maxLength={300} onChange={(e) => { setQ(e.target.value); setFocus(true); load() }} onFocus={() => { setFocus(true); load() }} onBlur={() => setTimeout(() => setFocus(false), 150)} onKeyDown={(e) => { if (e.key === 'Escape') setFocus(false); if (open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); setActive((i) => (e.key === 'ArrowDown' ? (i + 1) % hints.length : i <= 0 ? hints.length - 1 : i - 1)) } }} role="combobox" aria-expanded={open} aria-controls="ask-hints" aria-autocomplete="list" aria-activedescendant={open && active >= 0 ? `ask-hint-${active}` : undefined} autoComplete="off" placeholder={mode === 'quick' ? 'Player, team or page' : talk.length ? 'Ask a follow-up…' : 'Ask anything about basketball…'} className="h-12 min-w-0 flex-1 rounded-xl border border-white/25 bg-slate-950 px-4 text-base" />
          {voice !== 'no' && <button type="button" onClick={speak} aria-label={voice === 'on' ? 'Listening' : 'Ask by voice'} aria-pressed={voice === 'on'} className={`grid size-12 shrink-0 place-items-center rounded-xl border border-white/25 ${voice === 'on' ? 'bg-rose-500/30' : 'hover:bg-white/10'}`}><Mic aria-hidden="true" className="size-5" /></button>}
          {mode === 'ask' && <button type="submit" disabled={busy || !q.trim()} aria-label="Ask" className="grid size-12 shrink-0 place-items-center rounded-xl bg-[var(--team-accent)] text-slate-950 disabled:opacity-40"><ArrowRight aria-hidden="true" className="size-5" /></button>}</div>
        {open && <ul id="ask-hints" role="listbox" aria-label="Suggestions" className="absolute inset-x-0 top-14 z-30 max-h-80 overflow-y-auto rounded-xl border border-white/15 bg-slate-950 p-1 shadow-2xl">{hints.map((h, i) => <li key={h.kind + h.text} id={`ask-hint-${i}`} role="option" aria-selected={i === active}><button type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => take(h)} className={`flex min-h-12 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm ${i === active ? 'bg-white/15' : 'hover:bg-white/5'}`}>{h.kind === 'result' && h.r.playerId ? <PlayerHeadshot id={h.r.playerId} name={h.r.title} team={h.r.team} size={32} /> : h.kind === 'result' && h.r.kind === 'Team' ? <TeamLogo team={h.r.href.slice(-3)} size={28} /> : null}<span className="min-w-0 flex-1">{h.text}</span><span className="text-xs text-slate-400">{h.kind === 'recent' ? 'Recent' : h.kind === 'idea' ? 'Try' : h.r.kind}</span></button></li>)}</ul>}
      </form>
      {mode === 'quick' && <section className={panel} aria-label="Quick results">{!q.trim() ? <p className="text-sm text-slate-300">Type a player, nickname, team, season or page to go straight there.</p> : waiting ? <p role="status" className="text-sm text-slate-400">Loading players…</p> : failed ? <p role="status" className="text-sm text-amber-200">Players could not load. <button type="button" onClick={load} className="min-h-9 underline underline-offset-4">Try again</button></p> : results.length ? list : <p role="status" className="text-sm text-slate-300">Nothing matches. Check the spelling, or switch to Ask ABO.</p>}</section>}
      {mode === 'ask' && talk.length > 0 && <button type="button" onClick={fresh} className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg border border-white/20 px-4 text-sm hover:bg-white/5"><RotateCcw aria-hidden="true" className="size-4" />New conversation</button>}
      {mode === 'ask' && talk.length === 0 && <section aria-labelledby="ideas-h"><h2 id="ideas-h" className="font-semibold">Questions to try</h2><ul className="mt-3 grid gap-2 md:grid-cols-2">{IDEAS.map((x) => <li key={x}><button type="button" onClick={() => void send(x, [])} className="min-h-12 w-full rounded-xl border border-white/15 bg-slate-950/70 px-4 py-3 text-left text-sm hover:border-white/50">{x}</button></li>)}</ul></section>}
      {mode === 'ask' && recent.length > 0 && <section aria-labelledby="recent-h"><div className="flex items-center justify-between"><h2 id="recent-h" className="font-semibold">Recent questions</h2><button type="button" onClick={() => { setRecent([]); save(local, RECENT, null) }} className="inline-flex min-h-11 items-center gap-2 text-sm text-slate-300 hover:text-white"><Trash2 aria-hidden="true" className="size-4" />Clear</button></div><ul className="flex flex-wrap gap-2">{recent.slice(0, 8).map((r) => <li key={r} className="max-w-full"><button type="button" onClick={() => void send(r, talk)} className="min-h-11 max-w-full rounded-full border border-white/15 px-4 py-2 text-left text-sm hover:border-white/50">{r}</button></li>)}</ul></section>}
      <p className="text-xs text-slate-400">Answers are calculated from this site’s data, not written by an AI. When something is not on file, Ask ABO says so. <a className="underline" href="/methodology#ask">How it works</a>.</p>
    </div>
  )
}
function Reply({ a, at, ask, last }: { a: Answer; at: number; ask: (q: string) => void; last: boolean }) {
  return <article data-h={`ask_${at}`} className={`${panel} grid grid-cols-[minmax(0,1fr)] gap-5`}>
    <div><h2 className="text-balance text-xl font-bold md:text-2xl" style={{ color: 'var(--team-accent)' }}>{a.proof ? <HistoryLink href={a.proof.href} label={a.title}>{a.title}</HistoryLink> : a.title}</h2>{a.read && <p className="mt-1 text-xs text-amber-200">{a.read}</p>}<p className="mt-2 text-pretty text-slate-100"><Say text={a.text} marks={a.marks ?? []} label={a.title} /></p><p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-400"><span className={`rounded-full border px-2 py-0.5 ${TAG[a.tag]}`}>{a.tag}</span>{a.asOf && <span>Data as of {when(a.asOf)}</span>}</p></div>
    {a.blocks.map((b, i) => <BlockView key={i} b={b} label={a.title} />)}
    {a.proof && <p><HistoryLink href={a.proof.href} label={a.title} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--team-accent)] px-5 text-sm font-semibold text-slate-950 hover:brightness-110">Full list: {a.proof.label}<ArrowRight aria-hidden="true" className="size-4 shrink-0" /></HistoryLink></p>}
    {a.links.length > 0 && <p className="flex flex-wrap gap-2">{a.links.map((l) => <Link key={l.href + l.label} href={l.href} className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-4 text-sm hover:border-white/60">{l.label}</Link>)}</p>}
    {(a.coverage || a.sources.length > 0) && <p className="border-t border-white/10 pt-3 text-xs text-slate-400">{a.coverage}{a.sources.length > 0 && <> Sources: {[...new Map(a.sources.map((s) => [s.href, s])).values()].map((s, i) => <span key={s.href}>{i ? ', ' : ''}<a className="underline" href={s.href} {...(s.href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}>{s.label}</a></span>)}.</>}</p>}
    {last && a.next.length > 0 && <div><p className="text-sm font-semibold">Ask next</p><ul className="mt-2 flex flex-wrap gap-2">{a.next.map((n) => <li key={n}><button type="button" onClick={() => ask(n)} className="min-h-11 rounded-full border border-[var(--team-accent)] px-4 py-2 text-left text-sm hover:bg-white/10">{n}</button></li>)}</ul></div>}
  </article>
}
