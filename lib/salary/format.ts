// Shared by server and client pages.
export const panel = 'rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6'
export const mil = (n: number) => { const a = Math.abs(n); return a >= 1e9 ? `$${(a / 1e9).toFixed(2)}B` : a >= 1e6 ? `$${(a / 1e6).toFixed(1)}M` : `$${Math.round(a / 1e3)}K` }
export const signed = (n: number) => `${n < 0 ? '−' : '+'}${mil(n)}`
export const pct = (n: number, d = 1) => `${n < 0 ? '−' : ''}${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}%`
