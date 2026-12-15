// The Analytic Breakers: artwork manifest types and helpers.
// data/artwork/manifest.json holds every player's headline, verified facts (with sources), eras,
// Higgsfield prompts and generated asset paths. Only `verified: true` facts are ever shown.

import manifest from '@/data/artwork/manifest.json'

export type Fact = { text: string; verified: boolean; source?: { label: string; url: string }; note?: string }
export type Era = { id: string; label: string; season: string | null; team: string; kind: 'rookie' | 'prime' | 'mvp' | 'championship' | 'record'; jersey?: string }
export type BreakerPlayer = {
  id: string
  slug: string
  name: string
  headline: string
  headlineNote?: string
  nickname?: string
  team: string
  tier: 'featured' | 'legend' | 'star'
  facts: Fact[]
  jerseys: { number: string; source: { label: string; url: string }; note?: string }[]
  eras: Era[]
  prompts: { banner: string; mobile: string; animation?: string }
  assets: { banner: string | null; mobile: string | null; mambaAnimation?: string | null }
  status: string
}
export type Manifest = {
  version: number
  updated: string
  label: string
  generation: { provider: string; model: string; estimatedCreditsPerImage: number; approved: boolean; note: string }
  players: BreakerPlayer[]
}

export const ARTWORK = manifest as unknown as Manifest
export const BREAKERS = ARTWORK.players

export const verifiedFacts = (p: BreakerPlayer) => p.facts.filter((f) => f.verified && f.source)
export const pendingFacts = (p: BreakerPlayer) => p.facts.filter((f) => !f.verified)
export const breakerBySlug = (slug: string) => BREAKERS.find((p) => p.slug === slug)
