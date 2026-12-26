// Where a ranking comes from. Pages must keep these visually distinct.
export type RankingKind = 'official' | 'expert' | 'analytical' | 'community'

export const RANKING_KIND_LABEL: Record<RankingKind, { label: string; description: string; className: string }> = {
  official: { label: 'Official voting', description: 'Results of the NBA’s media/coach voting panel, as published.', className: 'border-emerald-300/40 bg-emerald-300/10 text-emerald-200' },
  expert: { label: 'Expert prediction', description: 'A named outlet’s ranking or ladder. Not an official vote.', className: 'border-sky-300/40 bg-sky-300/10 text-sky-200' },
  analytical: { label: 'Analytical ranking', description: 'ABO model built from statistics; method shown. Not a vote.', className: 'border-violet-300/40 bg-violet-300/10 text-violet-200' },
  community: { label: 'Fan vote', description: 'Votes cast by visitors to this site. Not official.', className: 'border-amber-300/40 bg-amber-300/10 text-amber-200' },
}

export type AwardId =
  | 'mvp' | 'dpoy' | 'roy' | 'smoy' | 'mip' | 'coy' | 'clutch' | 'fmvp' | 'eoy' | 'cup-mvp'
  | 'all-nba' | 'all-defensive' | 'all-rookie'

export type AwardInfo = {
  id: AwardId
  name: string
  trophy?: string
  /** Points per ballot position, 1st place first. null when ballots are not ranked that way. */
  ballot: number[] | null
  eligibility: string
}

export const AWARDS: AwardInfo[] = [
  { id: 'mvp', name: 'Most Valuable Player', trophy: 'Michael Jordan Trophy', ballot: [10, 7, 5, 3, 1], eligibility: 'Since 2023–24, players need 65 games of at least 20 minutes. Two games of 15 to 19 minutes can count. There are exceptions for season-ending injuries and extraordinary circumstances.' },
  { id: 'dpoy', name: 'Defensive Player of the Year', trophy: 'Hakeem Olajuwon Trophy', ballot: [5, 3, 1], eligibility: '65-game requirement since 2023–24.' },
  { id: 'roy', name: 'Rookie of the Year', trophy: 'Wilt Chamberlain Trophy', ballot: [5, 3, 1], eligibility: 'First-year players. Not subject to the 65-game rule.' },
  { id: 'smoy', name: 'Sixth Man of the Year', trophy: 'John Havlicek Trophy', ballot: [5, 3, 1], eligibility: 'More games off the bench than as a starter. The 65-game rule does not apply.' },
  { id: 'mip', name: 'Most Improved Player', trophy: 'George Mikan Trophy', ballot: [5, 3, 1], eligibility: '65-game requirement since 2023–24.' },
  { id: 'coy', name: 'Coach of the Year', trophy: 'Red Auerbach Trophy', ballot: [5, 3, 1], eligibility: 'Head coaches.' },
  { id: 'clutch', name: 'Clutch Player of the Year', trophy: 'Jerry West Trophy', ballot: [10, 7, 5, 3, 1], eligibility: 'Introduced 2022–23. The 65-game rule does not apply.' },
  { id: 'fmvp', name: 'Finals MVP', trophy: 'Bill Russell Trophy', ballot: null, eligibility: 'Players in the NBA Finals; one vote per panelist.' },
  { id: 'eoy', name: 'Executive of the Year', ballot: null, eligibility: 'Team basketball-operations executives; voted by their peers.' },
  { id: 'cup-mvp', name: 'NBA Cup MVP', ballot: null, eligibility: 'Players in the NBA Cup knockout rounds; introduced 2023–24.' },
  { id: 'all-nba', name: 'All-NBA Teams', ballot: [5, 3, 1], eligibility: 'Positionless since 2023–24; 65-game requirement.' },
  { id: 'all-defensive', name: 'All-Defensive Teams', ballot: [2, 1], eligibility: 'Positionless since 2023–24; 65-game requirement.' },
  { id: 'all-rookie', name: 'All-Rookie Teams', ballot: [2, 1], eligibility: 'First-year players.' },
]
