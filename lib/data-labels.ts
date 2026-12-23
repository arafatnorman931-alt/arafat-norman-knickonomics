// Data-quality labels used on every financial figure in Champonomics.
//
//   Reported          Supported by a credible published source (linked).
//   Calculated        Added up by ABO from published records, with nothing assumed.
//   Estimated         Calculated by Champonomics from reported inputs using a documented method.
//   Benchmark         League-wide or industry figure used for context, not the team's own number.
//   Assumption        A user-adjustable value for hypothetical modelling only.
//   Not disclosed     Private: teams do not publish it, so no search can find it.
//   Data unavailable  No sufficiently reliable figure exists. Never shown as zero.

export type DataLabel = 'Reported' | 'Calculated' | 'Estimated' | 'Benchmark' | 'Assumption' | 'Not disclosed' | 'Data unavailable'

export type Source = { label: string; url: string }

export type Figure = {
  /** Amount in USD (or a ratio/count where noted). null means unavailable — never treat as 0. */
  value: number | null
  label: DataLabel
  /** Reporting period, e.g. "2025–26 season" or "Oct 2026 Forbes list". */
  period?: string
  source?: Source
  /** How an Estimated figure was calculated. */
  method?: string
  note?: string
}

export const LABEL_DESCRIPTIONS: Record<DataLabel, string> = {
  Reported: 'Supported by a credible published source, linked beside the figure.',
  Calculated: 'Added up by ABO from published records, with nothing assumed.',
  Estimated: 'Calculated by Champonomics from reported inputs using the documented method.',
  Benchmark: 'League-wide or industry figure shown for context; not this team’s own number.',
  Assumption: 'Hypothetical value for modelling. Change it in the simulator.',
  'Not disclosed': 'Private information that teams do not publish. It is not zero.',
  'Data unavailable': 'No sufficiently reliable figure exists. It is not zero.',
}

export function unavailable(note?: string, period?: string): Figure {
  return { value: null, label: 'Data unavailable', note, period }
}

/** For figures teams keep private, as opposed to ones ABO has not found yet. */
export function undisclosed(note?: string, period?: string): Figure {
  return { value: null, label: 'Not disclosed', note, period }
}

export function reported(value: number, source: Source, period?: string, note?: string): Figure {
  return { value, label: 'Reported', source, period, note }
}

export function estimated(value: number | null, method: string, period?: string, source?: Source): Figure {
  if (value === null || !Number.isFinite(value)) return unavailable('Inputs needed for this calculation are unavailable.', period)
  return { value, label: 'Estimated', method, period, source }
}

/** Safe ratio: returns null (unavailable) instead of NaN/Infinity or a fake zero. */
export function ratio(numerator: number | null | undefined, denominator: number | null | undefined): number | null {
  if (numerator == null || denominator == null || denominator === 0) return null
  const r = numerator / denominator
  return Number.isFinite(r) ? r : null
}

/** Compound annual growth rate between two values over `years`. */
export function cagr(start: number | null, end: number | null, years: number): number | null {
  if (start == null || end == null || start <= 0 || end <= 0 || years <= 0) return null
  return (end / start) ** (1 / years) - 1
}
