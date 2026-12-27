// One way to link any historical statement to its list. Pure, so server, browser and tests share it.
// A statement never names a page by hand: it names a list (a Record Books board id), and who to find on it.
export type Mark = [phrase: string, href: string]
export type To = {
  board: string; /** 0 regular season, 1 playoffs, 2 Finals, 3 everything. */ games?: number; team?: string; pos?: string; /** Player ID, or a team code on team lists. */ focus?: string
  /** The game, for lists of games. */ on?: string; /** The season's end year, for lists of seasons. */ y?: number; season?: number; /** '1990s' */ decade?: string
  /** 'above' opens at the top and marks where he is; 'led' opens who has led the list. */ part?: 'above' | 'led'; sort?: string
}
const GAMES = ['', 'playoffs', 'finals', 'all']
export function listHref(t: To): string {
  const q = new URLSearchParams({ board: t.board })
  for (const [k, v] of [['games', t.games === undefined ? '' : GAMES[t.games]], ['team', t.team], ['pos', t.pos], ['season', t.season], ['decade', t.decade], ['focus', t.focus], ['on', t.on], ['y', t.y], ['part', t.part], ['sort', t.sort]] as const) if (v) q.set(k, String(v))
  return `/record-books?${q}${t.part === 'led' ? '#led' : ''}`
}
export const profileHref = (id: string) => `/player/${id}#history`

/** Statistics a list of games can ask for, in the order they are said. */
export const FEAT_KEYS = ['pts', 'trb', 'ast', 'stl', 'blk', 'tp', 'ft'] as const
export type FeatKey = (typeof FEAT_KEYS)[number]
export type Feat = { min: Partial<Record<FeatKey, number>>; kind: '' | 'td' | 'qd' | 'perfect'; rookie: boolean }
/** { pts: 40, trb: 10 } → feat-pts40-trb10. `who` lists the players instead of the games. */
export const featId = (min: Record<string, number>, o: { who?: boolean; kind?: Feat['kind']; rookie?: boolean } = {}) => [o.who ? 'who' : 'feat', ...(o.kind ? [o.kind] : []), ...FEAT_KEYS.filter((k) => min[k]).map((k) => k + min[k]), ...(o.rookie ? ['rookie'] : [])].join('-')
export function parseFeat(id: string): (Feat & { who: boolean }) | null {
  const [head, ...parts] = id.split('-'); if ((head !== 'feat' && head !== 'who') || !parts.length) return null
  const f: Feat & { who: boolean } = { min: {}, kind: '', rookie: false, who: head === 'who' }
  for (const p of parts) {
    if (p === 'td' || p === 'qd' || p === 'perfect') f.kind = p
    else if (p === 'rookie') f.rookie = true
    else { const m = /^(pts|trb|ast|stl|blk|tp|ft)(\d{1,3})$/.exec(p); if (!m || f.min[m[1] as FeatKey]) return null; f.min[m[1] as FeatKey] = Number(m[2]) }
  }
  return f.kind || Object.keys(f.min).length ? f : null
}
/** { pts: 30000, ast: 5000 } → with-pts30000-ast5000 */
export const clubId = (needs: Record<string, number | undefined>) => ['with', ...Object.entries(needs).filter(([, n]) => n).map(([k, n]) => k + n)].join('-')

/** Cuts a sentence into plain and linked pieces. Each phrase is linked once, longest first, and never inside another. */
export function pieces(text: string, marks: Mark[] = []): { t: string; href?: string }[] {
  const at: { i: number; n: number; href: string }[] = []
  for (const [phrase, href] of [...marks].sort((a, b) => b[0].length - a[0].length)) {
    for (let i = phrase ? text.indexOf(phrase) : -1; i >= 0; i = text.indexOf(phrase, i + 1)) {
      const whole = !/[\p{L}\d]/u.test(text[i - 1] ?? ' ') && !/[\p{L}\d]/u.test(text[i + phrase.length] ?? ' ') && !(/\d$/.test(phrase) && /^[,.]\d/.test(text.slice(i + phrase.length)))
      if (whole && !at.some((x) => i < x.i + x.n && x.i < i + phrase.length)) { at.push({ i, n: phrase.length, href }); break }
    }
  }
  const out: { t: string; href?: string }[] = []; let p = 0
  for (const x of at.sort((a, b) => a.i - b.i)) { if (x.i > p) out.push({ t: text.slice(p, x.i) }); out.push({ t: text.slice(x.i, x.i + x.n), href: x.href }); p = x.i + x.n }
  if (p < text.length || !out.length) out.push({ t: text.slice(p) })
  return out
}
