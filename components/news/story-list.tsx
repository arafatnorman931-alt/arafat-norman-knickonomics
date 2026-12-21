import type { Label, Story } from '@/lib/news/store'

const LOOK: Record<Label, string> = { Official: 'border-emerald-300/40 bg-emerald-300/10 text-emerald-200', Reported: 'border-sky-300/40 bg-sky-300/10 text-sky-200', Rumor: 'border-amber-300/40 bg-amber-300/10 text-amber-200' }
export const NewsLabel = ({ label }: { label: Label }) => <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${LOOK[label]}`}>{label}</span>
/** Date only when the source gave no time. */
export const when = (iso: string) => iso.length === 10
  ? new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
  : new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York', timeZoneName: 'short' })

export function StoryList({ stories }: { stories: Story[] }) {
  return (
    <ul className="divide-y divide-white/10">
      {stories.map((s) => (
        <li key={s.event} className="py-4">
          <p className="flex flex-wrap items-center gap-2 text-xs text-slate-400"><NewsLabel label={s.label} /><time dateTime={s.posts[0].published}>{when(s.posts[0].published)}</time></p>
          <h3 className="mt-2 text-lg font-semibold leading-snug"><a href={s.posts[0].url} target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline">{s.title}</a></h3>
          {s.summary && <p className="mt-1 text-sm text-slate-200">{s.summary}</p>}
          <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">{s.players.map((p) => <a key={p.id} href={`/player/${p.id}`} className="underline underline-offset-4">{p.name}</a>)}{s.teams.map((t) => <a key={t} href={`/finances?team=${t}`} className="text-slate-300 underline underline-offset-4">{t}</a>)}</p>
          <ol className="mt-2 space-y-1 text-xs text-slate-400">{s.posts.map((p) => <li key={p.id}>{p.label} by <a href={p.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">{p.source}</a>, {when(p.published)}</li>)}</ol>
        </li>
      ))}
    </ul>
  )
}
