# Champonomics — by Arafat Analytics

**The finances behind every NBA champion.** An interactive NBA financial analysis platform that applies accounting
and finance to championship teams: payroll, personnel costs, revenue, operating income, luxury tax, franchise
valuation and a team P&L simulator.

Live site: https://arafat-norman-knickonomics.vercel.app/
Built by **Arafat Norman**, accounting major and finance minor at Lehman College.

## Pages

| Route | What it does |
| --- | --- |
| `/` | **Champions dashboard** — last 30 title teams (1996–97 Bulls → 2025–26 Knicks). Roster, every salary, share of payroll, total payroll, records and playoff results, staff pay and personnel totals, season business figures (revenue, operating income, luxury tax, value where published), inflation calculator, two-team payroll comparison, 30-season payroll chart, player comparison. Deep link: `/?season=2021–22`. |
| `/finances` | **Team finances for all 30 franchises** — revenue dashboard with benchmarks, all-team revenue/operating-income chart, basketball vs business expenses, estimated income statement and ratios, balance-sheet availability, ownership transactions with CPI-adjusted price and implied appreciation, and a value-vs-revenue scatter with correlation (no causal claims). Deep link: `/finances?team=GSW`. |
| `/compare` | **Championship comparison** — pick up to 4 champions; side-by-side table (every cell labelled) plus payroll and win-rate charts. Deep link: `/compare?seasons=2025–26,1996–97`. |
| `/simulator` | **Financial simulator** — adjust ticket price, attendance, media, sponsorship, salaries and operating costs; revenue, expenses, luxury tax (2023 CBA rates), margin and payroll-to-revenue recalculate live, with a money-flow diagram and modelled income statement. |
| `/players` | Player financial database and two-player salary comparison. |
| `/methodology` | Data labels, CPI method, Forbes definitions, luxury-tax method, formulas and primary sources. |
| `/about` | About the creator. |

Global search (top bar) finds seasons, all 30 teams, every championship player and pages. The site re-themes to
the selected team's colours on every page.

## Data integrity rules

Every financial figure carries one label:

- **Reported** — supported by a credible published source (linked).
- **Estimated** — calculated from reported inputs with a documented method.
- **Benchmark** — league-wide/industry figure for context.
- **Assumption** — hypothetical modelling input (simulator).
- **Data unavailable** — no reliable figure exists. Never shown as zero and never added into totals.

Forbes revenue/operating income/value are published *estimates*; they are labelled Reported (credible source) and
always captioned as Forbes estimates. Net income and balance-sheet items are not published for NBA teams, so the
statements mark them unavailable rather than inventing them.

## Data sources

| Data | Source |
| --- | --- |
| Champions, rosters, coaches, executives, records, playoff results, attendance | Basketball-Reference team pages |
| Player salaries | HoopsHype, Spotrac, Basketball-Reference salary tables; Patricia Bender's NBA salary archive (2000–01 to 2015–16) and SalarySwish (2018–19 on), added per player in `lib/salary-additions.ts` |
| Champions' luxury-tax bills | Mark Deeks' official-figure compilation (via Sky Sport, ShamSports), ESPN/RealGM, Spotrac via Bleacher Report |
| Title-season revenue, operating income and value (2009–10 onward) | Forbes lists, cited from news coverage of each list (CBS/AP, NBC Sports, ESPN, Reuters and others) |
| Revenue, operating income (EBITDA), franchise value — all 30 teams, 2024–25 and 2025–26 | Forbes NBA valuations (Oct 2025 and Oct 16, 2026 lists) |
| 2021–22 Warriors revenue, EBITDA, sponsorship, value | Forbes (Oct 2022), CBS News |
| Ownership purchase prices | AP, CBS News, ESPN/ABC, Fortune, NBC News, SI, Al Jazeera, Deseret News (linked per transaction) |
| Luxury-tax bills of title teams | Spotrac data via Bleacher Report; Sky Sport; Yahoo/HoopsHype |
| Luxury-tax rates and 2025–26 tax level | 2023 CBA via ShamSports CBA Glossary; Sheppard Mullin |
| Coach pay (estimates) | AP, ESPN, CBS News, SNY contract reports |
| Inflation | U.S. Bureau of Labor Statistics CPI-U (all items, U.S. city average, NSA) |

## Project structure

```
app/                       Routes: / finances compare simulator players methodology about
app/layout.tsx             Site nav (with search), footer, metadata
components/
  champions-dashboard.tsx  Main champions dashboard
  finances-dashboard.tsx   30-team finances, statements, ownership, correlation
  championship-compare.tsx Multi-team comparison tool
  financial-simulator.tsx  P&L simulator
  money-flow.tsx           SVG money-flow (Sankey-style) diagram
  data-badge.tsx           Data-label badges, labelled figure rows
  site-nav.tsx, site-search.tsx
  staff-earnings.tsx, inflation-tools.tsx, finance-charts.tsx
lib/
  champions.ts             30-season roster & salary dataset
  salary-additions.ts      Later-verified salaries, each with its own source and note
  season-results.ts        Records, playoff records, Finals results
  season-finance.ts        Season business figures & reported luxury tax
  franchises.ts            All 30 teams: Forbes figures, owners, sourced acquisitions
  finance.ts               Reported coach/executive pay
  cpi.ts                   BLS CPI-U + inflation helpers
  luxury-tax.ts            2023 CBA tax calculator
  simulator.ts             Simulator model
  data-labels.ts           Label types and safe ratio/CAGR helpers
  payroll.ts               Payroll summaries & formatting
  teams.ts                 Colours for all 30 teams + theme application
```

## Updating the data (works from an iPhone)

All data lives in plain TypeScript files, so you can edit them in the GitHub mobile app or github.com in Safari.
Each commit to `main` redeploys on Vercel automatically.

- **New champion:** add the season object to the top of `championSeasons` in `lib/champions.ts`, its record to
  `lib/season-results.ts`, and (if needed) the team colours in `lib/teams.ts`.
- **New Forbes list:** add the season key to `FORBES_LISTS` and a figure to each team's `forbes` in
  `lib/franchises.ts`; update `LATEST`/`PRIOR` in `components/finances-dashboard.tsx`.
- **New CPI month:** append to `CPI_2026_MONTHLY` in `lib/cpi.ts` (or add the 2026 annual average when BLS publishes it).
- **New reported figure:** add it to `lib/season-finance.ts` with its source; anything absent shows as Data unavailable.

## Development

```bash
pnpm install
pnpm dev     # http://localhost:3000
pnpm build
```

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Recharts 3 · Vercel (free tier). No paid APIs or databases.

*Educational project. Not affiliated with the NBA or any team.*
