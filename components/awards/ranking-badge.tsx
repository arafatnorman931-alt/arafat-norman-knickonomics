import { RANKING_KIND_LABEL, type RankingKind } from '@/lib/awards/types'

export function RankingBadge({ kind }: { kind: RankingKind }) {
  const k = RANKING_KIND_LABEL[kind]
  return (
    <span title={k.description} className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${k.className}`}>
      {k.label}
    </span>
  )
}
