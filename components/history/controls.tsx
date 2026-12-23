export const control = 'mt-1 block h-11 w-full min-w-0 rounded-lg border border-white/20 bg-slate-950 px-2 text-base'
export const submit = 'min-h-11 rounded-full bg-[var(--team-accent)] px-6 text-sm font-semibold text-slate-950 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white'
export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''
/** A page number that always exists, whatever the address bar says. */
export function pageOf(raw: string | string[] | undefined, total: number, size: number) {
  const pages = Math.max(1, Math.ceil(total / size))
  const n = Number(one(raw))
  return { pages, page: Number.isInteger(n) ? Math.min(Math.max(n, 1), pages) : 1 }
}
export function Pager({ base, params, page, pages }: { base: string; params: Record<string, string>; page: number; pages: number }) {
  if (pages < 2) return null
  const href = (n: number) => `${base}?${new URLSearchParams([...Object.entries(params).filter(([, v]) => v), ['page', String(n)]])}`
  const link = 'inline-flex min-h-11 items-center rounded-full border border-white/20 px-5 text-sm hover:border-[var(--team-accent)]'
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-3">
      {page > 1 ? <a rel="prev" href={href(page - 1)} className={link}>Previous</a> : <span />}
      <span className="text-sm tabular-nums text-slate-300">Page {page} of {pages.toLocaleString('en-US')}</span>
      {page < pages ? <a rel="next" href={href(page + 1)} className={link}>Next</a> : <span />}
    </nav>
  )
}
