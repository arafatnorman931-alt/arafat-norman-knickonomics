import { Highlights } from '@/components/highlights/highlights'
import { DAYS, openingDay, showDay } from '@/lib/highlights/store'
import { NOW } from '@/lib/records/store'
import { easternDate } from '@/lib/live/nba'

export function HighlightsSection() {
  const today = easternDate()
  return <Highlights today={today} days={DAYS} first={showDay(openingDay(today))} stats={NOW.through} />
}
