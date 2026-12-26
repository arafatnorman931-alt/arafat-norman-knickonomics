'use client'

import { useEffect, useRef, useState } from 'react'
import { SantaHat, useHat } from '@/components/holiday/hats'
import { franchiseAbbr, headshotUrl, initials, teamLogoUrl } from '@/lib/media'
import { teamTheme } from '@/lib/teams'

/**
 * Image that starts hidden over a fallback and is revealed only once it has really loaded.
 * If the request fails, stalls, or is blocked without firing an error event, the fallback stays.
 * Also catches images that finished (or broke) before React hydrated.
 */
function useImageState() {
  const ref = useRef<HTMLImageElement | null>(null)
  const [state, setState] = useState<'pending' | 'loaded' | 'failed'>('pending')
  useEffect(() => {
    const img = ref.current
    if (!img || !img.complete) return
    setState(img.naturalWidth > 0 ? 'loaded' : 'failed')
  }, [])
  return {
    ref,
    state,
    onLoad: () => setState('loaded'),
    onError: () => setState('failed'),
  }
}

/** NBA team logo; the team code in its colours shows until (unless) the logo loads. */
export function TeamLogo({ team, size = 28, className = '' }: { team: string; size?: number; className?: string }) {
  const img = useImageState()
  const url = teamLogoUrl(team)
  const abbr = franchiseAbbr(team) ?? team
  const t = teamTheme(abbr)
  const showImage = url && img.state !== 'failed'
  const fallback =
    size < 22 ? (
      <span className="block rounded-full" style={{ width: size * 0.7, height: size * 0.7, background: t.primary, border: `2px solid ${t.secondary}` }} />
    ) : (
      <span
        className="grid h-full w-full place-items-center rounded-full text-[10px] font-bold"
        style={{ background: t.primary, color: '#fff', border: `2px solid ${t.secondary}` }}
      >
        {abbr.slice(0, 3)}
      </span>
    )
  return (
    <span
      role="img"
      aria-label={`${abbr} logo`}
      title={abbr}
      className={`relative inline-grid shrink-0 place-items-center ${className}`}
      style={{ width: size, height: size }}
    >
      {img.state !== 'loaded' && fallback}
      {showImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={img.ref}
          src={url}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={img.onLoad}
          onError={img.onError}
          className="absolute inset-0 h-full w-full object-contain transition-opacity duration-300"
          style={{ opacity: img.state === 'loaded' ? 1 : 0 }}
        />
      )}
    </span>
  )
}

/**
 * Player headshot from the NBA CDN, cropped to a circle on a team-colour background.
 * Initials show without a verified NBA person ID, while loading, or if the image fails.
 */
type HeadshotProps = { id:string; name:string; team?:string; size?:number; nbaId?:number|null; className?:string }

export function PlayerHeadshot(props:HeadshotProps) {
  return <HeadshotAvatar key={headshotUrl(props.id,props.nbaId)??props.id} {...props}/>
}

function HeadshotAvatar({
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
  const img = useImageState()
  const url = headshotUrl(id, nbaId)
  const t = teamTheme(franchiseAbbr(team ?? '') ?? 'NYK')
  const showImage = url && img.state !== 'failed'
  const hat = useHat(url?.match(/(\d+)\.png$/)?.[1])
  const face = (
    <span
      role="img"
      aria-label={img.state === 'loaded' ? name : `${name} (${url&&img.state==='pending'?'photo loading':'no photo available'})`}
      className={`relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full font-semibold text-white ${hat ? '' : className}`}
      style={{ width: size, height: size, background: `linear-gradient(135deg, ${t.primary}, ${t.secondary})`, fontSize: Math.max(11, size * 0.34) }}
    >
      {img.state !== 'loaded' && <span style={{ textShadow: '0 1px 2px rgba(0,0,0,.6)' }}>{initials(name)}</span>}
      {showImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={img.ref}
          src={url}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={img.onLoad}
          onError={img.onError}
          className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-300"
          style={{ opacity: img.state === 'loaded' ? 1 : 0 }}
        />
      )}
    </span>
  )
  if (!hat) return face
  return <span className={`relative inline-grid shrink-0 ${className}`}>{face}{img.state === 'loaded' && <SantaHat head={hat} fit="xMidYMid slice" />}</span>
}
