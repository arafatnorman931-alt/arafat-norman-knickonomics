# Records, milestones and the Record Books

**What it does.** Every morning `scripts/build-records.mjs` replays this season's box scores through `lib/records/engine.mjs` and writes `data/records/now.json`: everything that happened, and everything that is close. No player is named in the engine. The same rules ran once over 2001–02 to 2025–26 to make the archive.

| File in `data/records` | What it holds | Changes |
| --- | --- | --- |
| `now.json`, `summary.json` | This season: events, what is close, runs, counts | Daily |
| `archive.json` | Events since 2001–02 (score 50 and up) | Yearly |
| `memory.json`, `counts.json`, `teams.json`, `games.json` | Where the replay starts: runs, game counts, franchise totals, big games | Yearly |
| `marks.json` | Published all-time marks from before 2001–02 | By hand, with a source |
| `performances.json`, `team-games.json` | Every listed game and team mark since 2001–02 | Yearly |
| `boards.json` | Names of the Record Books, for site search | Daily |

| `rare.json` | Rookie, age, perfect-shooting and team records since 2001–02 | Yearly |
| `confirmed.json` | Feats announced on nba.com before the box score arrives; ignored once it does | By hand, with a source |

**History Being Made.** `lib/records/stories.ts` picks the featured stories. `comboOf` finds players high on two career lists at once.
`data/media/posts.json` holds Instagram and Threads posts to embed: add the address, source, date, player ID and statistic.
`media.yml` collects video titles from the YouTube channels of the NBA, ESPN, Bleacher Report and House of Highlights. YouTube often answers GitHub with 503; a free `YOUTUBE_API_KEY` repository secret makes it dependable.
Instagram has no free, permitted way to search other accounts' posts, so those are added by address.

**All-time top 50 posters.** `lib/records/posters.ts` lists them and `components/records/leader-poster.tsx` draws them, from the Record Books tables. To add one, add a board ID. Do not add boards that start in 2001–02: they are not all-time.
`data/careers/playoff-published.json` holds published playoff totals for careers the files cannot add up.

**Races.** `lib/records/races.ts` asks the questions and works out the chances from `data/records/race-odds.json`. Once a year, after a season ends: `python3 scripts/build-race-odds.py /tmp/log.csv`, and add `--test --saved` to check it on seasons it has not seen. `data/awards/mvp-ladder.json` is typed in by hand and hides itself after 21 days.

**Every statement opens its list.** `eventLinks` in `lib/records/store.ts` gives each kind of event its list, once, for all players. A new kind of event needs one line there. `lib/records/links.ts` builds the address and cuts a sentence into linked phrases (`marks`), `components/records/say.tsx` draws them, and `lib/records/focus.ts` finds the player and works out who is around him. `scripts/test.mjs` follows the links, and fails if a list is missing, a player is not on it, or “n games by u players” differs from what opens.
Lists can also be built from the address: `feat-pts40-trb10` (games), `who-pts40-trb10` (players), `over-pts-30000`, `with-pts30000-ast5000`, `both-10-pts-ast`, `combo-pts25-trb10-ast5` (seasons), `one-p40`. A list of games is offered only when `isListed` in `engine.mjs` guarantees that every such game is on file.
`performances.json` and `team-games.json` hold those games. The daily job adds this season's to `now.json`.

**One of a kind.** `lib/records/unique.ts` holds the rules. An entry shows only while exactly one player meets it.

**Pages.** Home (History in the Making, Witnessing Greatness), `/records`, `/record-books`, and two sections on every player page.

**Safe to repeat.** Events have a key made of date, player, kind and mark. The season is replayed from its first game each time, so nothing is announced twice and a corrected box score corrects the event. If the job fails, yesterday's file stays and the data check reports it.

**Once a year**, after a season is added to the archive:

    python3 scripts/build-game-log.py        # needs the SportsDataverse player box files
    node --max-old-space-size=6000 --import ./scripts/lib/register.mjs scripts/build-records.mjs --past /tmp/log.csv --archive <DatabaseBasketball data folder>
    node --import ./scripts/lib/register.mjs scripts/build-records.mjs --rare /tmp/log.csv
    node --import ./scripts/lib/register.mjs scripts/build-records.mjs --lists /tmp/log.csv
    pnpm test

**Sources.** SportsDataverse box scores (CC BY 4.0), the DatabaseBasketball archive, Wikipedia record lists, champions and All-Stars (CC BY-SA), ESPN's list of scoring streaks (facts only), NBA.com's list of All-Star MVPs. Cost: $0.

**Known limits**

- Counts of games, streaks, single-game lists, games won and Finals totals begin in 2001–02. Published records fill in the top of some lists.
- Updated each morning, not during games. The cards move live only if a feed with player statistics is connected.
- No points by quarter or half, and no Olympic medals.
- Ages and games to a milestone are estimated inside a season for older careers.
- Seasons before 2010–11 are corrected from `data/careers/corrections.json` (run `node scripts/fix-career-totals.mjs` after an import). A few career totals are still one or two off; the file lists them under `open`.
- 403 of about 12,000 season lines differ slightly between the box scores and the season files. Career totals restart from the season files each year, so the gap cannot grow.

**Ask ABO.** `lib/ask/links.ts` gives each answer its lists after it is built, from the question's plan. `proof` is the whole list behind the title, `marks` are phrases in the text and a table row's `to` holds the cells that open a list. A number is only a link when the list shows the same number for that player; otherwise it stays plain text. Salaries, scores, trades and ratings have no historical list, so they have no link.

**Franchise totals.** `data/records/teams.json` starts from box scores, and a few are missing. `settleTeams` in `scripts/build-records.mjs` replaces each season a player spent with one team by his season totals. `--past` does it by itself; `--teams /tmp/log.csv` corrects an older file. Seasons split between teams keep the box-score sum, and the page says so.

**Awards and News.** `lib/awards/lists.ts` names the list behind each award; a new award needs one line there and one `honor(...)` board. `lib/awards/lines.ts` marks the averages in the vote tables that agree with a list of seasons. `lib/news/history.ts` adds a line from each player's checked facts under a story; it says nothing for a player with none, or with only a place past 50th.

**Combined feats.** `lib/records/mix.mjs` compares every big game with every earlier one since 2001–02, for each pair or trio of round numbers (40 points and 15 assists), and reports the youngest, the oldest and the first three players of a team to do it. It says nothing unless five players have done it before, or when a birthday is missing. `--rare` builds the past; the daily job adds this season. ABO's count cannot reach before 2001–02, so a card says “since 2001–02” unless `confirmed.json` holds an nba.com article for that night with `all`.
