# A Basketball Omnia (ABO)

**Everything Basketball. Beyond the Numbers.** An interactive NBA financial analysis platform that applies accounting
and finance to championship teams: payroll, personnel costs, revenue, operating income, luxury tax, franchise
valuation and a team P&L simulator.

Live site: https://abasketballomnia.com/
Built by **Arafat Norman**, accounting major and finance minor at Lehman College.

## Pages

| Route | What it does |
| --- | --- |
| `/` | **Champions dashboard** — last 30 title teams (1996–97 Bulls → 2025–26 Knicks). Roster, every salary, share of payroll, total payroll, records and playoff results, staff pay and personnel totals, season business figures (revenue, operating income, luxury tax, value where published), inflation calculator, two-team payroll comparison, 30-season payroll chart, player comparison. Deep link: `/?season=2021–22`. |
| `/finances` | **Team finances for all 30 franchises** — revenue dashboard with benchmarks, all-team revenue/operating-income chart, basketball vs business expenses, estimated income statement and ratios, balance-sheet availability, ownership transactions with CPI-adjusted price and implied appreciation, and a value-vs-revenue scatter with correlation (no causal claims). Deep link: `/finances?team=GSW`. |
| `/player-salary` | **Player Salary** — salaries ranked, ABO ROI and Salary Efficiency Index, salary-versus-production chart, contract steals (`lib/salary/`). |
| `/team-salary` | **Team Salary** — payroll and efficiency rankings, cost per win, price of the last 30 titles, salary split. |
| `/financial-history` | **NBA Financial History** — nine parts: timeline, Jordan, luxury tax, owners, title costs, rules, calculators, records and franchise values. Data in `data/finance/` and `lib/finhist/`; notes in `docs/financial-history.md`. |
| `/unfulfilling-salaries` | **Unfulfilling Salaries** — researched contracts ranked by the ABO Finesse Index, records, comparison, and a story page per contract (`lib/finessors/`). |
| `/ask` | **Ask ABO** — questions in plain English, read by rules (`lib/ask/understand.ts`) and answered by calculation (`lib/ask/answer.ts`) through `POST /api/ask`. No AI service is used. |
| `/player-worth` | **What Is This Player Worth?** — fair salary from three readings, similar players, and a fair new contract by length (`lib/worth/`). |
| `/roster-builder` | **Build Your Own Roster** — Salary Cap Challenge and Realistic GM mode with cap, tax, apron, trade and exception rules (`lib/roster/`). |
| `/contracts` | **Contracts and salary cap** — cap, tax and apron history, maximum and rookie contracts, extension values and timelines, career earnings, then-and-now converter (`lib/contracts.ts`). |
| `/compare` | **Championship comparison** — pick up to 4 champions; side-by-side table (every cell labelled) plus payroll and win-rate charts. Deep link: `/compare?seasons=2025–26,1996–97`. |
| `/simulator` | **Financial simulator** — adjust ticket price, attendance, media, sponsorship, salaries and operating costs; revenue, expenses, luxury tax (2023 CBA rates), margin and payroll-to-revenue recalculate live, with a money-flow diagram and modelled income statement. |
| `/leaders` | **All-time leaders** — career leaderboards from 1946–47 to this morning and single-season leaderboards of finished seasons, by era, season, team, position, status and playoffs. Server-rendered, 25 rows a page. |
| `/value-index` | **ABO Value Index** — performance against salary with adjustable weights, tiers and contract value; careers view through 2025–26. Model in `lib/value/`. |
| `/directory` | **Player directory** — every indexed NBA player with name, team, position and status filters. |
| `/player/<NBA ID>` | **Career profile** — bio, draft, season and playoff tables, advanced stats, calculated rare feats with rule, coverage and count, similar careers, honors. |
| `/players` | Player financial database and two-player salary comparison (verified totals; unverified figures labelled and excluded), CPI and salary-cap adjusted. |
| `/analytic-breakers` | **The Analytic Breakers** — 22 players with cinematic banners (coded in team colours until Higgsfield artwork is approved), verified sourced feats, career-era selector (team colours, jersey, stats, salary, cap share, awards), and Kobe Bryant's click-triggered Black Mamba headshot frame (reduced-motion aware). Deep link: `?player=bryanko01`. |
| `/analytics-lab` | **NBA Analytics Lab** — custom player percentile models, availability and role proxies, player comparisons, team shooting aggregates, analytical award races and source-linked salary efficiency. Coverage limitations and formulas are shown on the page. |
| `/nba-model` | **NBA Player Model (2026–27)** — player rankings, award races, head-to-head, team rankings, team salaries by category with DNP list and cap manager, injury report (games missed, return timelines, salary paid for missed games, share of payroll), trade machine with CBA salary matching, and trade-block stat cards. Self-contained page in `public/nba-model/index.html`, embedded on the route. |
| `/stats` | **Stats center** — live scores and box scores (server routes proxying NBA.com live data, 20 s cache, last-update time and "Delayed" labels), next 7 days' schedule, current-season leaders (per game/totals). |
| `/awards` | **Award voting** — every winner of 11 awards from NBA.com (`data/awards/nba-history.txt`, built and checked by `scripts/build-award-winners.mjs`), ABO Player of the Year and predictions for ten NBA awards (`/awards/[award]`, `/awards/[award]/[player]`), recalculated every morning by `scripts/build-awards.mjs` with formulas fitted and tested on 20 past seasons by `scripts/build-award-model.mjs`, complete historical ballots (every vote-getter, points, first-place votes, vote share to 0.01% by largest remainder, summing to exactly 100.00%), leaderboards, current races with official / expert / analytical / fan rankings kept separate, Supabase fan voting. |
| `/fifty-forty-ninety` | **50–40–90 Club** — all 14 official seasons with makes/attempts and minimums, all-time closest misses, active members, active-player near-miss leaderboard, current-season race (auto-updated daily), player profiles with season charts, and season-vs-season comparison. Deep links: `?player=nashst01`, `?compare=curryst01\|2015–16,nashst01\|2006–07`. |
| `/methodology` | Data labels, CPI method, Forbes definitions, luxury-tax method, formulas and primary sources. |
| `/about` | About the creator. |

Global search (top bar) finds seasons, all 30 teams, every championship player, 50–40–90 shooters and pages. Rosters and the 50–40–90 pages show NBA.com team logos and player headshots (initials when no verified photo ID exists). The site re-themes to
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
| Salary cap 1984–85 to 2026–27 (cap-adjusted salaries) | SalarySwish salary-cap history; NBA announcement for 2026–27 |
| 50–40–90 makes/attempts | Basketball-Reference player pages (retrieved Dec 2026); official seasons per Wikipedia's 50–40–90 club list |
| Seasons from 2010–11, newer players' details, game highs since 2001–02 | [SportsDataverse hoopR NBA data](https://github.com/sportsdataverse/hoopR-nba-data), CC BY 4.0; `scripts/build-modern.py`, steps in `docs/history-data.md` |
| Careers, heights, drafts, All-Stars, all-time leaders to 2009–10 | [DatabaseBasketball](https://www.databasebasketball.com/stats_download.htm), free reuse with credit; import steps in `docs/history-data.md` |
| Current-season player stats (daily) | [SportsDataverse hoopR NBA box scores](https://github.com/sportsdataverse/hoopR-nba-data), CC BY 4.0; `scripts/update-season.mjs` |
| Logos, headshots, player IDs | NBA.com image CDN and player index |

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
  salary-cap.ts            Cap by season, cap share, cap-dollar conversion
  media.ts                 NBA team IDs, logo/headshot URLs
  shooting/core.ts         50–40–90 maths: thresholds, minimums, makes short
  shooting/history.ts      Verified career shooting totals + official member list
  shooting/ranking.ts      TEMPORARY ranking formula (replace here)
  shooting/data.ts         Leaderboards, active players, current-season race
components/shooting/       50–40–90 page, shot bars, profile chart
components/media.tsx       TeamLogo / PlayerHeadshot with fallbacks
data/
  current-season.json      Current-season totals (written by the daily workflow)
  nba-player-ids.json      Basketball-Reference → NBA person IDs (headshots)
scripts/
  update-current-season.mjs  Fetch + validate + write current-season totals
  update-player-ids.mjs      Build the headshot ID map from the NBA player index
  test.mjs                   Data/calculation tests (pnpm test)
  smoke-test.mjs             Browser smoke tests, phone + desktop (CI)
.github/workflows/
  daily-stats.yml          Every current player's stats, each morning
  update-stats.yml         Headshot IDs; its stats steps stay off (commits only validated data)
  ci.yml                   Tests, type check, production build, smoke tests on every PR
```

## NBA Analytics Lab methodology

Proof Sports is an attributed research reference only; no proprietary tables or ratings were imported. See [data provenance, permissions, original ABO Index and advanced-data schema](docs/analytics-lab-data.md). The public bulk statistics refresh and expanded context refresh require explicit provider permission confirmation in repository Actions variables before enabling. The existing snapshots remain in place.

The original Lab formulas are documented on /analytics-lab and implemented in lib/analytics-lab/model.ts. The December 20 targeted [coverage review](docs/data-coverage-review.md) adds individually checked salary and box-score facts, historical financial reporting, and links to six external research references without enabling bulk ingestion.
The default scoring preset uses points per game (60%) and true shooting (40%), expressed as midrank percentiles
among the selected season's qualified players (at least 3 FGA/game and the selected games minimum).
All-around weights can be enabled once the daily snapshot includes the optional box-score fields.
The value proxy blends model score (70%) and games-played percentile (30%); the role proxy is shooting
efficiency among low-shot-volume players, not verified role or bench status. No model is an official award
vote or measure of causal impact. Historical shooting coverage is curated unless a full prior snapshot is loaded.

With provider permission confirmed, the daily workflow can attempt to load official NBA team ratings, rookie-filtered player IDs, and a full prior-season
totals snapshot in data/analytics-context.json. Empty or failed sources are not replaced with guesses.
MIP is a scoring-improvement proxy (change in PPG; at least 20 prior games), and the DPOY model uses steals
plus blocks per game, not comprehensive defense. Sixth Man requires sourced starts; award eligibility is not certified.
Contract efficiency uses matching season/team source-linked championship and individually reviewed salaries, and ranks points per $1M
rather than total player value. Current-season salary coverage includes a selected 18-player sample (December 20, 2026), not a full league salary feed.

## Development plan

The full roadmap, with completed / in-progress / pending / blocked status for every feature, lives in
[`docs/DEVELOPMENT_PLAN.md`](docs/DEVELOPMENT_PLAN.md). Update it as features move.

## Community voting (Supabase)

1. Create a free Supabase project and run `supabase/migrations/0001_community_votes.sql` in its SQL editor.
2. In Authentication → Providers enable Email (magic link) and add the site URL to the redirect allow-list.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel (and Netlify) and redeploy.
Until then the fan-vote panel says it is not configured and shows no numbers.

## Artwork (Higgsfield)

`node scripts/artwork.mjs` validates `data/artwork/manifest.json` (every displayed fact needs a source; unverified
facts never reach a prompt) and prints the generation plan and credit estimate. Generation is approval-gated.

## Automatic updates

`.github/workflows/daily-stats.yml` refreshes every current player each morning from open box scores (free, no key). Steps and checks: `docs/live-data.md`.

The older `.github/workflows/update-stats.yml` runs every morning (and on demand from the Actions tab → *Update stats* →
*Run workflow*). It fetches current-season totals, validates them (150+ players, makes ≤ attempts, points reconcile
exactly, no collapse in player count), runs the test suite, and commits `data/` only if everything passes. If every
source fails, nothing is committed and the site keeps the last verified snapshot. Free sources only; no API keys.

The first run after merging also fills `data/nba-player-ids.json`, which turns initials into NBA.com headshots.

## 50–40–90 ranking formula (temporary)

The leaderboards use a placeholder formula in `lib/shooting/ranking.ts` written for this site. It is **not** the
methodology from the reference video, which could not be accessed when this was built. To replace it, edit
`RANKING_FORMULA`, `proximity()` and `composite()` there; every leaderboard and the explanation on the page update
from that one file.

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
pnpm test        # data + calculation tests (no extra dependencies)
pnpm typecheck
```

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Recharts 3 · Vercel (free tier). No paid APIs or databases.

*Educational project. Not affiliated with the NBA or any team.*


Player photos use the existing NBA CDN, with [documented ID matching and initials fallbacks](docs/headshots.md).

## Address and publishing

The one official address is https://abasketballomnia.com (`lib/site.mjs`). Every earlier address in that file redirects
there with the same path (308). Merging to `main` publishes: Vercel builds the `arafat-norman-knickonomics` project and
moves the domain to the new build only when it succeeds. Preview builds are marked `noindex`.
