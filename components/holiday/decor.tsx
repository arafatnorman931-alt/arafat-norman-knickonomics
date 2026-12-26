/** Falling gold confetti. Fixed positions, so the server and the browser agree. */
export function Sky() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-10 h-[46rem] overflow-hidden [mask-image:linear-gradient(180deg,#000_60%,transparent)] md:-top-16">
      {Array.from({ length: 34 }, (_, i) => {
        const size = 3 + (i * 5) % 4
        return <span key={i} className="holiday-fall absolute" style={{ left: `${(i * 37 + 11) % 100}%`, top: `${(i * 53) % 90}%`, width: size, height: size * 2.4, borderRadius: 1, background: ['#f3d27a', '#f4f1e8', '#9fb2ff'][i % 3], opacity: 0.35 + ((i * 3) % 5) / 10, animationDuration: `${9 + (i * 5) % 9}s`, animationDelay: `-${(i * 7) % 13}s`, rotate: `${(i * 41) % 180}deg` }} />
      })}
    </div>
  )
}
