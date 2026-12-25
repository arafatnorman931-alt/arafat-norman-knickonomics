#!/usr/bin/env python3
"""How much of his pace does a player keep to the end of a season? Counted from every regular season on file.

For each season since 2022-23 (stars missed fewer games before that, so older seasons made the estimates too high), at several points of the schedule, this takes every regular player's average so far
and divides what he really added in the rest of the season by
what that pace would have given had he played every game left. The spread of that share is what the record races
on the site use for their estimates. Shortened seasons are left out.

    python3 scripts/build-race-odds.py /tmp/log.csv          # writes data/records/race-odds.json
    python3 scripts/build-race-odds.py /tmp/log.csv --test   # learns from old seasons, checks on newer ones
"""
import json, sys
from pathlib import Path
import numpy as np
import pandas as pd

STATS = ['pts', 'trb', 'ast', 'stl', 'blk', 'tp']
LEFT = [70, 60, 50, 40, 30, 20, 10, 5]           # team games left
SHORT = {2012, 2020, 2021}
SINCE = 2023
Q = np.arange(0, 101, 2)

def cases(path):
    d = pd.read_csv(path, usecols=['id', 'end', 'phase', 'date', 'game_id', 'team', 'min'] + STATS)
    d = d[(d.phase == 0) & (d['min'] > 0)]
    games = d.groupby(['id', 'end']).size()
    out = []
    for end, s in d.groupby('end'):
        if end in SHORT: continue
        t = s[['team', 'date']].drop_duplicates().sort_values(['team', 'date'])
        t['n'] = t.groupby('team').cumcount() + 1
        total = t.groupby('team').n.max()
        s = s.merge(t, on=['team', 'date']).sort_values(['id', 'date'])
        for left in LEFT:
            dates = {}                              # the day each team reached this point
            for team, g in t.groupby('team'):
                k = total[team] - left
                dates[team] = g.date.iloc[k - 1] if k > 0 else ''
            cut = max(dates.values())
            for pid, g in s.groupby('id'):
                was = g[g.date <= cut]
                if len(was) < 5: continue
                team = was.team.iloc[-1]; day = dates[team]; was = g[g.date <= day]
                played = total[team] - left
                if len(was) < max(5, played / 3) or was['min'].mean() < 20: continue
                past = [games.get((pid, end - k)) for k in (1, 2)]
                past = [min(82, x) for x in past if x is not None]
                share = min(1, (min(len(was), played) + sum(past)) / (played + 82 * len(past)))
                rest = g[g.date > day]
                for k in STATS:
                    rate = was[k].mean()
                    if rate < {'pts': 12, 'trb': 4, 'ast': 3, 'stl': .8, 'blk': .6, 'tp': 1.2}[k]: continue
                    out.append((end, left, k, share, rest[k].sum() / (rate * left)))
    return pd.DataFrame(out, columns=['end', 'left', 'stat', 'share', 'kept'])

def group(share): return 2 if share >= .88 else 1 if share >= .72 else 0
def table(c):
    c = c.assign(g=c.share.map(group))
    return {k: {str(l): [[round(float(x), 3) for x in np.percentile(c[(c.stat == k) & (c.left == l) & (c.g == g)].kept, Q)] for g in range(3)] for l in LEFT} for k in STATS}, c

save = Path('/tmp/race-cases.pkl'); c = pd.read_pickle(save) if save.exists() and '--saved' in sys.argv else cases(sys.argv[1])
if '--saved' not in sys.argv: c.to_pickle(save)
if '--test' not in sys.argv: c = c[c.end >= SINCE]
if '--test' in sys.argv:
    old, _ = table(c[(c.end >= 2022) & (c.end <= 2024)]); new = c[c.end > 2024].assign(g=lambda x: x.share.map(group))
    rows = []
    for need in np.arange(.3, 1.25, .05):
        for r in new.itertuples():
            q = old[r.stat][str(r.left)][r.g]
            rows.append((1 - np.interp(need, q, Q / 100), r.kept >= need))
    p, y = map(np.array, zip(*rows))
    print(f'{len(new)} cases from {new.end.min()} on')
    for lo in range(0, 100, 10):
        m = (p >= lo / 100) & (p < (lo + 10) / 100 + (lo == 90)); print(f'said {lo}-{lo+10}%: {100 * p[m].mean():.0f}% on average, happened {100 * y[m].mean():.0f}% of {m.sum()}')
    print('average miss', round(100 * np.mean([abs(p[(p >= a) & (p < a + .1)].mean() - y[(p >= a) & (p < a + .1)].mean()) for a in np.arange(0, 1, .1)]), 1), 'points')
else:
    t, c = table(c)
    n = {str(l): int(len(c[(c.left == l) & (c.stat == 'pts')])) for l in LEFT}
    Path(__file__).parent.parent.joinpath('data/records/race-odds.json').write_text(json.dumps({'about': __doc__.split('\n')[0], 'seasons': [int(c.end.min()), int(c.end.max())], 'groups': [.72, .88], 'cases': n, 'table': t}, separators=(',', ':')) + '\n')
    print(n, len(c)); print({g: t['pts']['50'][g][25] for g in range(3)})
