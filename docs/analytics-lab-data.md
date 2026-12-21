# Analytics Lab: Proof Sports reference and data provenance

Reviewed 2026-12-20. Proof Sports is an independent fan project. Its site credits Sports Reference LLC / Basketball-Reference. The following pages are methodological references, not feeds:

- https://proofsports.github.io/nba/methodology/
- https://proofsports.github.io/nba/players/
- https://proofsports.github.io/nba/most-valuable/
- https://proofsports.github.io/nba/teams/
- https://proofsports.github.io/nba/awards/
- https://proofsports.github.io/about/

No Proof Sports code, ratings, player tables, game logs, salary tables or images were copied. The later coverage review checks a limited number of individual salary facts against independent sources; see data-coverage-review.md. The public GitHub repository was located, but no LICENSE, LICENSE.md, COPYING or README.md was accessible at its root. No redistribution grant was established. Do not treat public visibility or attribution as permission.

## Provider terms and release gate

- Sports Reference: https://www.sports-reference.com/data_use.html and https://www.sports-reference.com/termsofuse.html restrict bulk use for substitute services and scraping-based websites. Sharing individual facts/tables is not blanket authorization for a comprehensive public database.
- NBA: https://www.nba.com/termsofuse section 9 requires prior consent for comprehensive, regularly updated statistics databases.
- Existing repository snapshots, historical statistics and salaries have source references, not independently verified redistribution rights. Existing content is preserved; audit these rights before public release. No new bulk statistics have been imported by this change.
- The branch's automated current-season statistics and expanded analytics context refresh are gated by repository Actions variables STATS_PROVIDER_PERMISSION_CONFIRMED and ANALYTICS_CONTEXT_PERMISSION_CONFIRMED. Set a variable to true only after confirming the relevant provider permissions for all enabled sources and intended public use. This does not alter the current production branch until merged. Existing snapshots remain visible; the refresh code is retained. Headshot ID maintenance is unchanged and should be reviewed separately.

## Original models

- Player score: weighted midrank percentiles among qualified, complete records. Eight sliders; all weights must sum to 100. The advanced preset is 20% PPG, 15% TS, 10% APG, 10% steals+blocks, 5% RPG, 25% published BPM, 10% MPG and 5% ball security. No score for incomplete active inputs. This is not the Proof Sports model.
- Tiers: percentile of the selected model score, within the same qualified season sample (at least 30 scored players). Thresholds 95, 85, 70, 40, 15. They describe model results, not official honors, verified roles or all-around skill when the scoring preset is selected.
- Derived metrics: 3PA/FGA, FTA/FGA, PTS/(FGA+0.44 FTA), PTS per 36 minutes, AST/TOV, MPG, TOV/(FGA+0.44 FTA+TOV). Zero denominators are unavailable. Published PER/BPM/DBPM/VORP/WS/WS48/USG/on-off/ORtg/DRtg are not reverse-engineered from shooting totals.
- Trends: current PPG and TS minus immediately prior season, at least 20 prior games. Recent form uses five qualifying appearances versus preceding ten (minimum ten minutes per appearance), with +3/-3 PPG thresholds. Complete reconciled game logs required. Historical comparisons are curated and not necessarily league-wide.
- Team power: 65% net-rating percentile + 35% win-rate percentile, requiring all 30 teams. No schedule adjustment or projection is claimed.
- ABO Index: 50 + (availability-weighted model score - cost score)/2. Cost score = 100 × min(1, salary/(0.35 × season cap)); 35% is a fixed analytical reference, not a legal salary maximum. A known cap and matched salary are required. Separately, with at least five matched players, the salary benchmark is the observed salary quantile at the performance percentile (linear interpolation); gap is benchmark minus actual. Cap share and gap/cap use the existing season-specific cap table. This is descriptive, sample-dependent and not a market salary appraisal. No league-wide claim when coverage is incomplete.

## Permission-reviewed data import

data/analytics-approved.json is deliberately empty. The separate reviewed-facts.ts module contains only individually checked public facts, not a permission-reviewed feed or published advanced metric dataset. An authorized operator may add a dataset after confirming redistribution rights and verifying the original source. Each dataset needs season (YYYY–YY), asOf (YYYY-MM-DD), source {label,url}, permission (a non-sensitive evidence reference to a license or written authorization), and players. Each player needs playerId (existing stable ID) and g (same games count as the base snapshot). Optional totals are min, gs, ast, trb, stl, blk, tov. Optional advanced fields are per, bpm, vorp, ws, ws48, dbpm, usg (percentage points 0–100), onOff, ortg, drtg. Optional salary is {amount,team,source,note?}; use same-season actual USD salary, not cap hit or estimated contract value. Optional games are [{id,date,min,pts}], one record per appearance, with unique game IDs, ISO dates and all games present. Their points must reconcile with the base total. Missing values should be omitted, never replaced with zero. Source attribution and as-of dates are displayed. The manifest is a record of review, not an automated license checker.

Validation rejects duplicate player-season keys, malformed source/permission metadata, invalid numeric values and incomplete game logs. Supplemental records join only on exact season, stable player ID and games played. Salary additionally requires the same team and excludes combined traded rows. No scraping or download is performed by this import. Synthetic values belong only in test fixtures.

Run pnpm test, pnpm typecheck, pnpm build and the mobile/desktop smoke suite before merging. CI does not independently certify the source's accuracy or licensing.

