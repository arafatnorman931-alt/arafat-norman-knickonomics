# A Basketball Omnia development plan

Living plan so work can resume in any future session. Update the **Status** column whenever a
feature moves. Statuses: ✅ Completed · 🟡 In progress / partial · ⏳ Pending · ⛔ Blocked (reason given).

Ground rules (apply to everything below)
- Preserve all existing features; never fabricate statistics; label every figure's source.
- Missing data is "unavailable", never zero; partial datasets are labelled partial.
- Mobile + desktop tested (CI smoke tests at 390px and 1366px); reduced-motion respected.
- No paid APIs; no Higgsfield credits spent without the owner's explicit approval.
- Work on a feature branch; open/update a PR; never merge without approval.

Last updated: 2026-12-14 (branch `feature/fifty-forty-ninety-and-financial-db`, PR #5)

**2026-12-21:** current-season data unified and a licensed live feed added; see [live-data.md](live-data.md), which supersedes the live-data, awards and leaderboard rows below.

## Phase 1 — Financial database + 50–40–90 (PR #5)

| Feature | Status | Notes |
| --- | --- | --- |
| 30-season championship rosters, salaries, payrolls, CPI | ✅ | PRs #2–#4 |
| Cap-adjusted salaries (cap history 1984–85 → 2026–27) | ✅ | `lib/salary-cap.ts` |
| Team logos + player headshots with fallbacks | ✅ | Headshot IDs fill on first daily run |
| 50–40–90 Club page (members, near misses, active, race, profiles, compare) | ✅ | `/fifty-forty-ninety` |
| Temporary ranking formula | ✅ | Replace when the reference video's method is supplied |
| Daily stats workflow + CI | ✅ | `.github/workflows/` |
| Remaining 30 unverified title-team salaries | ⛔ | Need manual lookup (buyouts, two-way conversions, 1990s) |

## Phase 2 — Expanded plan (requested 2026-12-14)

### 1. The Analytic Breakers (signature section)
| Item | Status | Notes |
| --- | --- | --- |
| `/analytic-breakers` section, player roster, profiles | ✅ | 22 players from the artwork manifest |
| Asset manifest (names, IDs, seasons, teams, headlines, verified stats, prompts, asset paths) | ✅ | `data/artwork/manifest.json` |
| Coded cinematic banner (3:1 desktop, responsive mobile) used until generated art exists | ✅ | Team colours, headshot, verified stats only |
| Higgsfield-generated banners | ✅ | 2026-12-15: regenerated as photorealistic seamless composites at the owner's request (feathered edges, gradient masks, atmospheric smoke; no panels or cutouts); the site also feathers each banner into the page with CSS masks. 21 of 22 players fully composited; Kobe Bryant and Magic Johnson (mobile) keep the plain photoreal version because the provider refused the composite. Kevin Durant shows his OKC, Golden State and Brooklyn primes (no Phoenix). Michael Jordan's realistic banner was made on a second model (Nano Banana) after the default refused it; LeBron James was made the same way. All 22 players now have realistic banners. Published only after the OCR text check in `.github/workflows/artwork.yml` passes or the owner sets `reviewed: true` |
| Verified stats/headlines for featured players | 🟡 | Each fact has a source in the manifest; unverified facts are hidden |

### 2. Personalised artwork (Harden, Curry, Jordan, LeBron, Paul, Kobe + 16 more)
| Item | Status | Notes |
| --- | --- | --- |
| Prompts written per player | ✅ | In manifest; generic "philosophy" template for every player |
| Images generated | 🟡 | 21/22 generated; see the row above |

### 3. Kobe Bryant interactive Black Mamba headshot
| Item | Status | Notes |
| --- | --- | --- |
| Click-triggered snake frame (emerge → wrap → hold; breathing; tongue flick) | ✅ | Coded SVG animation; Kobe never animated; reduced-motion shows the finished frame |
| Higgsfield transparent snake asset | 🟡 | Generated (GIF) and stored at `/artwork/bryanko01/mamba.gif`; the interaction keeps the coded SVG because a looping GIF would keep circling, which the spec forbids |

### 4. Historical player eras
| Item | Status | Notes |
| --- | --- | --- |
| Era selector changing banner theme, team colours, jersey number, season stats | 🟡 | For players with verified season data in the repo |
| Era salary / contract / awards | 🟡 | Shown where verified data exists; otherwise "unavailable" |
| Era-specific generated banners (rookie, prime, MVP, title, record) | ⛔ | Approval required |

### 5. Live NBA statistics center
| Item | Status | Notes |
| --- | --- | --- |
| `/stats` page with live scores (server route proxying NBA's public live-data JSON, short cache) | 🟡 | Last update time + delayed-data label |
| Box scores | 🟡 | Same source |
| Current-season player leaderboards (totals / per game) | 🟡 | From daily data file |
| Standings, schedules, team stats, advanced stats, playoffs | ⏳ | Needs additional free sources in the daily job |
| 30/40/50/60/70-point game leaderboards (current + historical) | ⏳ | Needs game logs (daily job) and verified historical lists |
| Double-doubles, triple-doubles, milestones | ⏳ | Needs game logs |

### 6. NBA award races (current)
| Item | Status | Notes |
| --- | --- | --- |
| Award pages framework, eligibility rules | ✅ | `/awards`; all 13 awards listed, eligibility notes |
| Analytical rankings | ⏳ | Needs fuller current-season stats in daily job |
| Expert rankings, weekly changes | ⏳ | Needs a permitted expert-ladder source + weekly snapshots |
| Official vs expert vs analytical vs fan votes clearly separated | ✅ | Label system in `lib/awards` |

### 7. Historical award voting
| Item | Status | Notes |
| --- | --- | --- |
| Vote-share engine: points ÷ all points distributed, largest-remainder to 0.01%, sums to exactly 100.00% only for complete records | ✅ | `lib/awards/percentages.ts`, tested |
| Voting data | 🟡 | MVP + ROY for 2015–16, 2023–24, 2024–25, 2025–26 (all verified complete). Other awards' tables are not readable from the source page by the fetch tool; add seasons in `lib/awards/history.ts` |
| Leaderboards (most awards, runner-ups, top-3, closest races, largest margins, career support) | 🟡 | Computed from loaded seasons only; coverage stated |

### 8. Community voting
| Item | Status | Notes |
| --- | --- | --- |
| Supabase schema (polls, votes, unique per user, RLS, results view) | ✅ | `supabase/migrations/` |
| Client: auth, vote, change vote, live shared results, largest-remainder percentages | ✅ | No extra npm packages (REST) |
| Live in production | ⛔ | Owner must create a Supabase project and set `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` |

### 9. 50–40–90 expansion
| Item | Status | Notes |
| --- | --- | --- |
| Past misses → makes needed, threes counted as field goals, no double counting | ✅ | |
| Consecutive future makes needed | ✅ | |
| Greatest shooters who never qualified | ✅ | |
| Exact totals vs rounded percentages shown | ✅ | |
| Era-specific historical minimums | 🟡 | Today's rule applied to near misses; official list follows each era's rule (e.g. Nowitzki 2006–07). Era table still to be sourced |

### 10. Analytical player comparisons
| Item | Status | Notes |
| --- | --- | --- |
| Shooting, salary, CPI, cap % comparisons | ✅ | Existing pages |
| Career / prime / peak stretches / playoffs / awards / era-adjusted | ⏳ | Needs fuller player data |

### 11. Higgsfield pipeline
| Item | Status | Notes |
| --- | --- | --- |
| Manifest + prompt builder script (`scripts/artwork.mjs`) | ✅ | Prints prompts and cost plan; generation is manual and approval-gated |
| Optimised responsive assets (WebP, 3:1 + mobile crop) | ✅ | `scripts/process-artwork.py` via the artwork workflow |
| "Illustrative artwork" labels | ✅ | Rendered on every generated banner |

## Blockers needing the owner
1. Review any banner whose OCR text check fails (Actions → Process artwork summary); set `assets.reviewed: true` in the manifest to publish it. Era-variant banners are not generated yet (needs a further approval).
2. Create a Supabase project and add the two env vars in Vercel/Netlify; run the SQL migration.
3. Reference video methodology for the 50–40–90 ranking.
