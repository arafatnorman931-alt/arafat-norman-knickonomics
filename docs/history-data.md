# Historical data

What is on file is counted in [DATA_COVERAGE.md](DATA_COVERAGE.md).

## How it works
- `scripts/import-archive.mjs` turns the archive's CSV files into `public/careers-archive/*.json` (season rows, 16 shards), `data/history/bio.json` and `data/history/teams.json`.
- `lib/history/engine.ts` holds the formulas and qualification rules. `lib/history/store.ts` loads the rows on the server and answers the leaders pages and profiles. The browser only receives the rows it shows.
- `data/careers/archive-ids.json` maps each archive player to a permanent NBA ID. 150 were matched one by one, using career years and, for shared names, birth dates on NBA.com player pages.

## Rebuild
```
git clone https://github.com/briandk/2009-nba-data /tmp/archive
node --import ./scripts/lib/register.mjs scripts/import-archive.mjs --dir /tmp/archive/data
pnpm build:players
node --import ./scripts/lib/register.mjs scripts/coverage-report.mjs
pnpm test
```
The import gives the same output every time, so git history is the backup: to recover, revert the data commit or run the steps above.

## Sources for 2010–11 onward, reviewed 2026-12-22
| Source | Finding |
| --- | --- |
| `llimllib/nba_data` | Data moved off GitHub in October 2026. No license file. Collected from stats.nba.com |
| `shufinskiy/nba_data` | Play-by-play from 1996–97, Apache 2.0. The license covers the collector's work; the statistics come from stats.nba.com |
| `jsierrahoopshype/nba-data-archive` | Mirror of the above |
| NBA.com | [Terms, section 9](https://www.nba.com/termsofuse): no site with a comprehensive, regularly updated statistics database without prior consent, and no archived play-by-play products |
| BALLDONTLIE | Terms allow public display and storage. Box scores need a paid plan |

Totals built from `shufinskiy/nba_data` could fill 1996–97 to 2024–25 at no cost. That was not done, because NBA.com's terms appear to restrict it and the Apache license does not settle the question. It needs the NBA's consent or advice from a lawyer.
