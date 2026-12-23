// Completeness checks, vote shares and historical leaderboards for award voting.

import { AWARD_VOTES, type AwardVote, type Candidate } from '@/lib/awards/history'
import { voteShares } from '@/lib/awards/percentages'
import { AWARDS, type AwardId } from '@/lib/awards/types'

export type Completeness = {
  complete: boolean
  voters: number | null
  expectedPoints: number | null
  listedPoints: number
  firstPlaceVotes: number
  reason?: string
}

/**
 * A vote is complete when every candidate is listed: listed points = voters × points per ballot.
 * Voters = pointsMax ÷ first-place value, and the first-place votes must also add up to voters.
 */
export function completeness(vote: AwardVote): Completeness {
  const info = AWARDS.find((a) => a.id === vote.award)
  const listedPoints = vote.candidates.reduce((s, c) => s + c.points, 0)
  const firstPlaceVotes = vote.candidates.reduce((s, c) => s + c.first, 0)
  const ballot = vote.ballot ?? info?.ballot
  if (!ballot) return { complete: false, voters: null, expectedPoints: null, listedPoints, firstPlaceVotes, reason: 'No ranked ballot to check against' }
  const firstValue = ballot[0]
  const voters = vote.pointsMax / firstValue
  if (!Number.isInteger(voters)) return { complete: false, voters: null, expectedPoints: null, listedPoints, firstPlaceVotes, reason: 'Points maximum does not match the ballot' }
  const expectedPoints = voters * ballot.reduce((a, b) => a + b, 0)
  const complete = listedPoints === expectedPoints && firstPlaceVotes === voters
  return {
    complete,
    voters,
    expectedPoints,
    listedPoints,
    firstPlaceVotes,
    reason: complete ? undefined : `Listed points ${listedPoints} ≠ ${expectedPoints} expected, or first-place votes ${firstPlaceVotes} ≠ ${voters} voters`,
  }
}

export type ScoredCandidate = Candidate & {
  /** Hundredths of a percent of all points distributed; null when the record is incomplete. */
  shareHundredths: number | null
  /** Share of the maximum possible (points ÷ pointsMax), Basketball-Reference's "Share". */
  shareOfMax: number
  position: number
}

export type ScoredVote = Omit<AwardVote, 'candidates'> & {
  completeness: Completeness
  candidates: ScoredCandidate[]
  /** Winner's points minus runner-up's, as a share of pointsMax. */
  marginOfMax: number | null
  marginPoints: number | null
}

export function scoreVote(vote: AwardVote): ScoredVote {
  const comp = completeness(vote)
  const sorted = [...vote.candidates].sort((a, b) => b.points - a.points)
  const shares = voteShares(sorted.map((c) => c.points), comp.complete)
  const candidates = sorted.map((c, i) => ({
    ...c,
    shareHundredths: shares.hundredths[i],
    shareOfMax: c.points / vote.pointsMax,
    position: i + 1,
  }))
  const margin = candidates.length > 1 ? candidates[0].points - candidates[1].points : null
  return { ...vote, completeness: comp, candidates, marginPoints: margin, marginOfMax: margin === null ? null : margin / vote.pointsMax }
}

export function allScored(): ScoredVote[] {
  return AWARD_VOTES.map(scoreVote)
}

export type CareerRow = { id: string; name: string; wins: number; runnerUps: number; topThree: number; seasons: number; shareOfMaxSum: number }

/** Career leaderboards across the loaded seasons for one award. Ties at a rank count for that rank. */
export function careerLeaders(award: AwardId, votes: ScoredVote[] = allScored()): CareerRow[] {
  const map = new Map<string, CareerRow>()
  for (const v of votes.filter((x) => x.award === award)) {
    for (const c of v.candidates) {
      const r = map.get(c.id) ?? { id: c.id, name: c.name, wins: 0, runnerUps: 0, topThree: 0, seasons: 0, shareOfMaxSum: 0 }
      const rank = parseInt(c.rank, 10)
      if (rank === 1) r.wins++
      if (rank === 2) r.runnerUps++
      if (rank <= 3) r.topThree++
      r.seasons++
      r.shareOfMaxSum += c.shareOfMax
      map.set(c.id, r)
    }
  }
  return [...map.values()].sort((a, b) => b.wins - a.wins || b.shareOfMaxSum - a.shareOfMaxSum)
}

export function racesByMargin(award: AwardId, votes: ScoredVote[] = allScored()): ScoredVote[] {
  return votes.filter((v) => v.award === award && v.marginOfMax !== null).sort((a, b) => a.marginOfMax! - b.marginOfMax!)
}

export function seasonsLoaded(award: AwardId): string[] {
  return AWARD_VOTES.filter((v) => v.award === award).map((v) => v.season)
}
