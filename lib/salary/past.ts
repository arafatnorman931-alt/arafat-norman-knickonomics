// Shapes shared by the salary routes and the pages that read them.
export type PastRow = { name: string; id: string; bref: string; team: string; season: string; salary: number; now: number | null; cap: number | null; capDollars: number | null; source: string; note?: string }
export type TeamPast = { year: number; season: string; abbr: string; team: string; payroll: number; now: number | null; source: { label: string; url: string }; low: boolean; title: boolean }
