# How the data is checked

`scripts/audit-data.mjs` counts what is on file and what is missing in each part of the site, checks the numbers against each other, and writes `data/quality/report.json`. `/data-status` shows it.

| Command | What it does |
| --- | --- |
| `node --import ./scripts/lib/register.mjs scripts/audit-data.mjs` | Data only |
| `… --site https://…` | Also opens the main pages and a thirtieth of the profiles, and checks photos and source links |
| `… --check` | Fails if any part became less complete than the stored report. CI runs this on every change |

- **Daily:** `.github/workflows/data-quality.yml` runs at 17:23 UTC, after both stats runs, and commits the report. A serious problem marks the run failed, and GitHub emails the owner.
- **Retries:** the stats job and the site checks try three times, waiting longer each time.
- **If a source fails:** nothing is overwritten. The last good numbers stay, the failure is written to `data/feeds/status.json`, and `/data-status` shows it.
- **Fallback:** no second source with permission carries the same box scores for free, so the fallback is the last verified copy, not another site.
- **Gaps are never filled automatically.** A gap is counted and explained until someone adds a sourced figure.

## Labels

| Label | Meaning |
| --- | --- |
| Reported | Published by a linked source |
| Calculated | Added up by ABO from published records |
| Estimated | An ABO or press estimate |
| Not disclosed | Teams keep it private |
| Data unavailable | Could exist, not found yet |

## Read by hand

These have no free feed with permission, so the daily check only reports their age: contracts and injuries (`data/league/current.json`), two-way deals (`data/league/two-way.json`), coaches (`data/league/coaches.json`), news. After each finished season run `scripts/build-award-model.mjs`. The NBA.com MVP ladder (`data/awards/mvp-ladder.json`) is typed in by hand and is ignored after 21 days.
