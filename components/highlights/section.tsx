import { Highlights } from '@/components/highlights/highlights'
import { DAYS, openingDay, showDay } from '@/lib/highlights/store'
import { NOW } from '@/lib/records/store'
import { easternDate, type LiveGame } from '@/lib/live/nba'

/** `fresh` is the newest answer from the live feed, so the first paint never shows a score saved mid-game. */
export function HighlightsSection({ fresh }: { fresh?: LiveGame[] }) {
  const today = easternDate()
  return <Highlights today={today} days={DAYS} first={showDay(openingDay(today), fresh)} stats={NOW.through} />
}
