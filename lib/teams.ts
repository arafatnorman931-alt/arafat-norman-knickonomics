// Team colours used to re-theme the site for the selected team.
// [primary, secondary] — approximate official brand colours for all 30 franchises.
export const TEAM_COLORS: Record<string, [string, string]> = {
  ATL: ['#E03A3E', '#26282A'],
  BOS: ['#007A33', '#FFFFFF'],
  BKN: ['#000000', '#FFFFFF'],
  CHA: ['#1D1160', '#00788C'],
  CHI: ['#CE1141', '#000000'],
  CLE: ['#860038', '#FDBB30'],
  DAL: ['#00538C', '#B8C4CA'],
  DEN: ['#0E2240', '#FEC524'],
  DET: ['#C8102E', '#1D42BA'],
  GSW: ['#1D428A', '#FFC72C'],
  HOU: ['#CE1141', '#000000'],
  IND: ['#002D62', '#FDBB30'],
  LAC: ['#C8102E', '#1D428A'],
  LAL: ['#552583', '#FDB927'],
  MEM: ['#5D76A9', '#12173F'],
  MIA: ['#98002E', '#F9A01B'],
  MIL: ['#00471B', '#EEE1C6'],
  MIN: ['#0C2340', '#78BE20'],
  NOP: ['#0C2340', '#C8102E'],
  NYK: ['#006BB6', '#F58426'],
  OKC: ['#007AC1', '#EF3B24'],
  ORL: ['#0077C0', '#C4CED4'],
  PHI: ['#006BB6', '#ED174C'],
  PHX: ['#1D1160', '#E56020'],
  POR: ['#E03A3E', '#000000'],
  SAC: ['#5A2D81', '#63727A'],
  SAS: ['#000000', '#C4CED4'],
  TOR: ['#CE1141', '#A1A1A4'],
  UTA: ['#002B5C', '#F9A01B'],
  WAS: ['#002B5C', '#E31837'],
}

const FALLBACK: [string, string] = ['#006BB6', '#F58426']

function luminance(hex: string): number {
  const n = hex.replace('#', '')
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(n.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Mixes a hex colour toward white by `amount` (0–1). */
function lighten(hex: string, amount: number): string {
  const n = hex.replace('#', '')
  const out = [0, 2, 4].map((i) => {
    const c = parseInt(n.slice(i, i + 2), 16)
    return Math.round(c + (255 - c) * amount).toString(16).padStart(2, '0')
  })
  return `#${out.join('')}`
}

export type TeamTheme = {
  primary: string
  secondary: string
  /** Bright colour that stays readable on the dark background (text, 2026 bars). */
  accent: string
  /** Softer companion colour (historical bars). */
  muted: string
}

export function teamTheme(abbr: string): TeamTheme {
  const [primary, secondary] = TEAM_COLORS[abbr] ?? FALLBACK
  const brighter = luminance(primary) >= luminance(secondary) ? primary : secondary
  const darker = brighter === primary ? secondary : primary
  // Guarantee contrast on a near-black background.
  const accent = luminance(brighter) < 0.18 ? lighten(brighter, 0.45) : brighter
  const muted = luminance(darker) < 0.1 ? lighten(darker === '#000000' ? '#64748b' : darker, 0.38) : darker
  return { primary, secondary, accent, muted }
}

/** Applies a team theme to the whole page (gradient, nav accents, focus rings). Browser only. */
export function applyTeamTheme(theme: TeamTheme) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.style.setProperty('--team-primary', theme.primary)
  root.style.setProperty('--team-secondary', theme.secondary)
  root.style.setProperty('--team-accent', theme.accent)
  root.style.setProperty('--team-muted', theme.muted)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.primary)
}
