# Net Rating

Pages: `/net-rating` and `/net-rating/[view]` (eleven sections, listed in `lib/ratings/views.ts`). Library: `lib/ratings/store.ts`.

| File | What it holds | Made by |
| --- | --- | --- |
| `data/ratings/players.json` | One line per player, season, phase and team: counts, never averages | `merge-ratings.py` |
| `data/ratings/teams.json`, `lineups.json`, `meta.json` | Teams, five-man units, coverage, scale factors, pre-1973–74 estimates | `merge-ratings.py` |
| `data/ratings/now.json`, `today.json` | This season; the small file the stats and awards pages load | `build-ratings.py --daily` |

- Daily: `.github/workflows/daily-stats.yml` runs `python scripts/build-ratings.py --daily`. A failed check keeps the last good file, and `audit-data.mjs` reports ratings that fall more than two days behind.
- New season: the first daily run of a season moves the finished season into the history files by itself.
- Full rebuild: `build-ratings.py --season 2003 … --dir <parquet files> --out <folder>`, then `merge-ratings.py --built <folder> --archive <archive> --last <season>`.
- Accuracy check: `build-ratings.py --test 2026` compares rebuilt plus-minus with the official figure.

Limits: on/off, lineups and playoff ratings start in 2002–03, the first season with free play-by-play, and that season has about three in four games. Individual ratings start in 1977–78. Team ratings before 1973–74 are estimates.

Playoff lines: the older archive had filed about 60 playoff lines under the wrong player with a similar name (for example Stephen Jackson's 2003 title run under Jack Stephens). `playoffFixes` in `data/careers/archive-ids.json` lists every correction.
