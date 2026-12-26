import type { Holiday } from '@/lib/holiday/holidays'

/** Falling snow with a few snowballs, or gold confetti for New Year's Eve. Fixed positions, so the server and the browser agree. */
export function Sky({ look }: { look: Holiday['key'] }) {
  const snow = look === 'christmas'
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-10 h-[46rem] overflow-hidden [mask-image:linear-gradient(180deg,#000_60%,transparent)] md:-top-16">
      {Array.from({ length: snow ? 60 : 34 }, (_, i) => {
        const ball = snow && i % 12 === 5, size = ball ? 16 + (i % 5) * 3 : snow ? 2 + (i * 7) % 6 : 3 + (i * 5) % 4
        return <span key={i} className="holiday-fall absolute" style={{ left: `${(i * 37 + 11) % 100}%`, top: `${(i * 53) % 90}%`, width: size, height: snow ? size : size * 2.4, borderRadius: snow ? '50%' : 1, background: ball ? 'radial-gradient(circle at 35% 30%, #fff 30%, #c9d8e8 100%)' : snow ? '#fff' : ['#f3d27a', '#f4f1e8', '#9fb2ff'][i % 3], opacity: ball ? 0.95 : 0.35 + ((i * 3) % 5) / 10, animationDuration: `${ball ? 6 + i % 4 : 9 + (i * 5) % 9}s`, animationDelay: `-${(i * 7) % 13}s`, rotate: snow ? undefined : `${(i * 41) % 180}deg` }} />
      })}
    </div>
  )
}

/** A bank of snow with a pile of snowballs, under the title. */
export function SnowBank() {
  const ball = (x: number, y: number, r: number) => <g key={`${x}-${y}`}><circle cx={x} cy={y} r={r} fill="url(#sb)" /></g>
  return (
    <svg aria-hidden="true" viewBox="0 0 1200 120" preserveAspectRatio="xMaxYMax slice" className="pointer-events-none -mb-3 block h-20 w-full md:h-28">
      <defs><radialGradient id="sb" cx="35%" cy="28%" r="80%"><stop offset="35%" stopColor="#fff" /><stop offset="100%" stopColor="#b4c8dc" /></radialGradient><linearGradient id="bank" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#cfdeed" /></linearGradient></defs>
      {[[1010, 84, 21], [1052, 86, 21], [1094, 84, 21], [1031, 50, 20], [1073, 50, 20], [1052, 19, 18], [930, 92, 15]].map(([x, y, r]) => ball(x, y, r))}
      <path d="M0 96 C120 74 230 104 380 92 S640 70 800 94 S1080 92 1200 98 V120 H0 Z" fill="url(#bank)" />
    </svg>
  )
}
