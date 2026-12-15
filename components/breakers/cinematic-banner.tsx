'use client'

import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { publishableArtwork, verifiedFacts, type BreakerPlayer, type Era } from '@/lib/artwork'
import { franchiseAbbr } from '@/lib/media'
import { teamTheme } from '@/lib/teams'

// Two gradient masks intersected: soft fade on all four edges, no visible border.
const FEATHER_MASK = 'linear-gradient(to bottom, transparent, #000 3%, #000 90%, transparent), linear-gradient(to right, transparent, #000 5%, #000 95%, transparent)'
const FEATHER = { maskImage: FEATHER_MASK, WebkitMaskImage: FEATHER_MASK, maskComposite: 'intersect', WebkitMaskComposite: 'source-in' } as const

/**
 * A player's cinematic banner: 21:9 artwork (3:1 coded fallback) on tablets/desktop, 4:5 on phones.
 * Shows the generated Higgsfield artwork when the manifest has it (labelled illustrative);
 * until then a coded banner built from team colours, the headshot and verified facts only.
 */
export function CinematicBanner({ player, era, priority = false }: { player: BreakerPlayer; era?: Era; priority?: boolean }) {
  const team = era?.team ?? player.team
  const t = teamTheme(franchiseAbbr(team) ?? 'NYK')
  const facts = verifiedFacts(player)
  const jersey = era?.jersey
  const left = facts.slice(0, Math.ceil(facts.length / 2))
  const right = facts.slice(Math.ceil(facts.length / 2))

  const art = publishableArtwork(player)
  if (art) {
    return (
      <figure className="relative">
        <picture>
          {art.mobile && <source media="(max-width: 639px)" srcSet={art.mobile} />}
          {/* Feathered edges: the artwork fades into the page instead of ending in a hard rectangle. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={art.banner} alt={`${player.name} — ${player.headline} (illustrative artwork)`} className="aspect-[4/5] w-full object-cover sm:aspect-[21/9]" style={FEATHER} loading={priority ? 'eager' : 'lazy'} decoding="async" />
        </picture>
        <figcaption className="absolute bottom-4 right-6 rounded-full bg-black/60 px-2 py-0.5 text-[10px] text-white">Illustrative AI artwork</figcaption>
      </figure>
    )
  }

  return (
    <figure
      className="relative isolate aspect-[4/5] w-full overflow-hidden rounded-2xl border border-white/10 sm:aspect-[3/1]"
      style={{
        background: `radial-gradient(ellipse at 50% 35%, ${t.accent}55, transparent 55%), radial-gradient(ellipse at 10% 90%, ${t.primary}cc, transparent 60%), radial-gradient(ellipse at 90% 10%, ${t.secondary}99, transparent 55%), linear-gradient(135deg, #020617, ${t.primary}88 55%, #020617)`,
      }}
      aria-label={`${player.name}: ${player.headline}`}
    >
      {/* Giant jersey number / headline ghost lettering behind everything */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
        <span className="select-none font-black leading-none text-white/[0.06]" style={{ fontSize: 'min(52vw, 30rem)' }}>{jersey ?? player.jerseys[0]?.number ?? ''}</span>
      </div>
      {/* Light sweep */}
      <div aria-hidden="true" className="pointer-events-none absolute -inset-1/2 rotate-12 bg-gradient-to-r from-transparent via-white/10 to-transparent motion-safe:animate-pulse" />

      {/* Side "moments": verified facts as typography that fades into the scene (no boxed pictures) */}
      <div className="absolute inset-0 hidden items-center justify-between gap-6 px-[4%] sm:flex">
        {[left, right].map((col, i) => (
          <ul key={i} className={`flex max-w-[30%] flex-col gap-3 ${i ? 'items-end text-right' : ''}`} style={{ maskImage: `linear-gradient(${i ? 'to left' : 'to right'}, black 55%, transparent)` }}>
            {col.map((f) => (
              <li key={f.text} className="text-balance text-sm font-semibold uppercase leading-tight tracking-wide text-white/90 lg:text-base" style={{ textShadow: `0 0 18px ${t.accent}` }}>
                {f.text}
              </li>
            ))}
          </ul>
        ))}
      </div>

      {/* Centre portrait */}
      <div className="absolute inset-x-0 top-[8%] flex justify-center sm:top-1/2 sm:-translate-y-[62%]">
        <div className="rounded-full p-1" style={{ boxShadow: `0 0 60px 10px ${t.accent}66`, background: `conic-gradient(${t.primary}, ${t.secondary}, ${t.primary})` }}>
          <PlayerHeadshot id={player.id} name={player.name} team={team} size={150} />
        </div>
      </div>

      {/* Headline */}
      <figcaption className="absolute inset-x-0 bottom-0 p-4 text-center sm:p-5">
        {player.nickname && <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/80">{player.nickname}</p>}
        <p className="text-balance text-2xl font-black uppercase italic leading-none tracking-tight text-white sm:text-4xl lg:text-5xl" style={{ textShadow: `0 4px 30px ${t.primary}, 0 0 2px #000` }}>
          {player.headline}
        </p>
        <p className="mt-1 flex items-center justify-center gap-2 text-xs text-white/80">
          <TeamLogo team={team} size={18} /> {player.name}{era ? ` · ${era.label}` : ''}{jersey ? ` · No. ${jersey}` : ''}
        </p>
        {/* Phones: facts under the headline */}
        <ul className="mt-2 space-y-0.5 text-[11px] font-semibold uppercase text-white/85 sm:hidden">
          {facts.slice(0, 3).map((f) => <li key={f.text}>{f.text}</li>)}
        </ul>
      </figcaption>
      <span className="absolute right-2 top-2 rounded-full bg-black/50 px-2 py-0.5 text-[10px] text-white/80">{player.status === 'blocked-by-provider' ? 'Coded banner · AI artwork unavailable' : player.assets.source?.banner ? 'Coded banner · AI artwork awaiting text check' : 'Coded banner'}</span>
    </figure>
  )
}
