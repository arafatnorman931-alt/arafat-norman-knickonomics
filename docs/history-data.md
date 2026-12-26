# Historical data

What is on file is counted in [DATA_COVERAGE.md](DATA_COVERAGE.md).

## How it works
- `scripts/import-archive.mjs` turns the archive's CSV files into `public/careers-archive/*.json` (season rows, 16 shards), `data/history/bio.json` and `data/history/teams.json`.
- `lib/history/engine.ts` holds the formulas and qualification rules. `lib/history/store.ts` loads the rows on the server and answers the leaders pages and profiles. The browser only receives the rows it shows.
- `LIVE_ROWS` in the store is this season so far, from `data/current-season.json`. Only regular-season career lists, career rankings and milestones use it. Once `archive-report.json` covers the season it turns itself off, so nothing is counted twice. Players with games for two teams this season carry `split`, and lists for one team leave that season out.
- `data/careers/archive-ids.json` maps each archive player to a permanent NBA ID. 150 were matched one by one, using career years and, for shared names, birth dates on NBA.com player pages.

## Rebuild
```
git clone https://github.com/briandk/2009-nba-data /tmp/archive
node --import ./scripts/lib/register.mjs scripts/import-archive.mjs --dir /tmp/archive/data
python3 scripts/build-modern.py --dir /tmp/sdv   # seasons after 2009–10, see below
pnpm build:players
node --import ./scripts/lib/register.mjs scripts/build-award-model.mjs DIR   # DIR holds the SportsDataverse player_box files as 2004.csv, 2005.csv, …
node --import ./scripts/lib/register.mjs scripts/coverage-report.mjs
pnpm test
```
The import gives the same output every time, so git history is the backup: to recover, revert the data commit or run the steps above.

## Seasons from 2010–11 on
`scripts/build-modern.py` adds up box scores from [SportsDataverse](https://github.com/sportsdataverse/sportsdataverse-data/releases) (hoopR NBA data, CC BY 4.0). Download into one folder, by season:
- `espn_nba_player_boxscores/player_box_YYYY.parquet` as `pYYYY.parquet` (2002 on)
- `espn_nba_player_season_stats/player_season_stats_YYYY.parquet` as `psYYYY.parquet` (2010 on)
- `espn_nba_player_core/player_core_YYYY.parquet` and `espn_nba_draft/draft_YYYY.parquet`
- `nba/crosswalk/parquet/nba_player_crosswalk_YYYY.parquet` from the hoopR-nba-data repository as `cwYYYY.parquet`

When a season ends, download again and run with `--last` set to its end year. Add the date of each new NBA Cup final to `CUP`.

Checks made on 2026-12-23: 439 of 441 player seasons in 2009–10 equal the older archive in every count; 293 of 300 tracked shooting seasons equal Basketball-Reference and the rest are within two; published career totals for LeBron James, Kobe Bryant and Dirk Nowitzki match; all 14 official 50–40–90 seasons are found.

**Open question.** The CC BY 4.0 license is given by the people who collected the data. They collected it from ESPN, and ESPN has not given ABO permission itself. Individual statistics are facts, but the owner should know this before relying on it commercially.

## Sources for 2010–11 onward, reviewed 2026-12-22
| Source | Finding |
| --- | --- |
| `llimllib/nba_data` | Data moved off GitHub in October 2026. No license file. Collected from stats.nba.com |
| `shufinskiy/nba_data` | Play-by-play from 1996–97, Apache 2.0. The license covers the collector's work; the statistics come from stats.nba.com |
| `jsierrahoopshype/nba-data-archive` | Mirror of the above |
| NBA.com | [Terms, section 9](https://www.nba.com/termsofuse): no site with a comprehensive, regularly updated statistics database without prior consent, and no archived play-by-play products |
| BALLDONTLIE | Terms allow public display and storage. Box scores need a paid plan |

Totals built from `shufinskiy/nba_data` could fill 1996–97 to 2024–25 at no cost. That was not done, because NBA.com's terms appear to restrict it and the Apache license does not settle the question. It needs the NBA's consent or advice from a lawyer.
