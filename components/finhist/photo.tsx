'use client'
import { useEffect, useRef, useState } from 'react'
import { PHOTOS, photoPage, photoUrl, type Photo, type PhotoId } from '@/lib/finhist/photos'

/** An openly licensed photograph with its date, credit and license always shown beside it. */
export function HistoryPhoto({ id, className = '', ratio = '4 / 3' }: { id: PhotoId; className?: string; ratio?: string }) {
  const [failed, setFailed] = useState(false), ref = useRef<HTMLImageElement>(null), p: Photo = PHOTOS[id]
  // Catches an image that failed before the page became interactive.
  useEffect(() => { const i = ref.current; if (i?.complete && !i.naturalWidth && i.currentSrc) setFailed(true) }, [])
  return (
    <figure className={`min-w-0 ${className}`}>
      <div className="overflow-hidden rounded-xl border border-white/15 bg-slate-900" style={{ aspectRatio: ratio }}>
        {failed ? <p className="grid h-full place-items-center p-4 text-center text-sm text-slate-400">The photo could not load.</p> : (
          // eslint-disable-next-line @next/next/no-img-element
          <img ref={ref} src={photoUrl(p, 960)} alt={p.alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="h-full w-full object-cover" style={{ objectPosition: p.focus }} />
        )}
      </div>
      <figcaption className="mt-1.5 text-xs text-slate-400">{p.when}. <a className="underline underline-offset-2" href={photoPage(p)} target="_blank" rel="noreferrer">Photo: {p.by}</a>, {p.licenseUrl ? <a className="underline underline-offset-2" href={p.licenseUrl} target="_blank" rel="noreferrer">{p.license}</a> : p.license.toLowerCase()}. Cropped.</figcaption>
    </figure>
  )
}
