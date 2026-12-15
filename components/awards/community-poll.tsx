'use client'

import { useCallback, useEffect, useState } from 'react'
import { PlayerHeadshot } from '@/components/media'
import { RankingBadge } from '@/components/awards/ranking-badge'
import { fmtHundredths, pollShares } from '@/lib/awards/percentages'
import {
  castVote, communityConfigured, consumeAuthRedirect, fetchMyVote, fetchPolls, fetchResults, sendMagicLink, signOut, validSession,
  type Poll, type PollOption, type Session,
} from '@/lib/community'

const REFRESH_MS = 15_000

/** Fan voting backed by Supabase. Shows real, shared results only; nothing is simulated. */
export function CommunityPolls() {
  const [polls, setPolls] = useState<Poll[]>([])
  const [options, setOptions] = useState<PollOption[]>([])
  const [results, setResults] = useState<Record<string, Record<string, number>>>({})
  const [mine, setMine] = useState<Record<string, string | null>>({})
  const [session, setSession] = useState<Session | null>(null)
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [updated, setUpdated] = useState<Date | null>(null)

  const refresh = useCallback(async (s: Session | null) => {
    try {
      const { polls: p, options: o } = await fetchPolls()
      setPolls(p)
      setOptions(o)
      const res = await Promise.all(p.map(async (poll) => [poll.id, await fetchResults(poll.id)] as const))
      setResults(Object.fromEntries(res))
      if (s) setMine(Object.fromEntries(await Promise.all(p.map(async (poll) => [poll.id, await fetchMyVote(poll.id, s)] as const))))
      setUpdated(new Date())
      setError(null)
    } catch (e) {
      setError(`Could not reach the voting database (${(e as Error).message}).`)
    }
  }, [])

  useEffect(() => {
    if (!communityConfigured) return
    let alive = true
    ;(async () => {
      const s = (await consumeAuthRedirect().catch(() => null)) ?? (await validSession())
      if (!alive) return
      setSession(s)
      await refresh(s)
    })()
    const t = setInterval(() => validSession().then((s) => refresh(s)), REFRESH_MS)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [refresh])

  if (!communityConfigured) {
    return (
      <div className="rounded-xl border border-white/15 bg-white/5 p-4 text-sm text-slate-300">
        <p className="font-semibold text-white">Fan voting is not switched on yet.</p>
        <p className="mt-1">It needs a Supabase project (see <code>supabase/migrations</code> and the README). No votes are shown until real votes exist.</p>
      </div>
    )
  }

  const vote = async (pollId: string, optionId: string) => {
    const s = await validSession()
    if (!s) return setStatus('Sign in first so each person gets one vote.')
    try {
      await castVote(pollId, optionId, s)
      setMine((m) => ({ ...m, [pollId]: optionId }))
      setStatus('Vote saved. You can change it while the poll is open.')
      await refresh(s)
    } catch (e) {
      setStatus(`Vote not saved: ${(e as Error).message}`)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        {session ? (
          <>
            <span className="text-slate-300">Signed in as {session.user.email ?? 'voter'}</span>
            <button type="button" className="min-h-10 rounded-full border border-white/20 px-3" onClick={() => { signOut(); setSession(null); setMine({}) }}>Sign out</button>
          </>
        ) : (
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={async (e) => {
              e.preventDefault()
              try {
                await sendMagicLink(email, window.location.href.split('#')[0])
                setStatus('Check your email for a sign-in link.')
              } catch (err) {
                setStatus(`Could not send the link: ${(err as Error).message}`)
              }
            }}
          >
            <label htmlFor="vote-email" className="text-slate-300">Sign in to vote (one vote per person):</label>
            <input id="vote-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="h-10 rounded-lg border border-white/20 bg-slate-950 px-3 text-base" />
            <button type="submit" className="min-h-10 rounded-full border border-white/20 px-4 hover:border-[var(--team-accent)]">Email me a link</button>
          </form>
        )}
      </div>
      {status && <p role="status" className="text-sm text-sky-200">{status}</p>}
      {error && <p role="alert" className="text-sm text-amber-200">{error}</p>}
      {polls.length === 0 && !error && <p className="text-sm text-slate-400">No polls yet.</p>}
      {polls.map((poll) => {
        const opts = options.filter((o) => o.poll_id === poll.id)
        const counts = opts.map((o) => results[poll.id]?.[o.option_id] ?? 0)
        const shares = pollShares(counts)
        const total = counts.reduce((a, b) => a + b, 0)
        return (
          <section key={poll.id} className="rounded-xl border border-white/10 bg-white/5 p-4" aria-labelledby={`poll-${poll.id}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 id={`poll-${poll.id}`} className="font-semibold">{poll.title}</h3>
              <span className="flex items-center gap-2">
                <RankingBadge kind="community" />
                <span className="text-xs text-slate-400">{poll.status === 'open' ? 'Open' : 'Closed'} · {total} vote{total === 1 ? '' : 's'}</span>
              </span>
            </div>
            <ul className="mt-3 space-y-2">
              {opts.map((o, i) => (
                <li key={o.option_id}>
                  <button
                    type="button"
                    disabled={poll.status !== 'open'}
                    onClick={() => vote(poll.id, o.option_id)}
                    aria-pressed={mine[poll.id] === o.option_id}
                    className={`relative flex min-h-12 w-full items-center gap-3 overflow-hidden rounded-lg border px-3 text-left text-sm ${mine[poll.id] === o.option_id ? 'border-[var(--team-accent)]' : 'border-white/15'} disabled:cursor-default`}
                  >
                    <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-white/10" style={{ width: shares[i] === null ? 0 : `${shares[i]! / 100}%` }} />
                    <span className="relative flex flex-1 items-center gap-2">
                      {o.player_id && <PlayerHeadshot id={o.player_id} name={o.label} team={o.team ?? undefined} size={28} />}
                      {o.label}
                      {mine[poll.id] === o.option_id && <span className="text-[11px] text-emerald-300">Your vote</span>}
                    </span>
                    <span className="relative tabular-nums">{fmtHundredths(shares[i])} <span className="text-xs text-slate-400">({counts[i]})</span></span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-slate-400">
              Fan votes only — not official. Percentages are this poll&apos;s votes and always total 100.00% (largest-remainder rounding).
              {updated && ` Refreshed ${updated.toLocaleTimeString()} (every 15 s).`}
            </p>
          </section>
        )
      })}
    </div>
  )
}
