# Trade Watch

- `lib/trades/situations.ts`: stories written by hand. Every line has a date, a kind (Official or Reported) and a link. Add a moment to `timeline`; give it a `status` when the status changes. Never copy a headline from the feed without opening the report.
- `data/trades/feed.json`: headlines from `scripts/update-trade-news.mjs`, several times a day (scheduled every two hours, but GitHub starts free jobs late). Feeds: Hoops Rumors, CBS Sports, Yahoo Sports. X and Instagram have no free, permitted reader.
- `data/trades/contracts.json`: pay after this season for 194 players, read from Basketball-Reference on 2026-12-24. Options are not marked. Refresh by hand.
- `data/trades/limits.json`: deadline, players who cannot be traded, players traded this month, hard caps.
- `lib/trades/engine.ts`: salary rules, before and after, and the 0 to 100 score. No data and no server code, so the simulator runs it in the browser.
- `lib/trades/data.ts`: finds the fairest legal package for each team.
- Rosters settle a story: once the salary file shows a player on another team, the page stops giving advice. For a player who could be released, the page says he moved and waits for a person to write how.

Limits: draft pick ownership, trade exceptions, no-trade clauses and trade bonuses are not checked. Votes stay on the visitor's device until Supabase is set up.

## Votes

Run `supabase/migrations/0002_trade_votes.sql` once in Supabase, then set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in Vercel (the `NEXT_PUBLIC_` names from Supabase's Connect screen work too). The browser talks only to `/api/votes`. The key can call two functions and cannot read or change the table. One vote per device, so it can be gamed by a determined visitor. The news job reads a total, which keeps a free database awake.
