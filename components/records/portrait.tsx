'use client'

import { useEffect, useRef, useState } from 'react'
import { SantaHat, useHat } from '@/components/holiday/hats'
import { initials, portraitUrl } from '@/lib/media'

/** Large official portrait. Initials stay if it does not load. */
export function Portrait({ id, name, className = '', fit = 'object-contain object-bottom', lazy = false }: { id: string; name: string; className?: string; fit?: string; lazy?: boolean }) {
  const [ok, setOk] = useState(false), ref = useRef<HTMLImageElement>(null), url = portraitUrl(id), hat = useHat(id)
  useEffect(() => { if (ref.current?.complete && ref.current.naturalWidth) setOk(true) }, [])
  return (
    <div className={`relative ${className}`}>
      {!ok && <span aria-hidden="true" className="absolute inset-0 grid place-items-center text-7xl font-black text-white/15 md:text-9xl">{initials(name)}</span>}
      {/* With a hat on, the photo shrinks a little so the hat fits in the frame. */}
      <div className={`absolute inset-0 ${hat ? 'origin-bottom scale-[0.77]' : ''}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url && <img ref={ref} src={url} alt={ok ? name : ''} width={1040} height={760} decoding="async" referrerPolicy="no-referrer" onLoad={() => setOk(true)} className={`absolute inset-x-0 bottom-0 h-full w-full ${fit} drop-shadow-2xl transition-opacity duration-500 motion-reduce:transition-none`} loading={lazy ? 'lazy' : undefined} style={{ opacity: ok ? 1 : 0 }} />}
      {ok && hat && <SantaHat head={hat} fit={`xMid${fit.includes('object-top') ? 'YMin' : 'YMax'} ${/(^| )object-cover/.test(fit) ? 'slice' : 'meet'}`} />}
      </div>
    </div>
  )
}
