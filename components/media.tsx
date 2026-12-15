'use client'

import { useEffect, useRef, useState } from 'react'
import { franchiseAbbr, headshotUrl, initials, teamLogoUrl } from '@/lib/media'
import { teamTheme } from '@/lib/teams'

/**
 * Marks an image as failed when it broke before React hydrated (its onError never reached us):
 * after mount, a complete image with no pixels is a failed load.
 */
function useBrokenImageCheck(setFailed: (v: boolean) => void) {
  const ref = useRef<HTMLImageElement | null>(null)
  useEffect(() => {
    const img = ref.current
    if (img && img.complete && img.naturalWidth === 0 && img.naturalHeight === 0) setFailed(true)
  }, [setFailed])
  return ref
}

/** NBA team logo; falls back to the team code in its colours if the image is unavailable. */
export function TeamLogo({ team, size = 28, className = '' }: { team: string; size?: number; className?: string }) {
  const [failed, setFailed] = useState(false)
  const ref = useBrokenImageCheck(setFailed)
  const url = teamLogoUrl(team)
  const abbr = franchiseAbbr(team) ?? team
  if (!url || failed) {
    const t = teamTheme(abbr)
    if (size < 22) {
      return (
        <span
          role="img"
          aria-label={abbr}
          title={abbr}
          className={`inline-block shrink-0 rounded-full ${className}`}
          style={{ width: size * 0.7, height: size * 0.7, background: t.primary, border: `2px solid ${t.secondary}` }}
        />
      )
    }
    return (
      <span
        aria-label={`${abbr} logo unavailable`}
        className={`inline-grid shrink-0 place-items-center rounded-full text-[10px] font-bold ${className}`}
        style={{ width: size, height: size, background: t.primary, color: '#fff', border: `2px solid ${t.secondary}` }}
      >
        {abbr.slice(0, 3)}
      </span>
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={url}
      alt={`${abbr} logo`}
      referrerPolicy="no-referrer"
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`shrink-0 object-contain ${className}`}
      style={{ width: size, height: size }}
    />
  )
}

/**
 * Player headshot from the NBA CDN, cropped to a circle on a team-colour background.
 * Without a verified NBA person ID (or if the image fails) it shows the player's initials.
 */
export function PlayerHeadshot({
  id,
  name,
  team,
  size = 44,
  nbaId,
  className = '',
}: {
  id: string
  name: string
  team?: string
  size?: number
  nbaId?: number | null
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const ref = useBrokenImageCheck(setFailed)
  const url = headshotUrl(id, nbaId)
  const t = teamTheme(franchiseAbbr(team ?? '') ?? 'NYK')
  const ring = { width: size, height: size, background: `linear-gradient(135deg, ${t.primary}, ${t.secondary})` }
  if (!url || failed) {
    return (
      <span
        role="img"
        aria-label={`${name} (no photo available)`}
        className={`inline-grid shrink-0 place-items-center overflow-hidden rounded-full font-semibold text-white ${className}`}
        style={{ ...ring, fontSize: Math.max(11, size * 0.34) }}
      >
        <span style={{ textShadow: '0 1px 2px rgba(0,0,0,.6)' }}>{initials(name)}</span>
      </span>
    )
  }
  return (
    <span className={`inline-block shrink-0 overflow-hidden rounded-full ${className}`} style={ring}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={ref}
        src={url}
        alt={name}
        referrerPolicy="no-referrer"
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover object-top"
      />
    </span>
  )
}
