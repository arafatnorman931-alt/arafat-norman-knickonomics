# Live data

## How it fits together
- `data/current-season.json` and `data/league/current.json` hold the current season. `lib/league/store.ts` joins them and is what pages import.
- `lib/league/player-model.mjs` is the NBA Player Model. `/awards`, the Analytics Lab award tab and Breakers use it; `/nba-model` runs the same formulas on generated `public/nba-model/data.js`. A browser test compares the two.
- `scripts/update-live-data.mjs` (workflow `live-data.yml`) adds finished games. Each commit makes Vercel publish the new data.
- `scripts/update-season.mjs` (workflow `daily-stats.yml`, 13:17 and 16:47 UTC) adds up every current player from SportsDataverse box scores, CC BY 4.0, no key. `lib/league/advanced.mjs` calculates PER, win shares, box plus-minus and VORP. Salaries, injuries and trades are not in that source and stay by hand.
- With `DAILY=1` the tests check structure and totals but not exact figures, which change every day. Pull requests check both.
- `app/api/nba/*` serves scores on request with one shared 30-second cache.
- `lib/feeds/registry.ts` works out each category's status from dates and feed results. `/data-status` shows it.

## Connecting the feed
1. Create a BALLDONTLIE account and key at https://app.balldontlie.io.
2. Vercel > Project > Settings > Environment Variables: `BALLDONTLIE_API_KEY` and `BALLDONTLIE_TIER`. Redeploy.
3. GitHub > Settings > Secrets and variables > Actions: the same key as a secret, the tier as a variable.
4. Run the "Live data" workflow once with "full" ticked, then open `/data-status`.

| Plan (Dec 2026) | Price | Adds |
| --- | --- | --- |
| Free, 5 requests/min | $0 | Live scores, schedule, results, standings |
| ALL-STAR, 60/min | $9.99/month | Box scores, all season statistics, last 5/10/20, double-doubles, award and shooting races, injuries |
| GOAT, 600/min | $39.99/month | Play-by-play, salaries |

## Game night
`game-night.yml` runs `scripts/game-night.sh`: it stays on while games are played and looks every ten minutes. `scripts/night.mjs` finds finished games the open box scores lack, reads them from Highlightly (free plan, 100 requests a day, secret `HIGHLIGHTLY_API_KEY`) and writes them in the open file's columns. The usual scripts then rebuild the season, records and lists, and the full tests run before anything is published. A game waits when a line does not add up, a team's points differ from the final score, or a player has no ID. The raw lines are never committed. In the morning the open box scores replace them; a late open file cannot take games away. Starters are not sent, so starts are counted the next morning. Ratings and award races also wait until then.
From 35 minutes before tip-off it also reads each game's lineup and stores each team's best available player in `data/highlights/lineups.json` (never the lineup itself). Those requests stop when the rest are needed for box scores.
Highlightly's terms allow display and storage, and forbid betting uses and passing the data on.

## Checks before data is replaced
- Finished games may never decrease; no ties; no team over 82 games.
- Player points in each box score must equal the team's final score.
- The first import must match at least 95% of players' games and points in the last verified snapshot.
- No player may lose games. The full test suite must pass before the commit.

A failed check keeps the last verified file and is listed on `/data-status`.

## Why not the other sources
- NBA.com: refuses the site's server (HTTP 403) and its terms restrict statistics databases. The old calls were removed.
- Basketball-Reference and Stathead: terms limit bulk reuse. The older `update-stats.yml` steps stay off behind their permission variables.
- Proof Sports, Spreadsheet Sports, Sleeper, Real, Spotrac, SalarySwish, ESPN: no license for automated reuse was established. SportsDataverse collects from ESPN and publishes under CC BY 4.0; see the open question in `history-data.md`.

## Player search and career profiles
- `public/search/players.json` is the search index; `/player/<NBA person ID>` is the profile. Old codes such as `/player/curryst01` redirect.
- Today the index is the MIT-licensed `nba_api` list: 5,198 names plus 3 current players, every era. It has no appearance dates, so it is a superset of the last-30-seasons rule.
- `careers.yml` (ALL-STAR plan) imports box scores per season, back as far as eligible players' careers go. Each season must match final scores in at least 98% of games. When every season is in, the index narrows to exactly the eligible players, and `data/players/report.json` lists the eligible count and any unmatched name.
- Players who share a name need a line in `data/careers/id-overrides.json` (`"feed ID": NBA ID`); until then they keep a separate feed ID.
- Records, All-Star, All-NBA and All-Defensive honors have no permitted source yet and are stated as missing.

## News
- `data/news/posts.json` holds posts; `lib/news/news.mjs` merges them into stories. `Official` needs an nba.com link or a verified team account. Only an official post's `moves` change a roster, and only when newer than the contract list. `payroll` also needs `termsVerified`.
- Posts are added by hand. X and Instagram automation needs approved API access.

## Known limits
- BPM, VORP and PER have no permitted automatic source, so model scores use the dated values shown on `/data-status`. As games are added, those inputs age.
- The feed does not list starters below its top plan; Sixth Man uses each player's last published share of starts.
- No playoffs, career, all-time, usage or per-100 data yet. Most Improved, Clutch and Coach races have no data or model.
- Contract guarantees, options, expiration and trade eligibility are not in any connected source.
