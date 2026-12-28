// The parts of NBA Financial History, used by the menu, the hub, search and the sitemap.
export const BASE = '/financial-history'
export const SECTIONS = [
  { id: 'timeline', title: 'Timeline', detail: 'Every labor deal, lockout and money moment since 1967', name: 'Financial history timeline' },
  { id: 'jordan', title: 'Michael Jordan', detail: 'The player who earned more than the salary cap', name: 'Michael Jordan and the economics of basketball' },
  { id: 'luxury-tax', title: 'Luxury tax', detail: 'Every bill since 2002–03, by team and season', name: 'Luxury tax history' },
  { id: 'owners', title: 'Owners', detail: 'What they paid, what they said and who they let go', name: 'Owners and their financial decisions' },
  { id: 'champions', title: 'Price of a title', detail: 'What the last 30 champions spent to win', name: 'Championship cost analysis' },
  { id: 'rules', title: 'Money rules', detail: 'Cap, tax, aprons, Bird rights and more, explained', name: 'NBA financial rules explained' },
  { id: 'calculators', title: 'Calculators', detail: 'Tax bills, trades, rosters and inflation', name: 'NBA financial calculators' },
  { id: 'records', title: 'Records', detail: 'Highest salaries, biggest bills, largest sales', name: 'NBA financial records' },
  { id: 'franchises', title: 'Franchise values', detail: 'Value, revenue and profit for all 30 teams', name: 'Franchise values and revenue' },
] as const
export type SectionId = (typeof SECTIONS)[number]['id']
export const BOARDS = [
  { id: 'salary', title: 'Highest individual salaries' }, { id: 'salary-now', title: 'Highest salaries in today’s dollars' }, { id: 'contracts', title: 'Largest player contracts' }, { id: 'payroll', title: 'Most expensive payrolls' }, { id: 'tax', title: 'Largest luxury-tax payments' },
  { id: 'combined', title: 'Highest payroll and tax together' }, { id: 'sales', title: 'Largest franchise sales' }, { id: 'efficient', title: 'Most efficient champions' },
] as const
export type BoardId = (typeof BOARDS)[number]['id']
