# NBA Financial History

`/financial-history` and nine parts under it. The list of parts is in `lib/finhist/sections.ts`; menus, search and the sitemap read it.

## Where the data is
| File | What it holds |
| --- | --- |
| `data/finance/luxury-tax.json` | Every tax bill since 2002–03, how precise each one is, and the published totals used to check them |
| `data/finance/forbes.json` | Forbes value, revenue and operating income, 2015–16 to 2024–25. 2025–26 comes from `lib/franchises.ts` |
| `lib/finhist/rules.ts` | Tax rates, brackets, repeater rule, aprons and trade matching by season. No data access, so the calculators use it in the browser |
| `lib/finhist/tax.ts`, `champions.ts`, `jordan.ts`, `money.ts`, `owners.ts`, `records.ts` | Tables worked out from the above and the site's payrolls, salaries, CPI and caps |
| `lib/finhist/events.ts`, `regs.ts` | Written stories, each with sources. `open` holds what the sources do not prove |
| `lib/finhist/photos.ts` | Wikimedia Commons photos with date, credit and license |

## How the tax bills were checked
2002–03 to 2015–16 come from the ShamSports table on Wikipedia, 2016–17 to 2021–22 from Mark Deeks (Forbes) and Spotrac figures, then Sports Business Classroom, Hoops Rumors, Yahoo and MSG Sports' SEC filing. `pnpm test` compares them with Deeks' season and team totals (within $70,000) and runs the formula against 34 published payroll and bill pairs.

Nine cells were corrected from those totals (`precision` 2): Lakers 2003–04, Mavericks 2002–03, Blazers 2010–11 and 2018–19, Nets 2014–15, Jazz 2020–21, Celtics 2018–19, Rockets 2015–16, Cavaliers 2017–18.

## Each year
1. After June 30, add the season's bills to `luxury-tax.json` and a source in `tax.ts`.
2. In October, add the finished season to `forbes.json` when the new Forbes list replaces it in `lib/franchises.ts`, and extend `LISTS` in `money.ts`.
3. When the Lakers sale is approved, move `PENDING_SALE` into the sales list.
