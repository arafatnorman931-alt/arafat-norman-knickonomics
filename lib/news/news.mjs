// News rules. A post is one item from one source; a story merges posts about the same event.
//   Official  the league or a team said it. Only this can move a player to another team.
//   Reported  a named reporter or outlet said it.
//   Rumor     speculation, expectations or interest.
export const LABELS = ['Official', 'Reported', 'Rumor']
const OFFICIAL_HOST = /(^|\.)nba\.com$/
const rank = (l) => LABELS.indexOf(l)
const HOURS = 3_600_000

export function validatePost(p) {
  const err = []
  let url
  try { url = new URL(p.url) } catch { err.push('bad link') }
  if (url && url.protocol !== 'https:') err.push('link must be https')
  if (!p.title || !p.source || !p.id || !p.event) err.push('missing title, source, id or event')
  if (!/^\d{4}-\d{2}-\d{2}/.test(p.published ?? '') || !Number.isFinite(Date.parse(p.published))) err.push('missing publication time')
  if (!LABELS.includes(p.label)) err.push('unknown label')
  // Official must be provable from the link itself: nba.com, or an account checked in accounts.json.
  if (p.label === 'Official' && url && !OFFICIAL_HOST.test(url.hostname) && !p.officialAccount) err.push('official label needs an nba.com link or a verified team account')
  if (p.moves?.length && !p.moves.every((m) => m.playerId && m.to && m.from)) err.push('moves need player, from and to')
  return err
}

/** Same event ID, or the same kind of news about the same players and teams within three days. */
export function mergePosts(posts) {
  const stories = []
  for (const p of [...posts].sort((a, b) => Date.parse(a.published) - Date.parse(b.published))) {
    const err = validatePost(p)
    if (err.length) throw new Error(`${p.id}: ${err.join(', ')}`)
    const key = (x) => [x.kind, (x.players ?? []).map((q) => q.id).sort().join(), [...(x.teams ?? [])].sort().join()].join('|')
    const hit = stories.find((s) => s.event === p.event || ((p.players ?? []).length > 0 && s.key === key(p) && Date.parse(p.published) - Date.parse(s.posts.at(-1).published) <= 72 * HOURS))
    if (hit) hit.posts.push(p)
    else stories.push({ event: p.event, key: key(p), posts: [p] })
  }
  return stories.map(({ event, posts }) => {
    const best = Math.min(...posts.map((p) => rank(p.label)))
    const lead = posts.filter((p) => rank(p.label) === best).at(-1)
    const official = posts.find((p) => p.label === 'Official')
    return {
      event, kind: lead.kind, label: LABELS[best], title: lead.title, summary: lead.summary ?? '', published: posts.at(-1).published, first: posts[0],
      players: lead.players ?? [], teams: lead.teams ?? [],
      posts: [...posts].sort((a, b) => Date.parse(b.published) - Date.parse(a.published)),
      moves: official?.moves ?? [], effective: official?.published.slice(0, 10) ?? null,
      // Pay changes need confirmed terms as well as an official deal.
      payroll: official ? posts.flatMap((p) => (p.termsVerified ? p.payroll ?? [] : [])) : [],
    }
  }).sort((a, b) => Date.parse(b.published) - Date.parse(a.published))
}

/** Applies official moves newer than the roster snapshot. Reported trades change nothing. */
export function applyMoves(rows, stories, rosterDate) {
  const moves = new Map()
  for (const s of [...stories].reverse()) if (s.label === 'Official' && s.effective && s.effective > rosterDate) for (const m of s.moves) moves.set(String(m.playerId), m)
  return rows.map((r) => { const m = moves.get(String(r.nbaId)); return m ? { ...r, team: m.to, movedFrom: r.team } : r })
}
