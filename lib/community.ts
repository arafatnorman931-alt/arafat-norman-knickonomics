// Supabase community voting over plain HTTPS (no client library needed).
// Configure with NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY; without them the
// widget says voting is not configured and shows no numbers. Votes are never generated.

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''
export const communityConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)

const SESSION_KEY = 'champonomics.supabase.session'

export type Session = { access_token: string; refresh_token: string; expires_at: number; user: { id: string; email?: string } }
export type Poll = { id: string; title: string; award: string; season: string; status: 'open' | 'closed'; closed_at: string | null }
export type PollOption = { poll_id: string; option_id: string; label: string; player_id: string | null; team: string | null }

function headers(token?: string): Record<string, string> {
  return { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token ?? SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' }
}

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 200)}`)
  return res.status === 204 ? (undefined as T) : res.json()
}

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? (JSON.parse(raw) as Session) : null
  } catch {
    return null
  }
}

function saveSession(s: Session | null) {
  try {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s))
    else localStorage.removeItem(SESSION_KEY)
  } catch {
    /* storage unavailable: session lasts for this page only */
  }
}

/** Reads the tokens Supabase puts in the URL hash after a magic-link sign-in. */
export async function consumeAuthRedirect(): Promise<Session | null> {
  if (typeof window === 'undefined' || !window.location.hash.includes('access_token')) return null
  const p = new URLSearchParams(window.location.hash.slice(1))
  const access_token = p.get('access_token')!
  const user = await json<{ id: string; email?: string }>(await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: headers(access_token) }))
  const s: Session = { access_token, refresh_token: p.get('refresh_token') ?? '', expires_at: Date.now() / 1000 + Number(p.get('expires_in') ?? 3600), user }
  saveSession(s)
  history.replaceState(null, '', window.location.pathname + window.location.search)
  return s
}

export async function validSession(): Promise<Session | null> {
  const s = loadSession()
  if (!s) return null
  if (s.expires_at - 60 > Date.now() / 1000) return s
  try {
    const r = await json<{ access_token: string; refresh_token: string; expires_in: number; user: Session['user'] }>(
      await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', headers: headers(), body: JSON.stringify({ refresh_token: s.refresh_token }) }),
    )
    const next = { access_token: r.access_token, refresh_token: r.refresh_token, expires_at: Date.now() / 1000 + r.expires_in, user: r.user }
    saveSession(next)
    return next
  } catch {
    saveSession(null)
    return null
  }
}

export async function sendMagicLink(email: string, redirectTo: string): Promise<void> {
  await json(await fetch(`${SUPABASE_URL}/auth/v1/otp?redirect_to=${encodeURIComponent(redirectTo)}`, { method: 'POST', headers: headers(), body: JSON.stringify({ email, create_user: true }) }))
}

export function signOut() {
  saveSession(null)
}

export async function fetchPolls(): Promise<{ polls: Poll[]; options: PollOption[] }> {
  const [polls, options] = await Promise.all([
    fetch(`${SUPABASE_URL}/rest/v1/polls?select=*&order=created_at.desc`, { headers: headers() }).then((r) => json<Poll[]>(r)),
    fetch(`${SUPABASE_URL}/rest/v1/poll_options?select=*`, { headers: headers() }).then((r) => json<PollOption[]>(r)),
  ])
  return { polls, options }
}

export async function fetchResults(pollId: string): Promise<Record<string, number>> {
  const rows = await json<{ option_id: string; votes: number }[]>(
    await fetch(`${SUPABASE_URL}/rest/v1/rpc/poll_results`, { method: 'POST', headers: headers(), body: JSON.stringify({ p_poll: pollId }) }),
  )
  return Object.fromEntries(rows.map((r) => [r.option_id, Number(r.votes)]))
}

export async function fetchMyVote(pollId: string, s: Session): Promise<string | null> {
  const rows = await json<{ option_id: string }[]>(
    await fetch(`${SUPABASE_URL}/rest/v1/votes?select=option_id&poll_id=eq.${encodeURIComponent(pollId)}&user_id=eq.${s.user.id}`, { headers: headers(s.access_token) }),
  )
  return rows[0]?.option_id ?? null
}

/** Casts or changes the signed-in user's vote (one row per user per poll, enforced by the database). */
export async function castVote(pollId: string, optionId: string, s: Session): Promise<void> {
  await json(
    await fetch(`${SUPABASE_URL}/rest/v1/votes?on_conflict=poll_id,user_id`, {
      method: 'POST',
      headers: { ...headers(s.access_token), Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ poll_id: pollId, user_id: s.user.id, option_id: optionId }),
    }),
  )
}
