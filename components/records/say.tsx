'use client'
import Link from 'next/link'
import { pieces, type Mark } from '@/lib/records/links'
import { remember } from '@/lib/records/return'

/** Every link from a historical statement to its list. The faint line says it can be opened; it turns to ABO's color under a pointer. */
export const LINE = 'underline decoration-white/35 decoration-1 underline-offset-[0.22em] transition-colors hover:text-[var(--team-accent)] hover:decoration-[var(--team-accent)] hover:decoration-2 focus-visible:text-[var(--team-accent)]'
export function HistoryLink({ href, label, tab, className = LINE, children }: { href: string; /** What the way back is called. */ label: string; /** Which tab was open, to open it again. */ tab?: string; className?: string; children: React.ReactNode }) {
  return <Link prefetch={false} href={href} className={className} onClick={(e) => { const el = e.currentTarget.closest<HTMLElement>('[data-h]'); if (el) remember({ key: el.dataset.h!, top: el.getBoundingClientRect().top, label, tab: el.dataset.tab ?? tab }) }}>{children}</Link>
}
/** A sentence whose marked phrases open their own lists. */
export function Say({ text, marks, label }: { text: string; marks: Mark[]; label: string }) {
  return <>{pieces(text, marks).map((p, i) => (p.href ? <HistoryLink key={i} href={p.href} label={label}>{p.t}</HistoryLink> : <span key={i}>{p.t}</span>))}</>
}
