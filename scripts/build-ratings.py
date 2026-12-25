#!/usr/bin/env python3
"""On-court and off-court ratings from open play-by-play (SportsDataverse hoopR NBA data, CC BY 4.0).

  python3 scripts/build-ratings.py --dir /tmp/sdv --season 2026 --out /tmp/nr
  python3 scripts/build-ratings.py --daily            downloads this season only and writes data/ratings/now.json

Rebuilds who was on the floor for every play: starters from the box score, then every substitution. After the first
period, the five who start a period are the players who act before being sent in, filled from the five who ended the
last one. Points from free throws belong to the ten players on the floor at the foul. A possession belongs to the ten
on the floor when it ends. Games whose rebuilt score is more than four points off the final score are left out and counted.
"""
import argparse, collections, json, os, sys, urllib.error, urllib.request
import pandas as pd

REL = 'https://github.com/sportsdataverse/sportsdataverse-data/releases/download/'
ROLES = ['shooter_player_id', 'assist_player_id', 'block_player_id', 'steal_player_id', 'turnover_player_id', 'foul_player_id', 'rebound_player_id']
COLS = ['game_id', 'season_type', 'game_play_number', 'period_number', 'start_quarter_seconds_remaining', 'clock_minutes', 'clock_seconds', 'type_text', 'team_id', 'score_value', 'scoring_play', 'home_score', 'away_score', 'home_team_id', 'away_team_id', 'possession_number', 'offense_team_id',
        'is_free_throw', 'is_technical', 'is_substitution', 'is_field_goal', 'is_made_shot', 'sub_in_player_id', 'sub_out_player_id', 'ft_number', 'order_index', *ROLES]

def games_of(box):
    """game -> team -> {starters, players, score, minutes, pm}"""
    out = {}
    for r in box.itertuples(index=False):
        g = out.setdefault(int(r.game_id), {'type': int(r.season_type), 'date': str(r.game_date)[:10], 'teams': {}})
        t = g['teams'].setdefault(int(r.team_id), {'start': [], 'who': {}, 'score': int(float(r.team_score)), 'opp': int(r.opponent_team_id), 'code': r.team_abbreviation, 'home': r.home_away == 'home'})
        if r.athlete_id != r.athlete_id: continue
        m = float(r.minutes) if r.minutes == r.minutes and r.minutes not in ('', None) else 0.0
        if m > 0 or not r.did_not_play:
            t['who'][int(r.athlete_id)] = (m, r.plus_minus)
            if r.starter: t['start'].append(int(r.athlete_id))
    return out

SLACK = 4
I = lambda v: int(v) if v == v and v is not None else 0

def rebuild(rows, g):
    a = attempt(rows, g, False)
    if a is None or a[4] == 0: return a and a[:4]
    b = attempt(rows, g, True) # the file's points are off: read them from the running score instead
    best = min((x for x in (a, b) if x), key=lambda x: x[4])
    return best[:4] if best[4] <= SLACK else None

def attempt(rows, g, by_score):
    """One game. Returns None if it cannot be trusted, else stints: list of (home five, away five, seconds, points, possessions)."""
    ids = list(g['teams']); home = next((t for t in ids if g['teams'][t]['home']), ids[0]); away = next(t for t in ids if t != home); T = (home, away)
    side = {}
    for k, t in enumerate(T):
        for p in g['teams'][t]['who']: side[p] = k
    if len(g['teams'][home]['start']) != 5 or len(g['teams'][away]['start']) != 5: return None
    periods = collections.OrderedDict()
    for r in rows: periods.setdefault(r.period_number, []).append(r)
    top = [0, 0]; floor = [list(g['teams'][home]['start']), list(g['teams'][away]['start'])]
    tot = collections.defaultdict(lambda: [0.0, 0, 0, 0, 0]); clutch = collections.defaultdict(lambda: [0, 0, 0, 0, 0, 0, 0]); score = [0, 0]; repairs = 0
    for n, plays in periods.items():
        length = 720 if n <= 4 else 300
        if n > 1:
            seen = [[], []]; came = set(); left = set()
            for r in plays:
                if r.is_substitution:
                    o, i = I(r.sub_out_player_id), I(r.sub_in_player_id)
                    if o in side and o not in came and o not in seen[side[o]]: seen[side[o]].append(o)
                    if i: came.add(i)
                    continue
                if r.is_technical and not r.is_field_goal: continue
                for c in ROLES:
                    p = I(getattr(r, c))
                    if p in side and p not in came and p not in seen[side[p]]: seen[side[p]].append(p)
            for k in (0, 1):
                five = seen[k][:5] if len(seen[k]) > 5 else list(seen[k])
                if len(seen[k]) > 5: repairs += 1
                for p in floor[k]:
                    if len(five) < 5 and p not in five and p not in came: five.append(p)
                if len(five) < 5:
                    for p, _ in sorted(g['teams'][T[k]]['who'].items(), key=lambda x: -x[1][0]):
                        if len(five) < 5 and p not in five and p not in came: five.append(p); repairs += 1
                if len(five) < 5:
                    for p in floor[k]:
                        if len(five) < 5 and p not in five: five.append(p); repairs += 1
                floor[k] = five
        at = length; key = (tuple(sorted(floor[0])), tuple(sorted(floor[1]))); foul = key; poss = None; owner = None; hold = key
        for r in plays:
            now = min(length, max(0, 60 * I(r.clock_minutes) + I(r.clock_seconds)))
            if now < at: tot[key][0] += at - now; at = now
            if r.is_substitution:
                o, i = I(r.sub_out_player_id), I(r.sub_in_player_id); k = side.get(i, side.get(o))
                if k is None: continue
                f = floor[k]
                if i in f: repairs += 1; continue
                if o in f: f[f.index(o)] = i
                else: repairs += 1; f.pop(0); f.append(i)
                key = (tuple(sorted(floor[0])), tuple(sorted(floor[1])))
                continue
            free = r.is_free_throw
            if not free: foul = key
            # possessions: counted for the ten on the floor at the last play that was not a free throw
            q, off = r.possession_number, r.offense_team_id
            if q == q and off == off:
                if poss is not None and q != poss: tot[hold][3 if owner == home else 4] += 1
                poss, owner = q, int(off)
            if not free: hold = key
            late = n >= 4 and now <= 300 and abs(score[0] - score[1]) <= 5
            v = 1 if free else I(r.score_value) # some seasons store free throws as worth 0
            if by_score:
                v = 0
                for k, x in enumerate((I(r.home_score), I(r.away_score)) if I(r.home_team_id) == home else (I(r.away_score), I(r.home_score))):
                    if 0 < x - top[k] <= 4: tot[foul if free else key][1 + k] += x - top[k]; score[k] += x - top[k]; v = x - top[k]
                    top[k] = max(top[k], x)
            elif r.scoring_play and v and r.team_id == r.team_id:
                k = 0 if int(r.team_id) == home else 1
                tot[foul if free else key][1 + k] += v; score[k] += v
            if late:
                p = I(r.shooter_player_id)
                if p in side:
                    c = clutch[p]
                    if free: c[4] += 1; c[3] += 1 if r.scoring_play else 0; c[0] += v if r.scoring_play else 0
                    elif r.is_field_goal: c[2] += 1; c[1] += 1 if r.scoring_play else 0; c[0] += v if r.scoring_play else 0
                a = I(r.assist_player_id); b = I(r.turnover_player_id)
                if a in side: clutch[a][5] += 1
                if b in side: clutch[b][6] += 1
        if poss is not None: tot[hold][3 if owner == home else 4] += 1
        if at > 0: tot[key][0] += at
    # Before 2008 a play is sometimes missing. One lost basket or two is kept; more means the game cannot be trusted.
    return T, tot, clutch, repairs, max(abs(score[0] - g['teams'][home]['score']), abs(score[1] - g['teams'][away]['score']))

def season(pbp, box):
    G = games_of(box); out = {'games': [], 'bad': [], 'check': []}
    num = [c for c in COLS if c in pbp.columns]; pbp = pbp[num].sort_values(['game_id', 'game_play_number'], kind='stable')
    for gid, d in pbp.groupby('game_id', sort=False):
        g = G.get(int(gid))
        if not g or len(g['teams']) != 2: out['bad'].append((int(gid), 'no box score')); continue
        r = rebuild(list(d.itertuples(index=False)), g)
        if r is None: out['bad'].append((int(gid), 'score or starters')); continue
        out['games'].append((int(gid), g, *r))
    out['expected'] = {k: len({i for i, g in G.items() if g['type'] == k and len(g['teams']) == 2}) for k in (2, 3)}
    return out


# ——— NBA Cup finals count for neither the standings nor season averages ———
CUP = {'2023-12-09', '2024-12-17', '2025-12-16', '2026-12-11'}
def code(abbr, end):
    if abbr == 'CHA': return 'CHR' if end <= 2014 else 'CHA'
    if abbr == 'NO': return 'NOH' if end <= 2013 else 'NOP'
    return {'GS': 'GSW', 'NY': 'NYK', 'SA': 'SAS', 'UTAH': 'UTA', 'WSH': 'WAS', 'PHX': 'PHO', 'NJ': 'NJN'}.get(abbr, abbr)
STAT = {'min': 'minutes', 'pts': 'points', 'fg': 'field_goals_made', 'fga': 'field_goals_attempted', 'tp': 'three_point_field_goals_made', 'ft': 'free_throws_made', 'fta': 'free_throws_attempted', 'orb': 'offensive_rebounds', 'drb': 'defensive_rebounds', 'trb': 'rebounds', 'ast': 'assists', 'stl': 'steals', 'blk': 'blocks', 'tov': 'turnovers', 'pf': 'fouls'}

def possessions(t, o):
    one = lambda a, b: a['fga'] + 0.4 * a['fta'] - 1.07 * (a['orb'] / max(1, a['orb'] + b['drb'])) * (a['fga'] - a['fg']) + a['tov']
    return 0.5 * (one(t, o) + one(o, t))

def individual(p, t, o):
    """Dean Oliver's individual offensive and defensive rating, as published by Basketball-Reference. t: his team, o: its opponents."""
    if p['min'] <= 0 or not t['fga'] or not o['fga'] or not o['fta'] or not t['fta']: return None
    f = lambda a, b: a / b if b else 0.0
    share = p['min'] / (t['min'] / 5)
    q = share * 1.14 * f(t['ast'] - p['ast'], t['fg']) + f(t['ast'] / t['min'] * p['min'] * 5 - p['ast'], t['fg'] / t['min'] * p['min'] * 5 - p['fg']) * (1 - share)
    fgp = p['fg'] * (1 - 0.5 * f(p['pts'] - p['ft'], 2 * p['fga']) * q)
    ast = 0.5 * f((t['pts'] - t['ft']) - (p['pts'] - p['ft']), 2 * (t['fga'] - p['fga'])) * p['ast']
    ftp = (1 - (1 - f(p['ft'], p['fta'])) ** 2) * 0.4 * p['fta']
    score = t['fg'] + (1 - (1 - t['ft'] / t['fta']) ** 2) * t['fta'] * 0.4
    orbp = t['orb'] / (t['orb'] + o['trb'] - o['orb']); play = score / (t['fga'] + t['fta'] * 0.4 + t['tov'])
    w = (1 - orbp) * play / ((1 - orbp) * play + orbp * (1 - play))
    cut = 1 - t['orb'] / score * w * play
    sc = (fgp + ast + ftp) * cut + p['orb'] * w * play
    used = sc + (p['fga'] - p['fg']) * (1 - 1.07 * orbp) + (1 - f(p['ft'], p['fta'])) ** 2 * 0.4 * p['fta'] + p['tov']
    made = (2 * (p['fg'] + 0.5 * p['tp']) * (1 - 0.5 * f(p['pts'] - p['ft'], 2 * p['fga']) * q) + 2 * f(t['fg'] - p['fg'] + 0.5 * (t['tp'] - p['tp']), t['fg'] - p['fg']) * ast + p['ft']) * cut + p['orb'] * w * play * t['pts'] / score
    dfg = o['fg'] / o['fga']; dor = o['orb'] / (o['orb'] + t['drb']); fm = dfg * (1 - dor) / (dfg * (1 - dor) + (1 - dfg) * dor)
    stops = p['stl'] + p['blk'] * fm * (1 - 1.07 * dor) + p['drb'] * (1 - fm) + ((o['fga'] - o['fg'] - t['blk']) / t['min'] * fm * (1 - 1.07 * dor) + (o['tov'] - t['stl']) / t['min']) * p['min'] + f(p['pf'], t['pf']) * 0.4 * o['fta'] * (1 - o['ft'] / o['fta']) ** 2
    poss = possessions(t, o); stop = stops * t['min'] / (poss * p['min']); team = 100 * o['pts'] / poss
    per = o['pts'] / (o['fg'] + (1 - (1 - o['ft'] / o['fta']) ** 2) * o['fta'] * 0.4)
    return (100 * made / used if used > 0 else None, used, team + 0.2 * (100 * per * (1 - stop) - team))

def split(games):
    """A team's home games, away games and last ten, each rated with the same formula as its season. Nothing is written for a split without games."""
    games = sorted(games, key=lambda g: g[:2])
    for name, some in (('home', [g for g in games if g[2] == 'home']), ('away', [g for g in games if g[2] == 'away']), ('last10', games[-10:])):
        if not some: continue
        t, o = collections.Counter(), collections.Counter()
        for *_, v, z in some:
            for k in STAT: t[k] += v[k]; o[k] += z[k]
        won = sum(v['pts'] > z['pts'] for *_, v, z in some)
        yield name, [won, len(some) - won, round(possessions(t, o), 1), int(t['pts']), int(o['pts'])]

def summarize(y, pbp, box, link, extra, reg_min=100, po_min=40):
    """Everything the site stores for one season."""
    box = box[box.season_type.isin([2, 3]) & ~((box.season_type == 2) & box.game_date.astype(str).str[:10].isin(CUP))].copy()
    size = box.groupby('game_id').team_id.nunique(); box = box[box.game_id.isin(size[size == 2].index)]
    for k, c in STAT.items(): box[k] = pd.to_numeric(box[c], errors='coerce').fillna(0) if c in box else 0
    box = box[box.team_abbreviation.isin(NBA)]
    o = season(pbp[pbp.game_id.isin(set(box.game_id))], box)
    out = {'season': y, 'players': [], 'teams': [], 'splits': [], 'lineups': [], 'clutch': [], 'coverage': {}}
    for phase, kind in ((0, 2), (1, 3)):
        b = box[box.season_type == kind]
        if not len(b): continue
        # ——— teams and individual ratings, from box scores ———
        game = b.groupby(['game_id', 'team_id'])[list(STAT)].sum(); meta = b.drop_duplicates(['game_id', 'team_id']).set_index(['game_id', 'team_id'])
        T = collections.defaultdict(lambda: collections.Counter()); O = collections.defaultdict(lambda: collections.Counter()); W = collections.Counter(); L = collections.Counter(); names = {}; log = collections.defaultdict(list)
        for (gid, tid), r in game.iterrows():
            m = meta.loc[(gid, tid)]; opp = (gid, int(m.opponent_team_id)); names[tid] = code(m.team_abbreviation, y)
            if opp not in game.index: continue
            v = r.to_dict(); v['tov'] += extra.get((gid, tid), 0); v['pts'] = float(m.team_score); z = game.loc[opp].to_dict(); z['tov'] += extra.get(opp, 0); z['pts'] = float(m.opponent_team_score)
            for k in STAT: T[tid][k] += v[k]; O[tid][k] += z[k]
            (W if v['pts'] > z['pts'] else L)[tid] += 1
            log[tid].append((str(m.game_date)[:10], gid, m.home_away, v, z))
        for tid in sorted(T, key=lambda t: names[t]):
            out['teams'].append([names[tid], y, phase, W[tid], L[tid], round(possessions(T[tid], O[tid]), 1), int(T[tid]['pts']), int(O[tid]['pts'])])
            for name, some in split(log[tid]): out['splits'].append([names[tid], y, phase, name, *some])
        solo = {}
        real = b[b['min'] > 0]
        for (aid, tid), r in real.groupby(['athlete_id', 'team_id'])[list(STAT)].sum().iterrows():
            v = individual(r.to_dict(), T[tid], O[tid])
            if v: solo[(int(aid), int(tid))] = (v, r['min'])
        # Share of his team's possessions he finishes while he plays.
        if phase == 0:
            mine = real.groupby(['athlete_id', 'team_id'])[list(STAT)].sum(); use = collections.defaultdict(lambda: [0, 0])
            for (aid, tid), r in mine.iterrows():
                t = T[tid]; u = use[int(aid)]; u[0] += r['fga'] + 0.44 * r['fta'] + r['tov']; u[1] += r['min'] * (t['fga'] + 0.44 * t['fta'] + t['tov']) / ((W[tid] + L[tid]) * 48)
            out['usage'] = {str(link[str(a)]): round(100 * u[0] / u[1], 1) for a, u in use.items() if u[1] and str(a) in link}
        played = real.groupby(['athlete_id', 'team_id']).game_id.nunique().to_dict()
        # ——— on and off the court, from play-by-play ———
        on = collections.defaultdict(lambda: [0] * 5); whole = collections.defaultdict(lambda: [0] * 4); lines = collections.defaultdict(lambda: [0] * 6); cl = collections.defaultdict(lambda: [0] * 8); seen = 0
        for gid, g, two, tot, clutch, _ in o['games']:
            if g['type'] != kind: continue
            seen += 1; team = [[0] * 4, [0] * 4]; here = [set(), set()]; units = [set(), set()]
            for fives, (sec, ph, pa, qh, qa) in tot.items():
                for k in (0, 1):
                    v = (qh, ph, qa, pa) if k == 0 else (qa, pa, qh, ph); unit = (two[k], fives[k])
                    for i in range(4): team[k][i] += v[i]
                    for p in fives[k]:
                        a = on[(p, two[k])]; a[0] += sec; here[k].add(p)
                        for i in range(4): a[i + 1] += v[i]
                    l = lines[unit]; l[0] += sec; units[k].add(unit)
                    for i in range(4): l[i + 1] += v[i]
            for k in (0, 1):
                for p in here[k]:
                    w = whole[(p, two[k])]
                    for i in range(4): w[i] += team[k][i]
                for u in units[k]: lines[u][5] += 1
            for p, c in clutch.items():
                a = cl[p]; a[7] += 1
                for i in range(7): a[i] += c[i]
        out['coverage'][str(phase)] = [seen, o['expected'][kind]]
        # Play-by-play counts a few possessions fewer than the box-score formula. One factor for the whole league that
        # season puts on-court ratings on the same scale as team ratings.
        rate = {t: sum(possessions(T[t], O[t]) for t in T) for t in (0,)}[0] / max(1, sum(W[t] + L[t] for t in T)); rebuilt = sum(sum(v[3] + v[4] for v in x[3].values()) for x in o['games'] if x[1]['type'] == kind) / max(1, 2 * seen)
        out.setdefault('scale', {})[str(phase)] = round(rate / rebuilt, 4) if rebuilt else 1
        nba = lambda a: link.get(str(a))
        lost = set()
        for (aid, tid) in sorted(set(solo) | set(on), key=lambda x: (names.get(x[1], ''), x[0])):
            i = nba(aid)
            if not i: lost.add(aid); continue
            a, w, s = on.get((aid, tid)), whole.get((aid, tid)), solo.get((aid, tid)); s, mins = s if s else (None, 0)
            row = [int(i), y, phase, names[tid], int(played.get((aid, tid), 0)), round(mins)]
            row += [round(s[0], 1) if s[0] is not None else None, round(s[1], 1), round(s[2], 1)] if s else [None, 0, None]
            row += [round(a[0] / 60), a[1], a[2], a[3], a[4], w[0] - a[1], w[1] - a[2], w[2] - a[3], w[3] - a[4]] if a else []
            out['players'].append(row)
        need = (po_min if phase else reg_min) * 60
        for (tid, five), v in lines.items():
            if v[0] >= need and len(five) == 5 and all(nba(p) for p in five): out['lineups'].append([names[tid], y, phase, sorted(int(nba(p)) for p in five), v[5], round(v[0] / 60), *v[1:5]])
        for p, v in cl.items():
            if v[2] + v[4] and nba(p): out['clutch'].append([int(nba(p)), y, phase, *v])
        if lost: print(y, phase, 'no NBA id', sorted(lost))
    return out
NBA = set('ATL BKN BOS CHA CHI CLE DAL DEN DET GS GSW HOU IND LAC LAL MEM MIA MIL MIN NJ NJN NO NOH NOP NY NYK OKC ORL PHI PHX PHO POR SA SAS SAC SEA TOR UTAH UTA WSH WAS CHR'.split())

def team_turnovers(tb):
    """Shot-clock and other turnovers charged to the team, which no player line has."""
    n = lambda c: pd.to_numeric(tb[c], errors='coerce').fillna(0)
    return dict(zip(zip(tb.game_id.astype(int), tb.team_id.astype(int)), (n('total_turnovers') - n('turnovers')).clip(0, 6)))

# Two players whose ESPN pages the id lists miss.
EXTRA_IDS = {'3036': '200790', '3198': '201191'}

def ids():
    a = json.load(open('data/history/espn-ids.json')); m = json.load(open('data/history/modern-ids.json'))
    return {**a, **{k: v for k, v in m.items() if str(k).isdigit()}, **EXTRA_IDS}

def with_debuts(known, box):
    """Players new to the league are not in the id files yet: match them to the NBA's list by name, when only one player has it."""
    import re, unicodedata
    plain = lambda s: re.sub(r'\s+(jr|sr|ii|iii|iv|v)$', '', re.sub('[^a-z ]', '', unicodedata.normalize('NFD', s).lower())).strip()
    names = collections.defaultdict(list)
    for i, n, *_ in json.load(open('data/players/nba-list.json'))['players']: names[plain(n)].append(str(i))
    new = box[box.athlete_id.notna()].drop_duplicates('athlete_id')
    return {**{str(int(e)): names[plain(n)][0] for e, n in zip(new.athlete_id, new.athlete_display_name) if n and len(names[plain(n)]) == 1}, **known}

if __name__ == '__main__' and '--season' in sys.argv:
    A = argparse.ArgumentParser(); A.add_argument('--dir'); A.add_argument('--season', type=int, nargs='+'); A.add_argument('--out'); a = A.parse_args()
    for y in a.season:
        o = summarize(y, pd.read_parquet(f'{a.dir}/pbp/{y}.parquet'), pd.read_parquet(f'{a.dir}/p{y}.parquet'), ids(), team_turnovers(pd.read_parquet(f'{a.dir}/tb/{y}.parquet')))
        json.dump(o, open(f'{a.out}/{y}.json', 'w')); print(y, len(o['players']), len(o['teams']), len(o['lineups']), o['coverage'], flush=True)

def daily():
    """This season only: download, rebuild, check, write. Nothing is written if a check fails."""
    import datetime, tempfile, time
    day = datetime.date.today(); y = day.year + (day.month >= 10); path = 'data/ratings/now.json'; old = json.load(open(path)); tmp = tempfile.mkdtemp()
    def get(name):
        for n in range(4):
            try: urllib.request.urlretrieve(REL + name, f'{tmp}/x.parquet'); return pd.read_parquet(f'{tmp}/x.parquet')
            except urllib.error.HTTPError as e:
                if e.code == 404: return None
                time.sleep(15 * (n + 1))
            except OSError: time.sleep(15 * (n + 1))
        raise SystemExit(f'could not download {name}')
    box, pbp, tb = get(f'espn_nba_player_boxscores/player_box_{y}.parquet'), get(f'espn_nba_pbp/play_by_play_{y}.parquet'), get(f'espn_nba_team_boxscores/team_box_{y}.parquet')
    if box is None or pbp is None or tb is None: print('no files for', y, 'yet'); return
    o = summarize(y, pbp, box, with_debuts(ids(), box), team_turnovers(tb)); games = sum(t[3] for t in o['teams'] if t[2] == 0)
    if not games: print('no games yet'); return
    done = box[box.season_type.isin([2, 3])]; through = str(done.game_date.astype(str).str[:10].max())
    if old['season'] == y:
        if through < old['through'] or games < sum(t[3] for t in old['teams'] if t[2] == 0): raise SystemExit('fewer games than before: kept the last good file')
        if '--force' not in sys.argv and through == old['through'] and games == sum(t[3] for t in old['teams'] if t[2] == 0): print('nothing new'); return
    bad = [t for t in o['teams'] if t[3] + t[4] >= 10 and not 85 < 100 * t[6] / t[5] < 135]
    if bad or (o['coverage']['0'][0] < 0.85 * o['coverage']['0'][1]): raise SystemExit(f'check failed: {bad} {o["coverage"]}')
    if old['season'] < y: roll(old)
    o = {'through': through, 'updatedAt': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), **o}; json.dump(o, open(path, 'w'), separators=(',', ':')); today(o); print('through', through, games, 'games', o['coverage'])

def today(o):
    """The few numbers the stats and awards pages need, small enough for the browser: usage, ratings, on/off, possessions, close games."""
    f = o['scale']['0']; by = collections.defaultdict(lambda: [0.0] * 13); per = lambda a, b: 100 * a / b if b else None; r1 = lambda v: None if v is None else round(v, 1)
    for r in o['players']:
        if r[2]: continue
        a = by[r[0]]; v = r[9:] if len(r) > 9 else [0] * 9
        if r[6] is not None: a[0] += r[6] * r[7] / 100; a[1] += r[7]
        if r[8] is not None: a[2] += r[8] * r[5]; a[3] += r[5]
        for i in range(8): a[4 + i] += v[i + 1]
    rows = []
    for i, a in sorted(by.items()):
        on, da, xo, xd = per(a[5], a[4] * f), per(a[7], a[6] * f), per(a[9], a[8] * f), per(a[11], a[10] * f)
        od = per(a[0], a[1]); dd = a[2] / a[3] if a[3] else None; net = None if None in (on, da) else on - da; off = None if None in (xo, xd) else xo - xd
        rows.append([i, o['usage'].get(str(i)), r1(od), r1(dd), r1(None if None in (od, dd) else od - dd), r1(net), r1(None if None in (net, off) else net - off), round((a[4] + a[6]) * f / 2)])
    close = sorted((c for c in o['clutch'] if c[2] == 0), key=lambda c: -c[3])[:60]
    json.dump({'season': o['season'], 'through': o['through'], 'fields': ['nbaId', 'usg', 'ortg', 'drtg', 'net', 'onNet', 'onOff', 'poss'], 'rows': rows, 'clutch': [[c[0], *c[3:]] for c in close]}, open('data/ratings/today.json', 'w'), separators=(',', ':'))

def roll(old):
    """A new season has started: last season's rows join the history files."""
    m = json.load(open('data/ratings/meta.json')); y = old['season']
    if m['last'] >= y: return
    for k in ('players', 'teams', 'lineups'):
        f = json.load(open(f'data/ratings/{k}.json')); rows = f.pop('rows') + old[k]
        open(f'data/ratings/{k}.json', 'w').write(json.dumps(f)[:-1] + ',"rows":[\n' + ',\n'.join(json.dumps(r, separators=(',', ':')) for r in rows) + '\n]}\n')
    m['last'] = y; m['coverage'][str(y)] = old['coverage']; m['scale'][str(y)] = old['scale']; m['clutch'][str(y)] = sorted((c for c in old['clutch'] if c[2] == 0), key=lambda c: -c[3])[:60]
    json.dump(m, open('data/ratings/meta.json', 'w'), separators=(',', ':'))

if __name__ == '__main__' and '--daily' in sys.argv: daily()

if __name__ == '__main__' and '--test' in sys.argv:
    D = '/tmp/sdv/'
    for y in map(int, sys.argv[sys.argv.index('--test') + 1:]):
        pb = pd.read_parquet(f'{D}pbp/{y}.parquet')
        bx = pd.read_parquet(f'{D}p{y}.parquet'); o = season(pb, bx)
        ex = near = n = 0; me = []; tm = []; pos = []; rep = 0
        for gid, g, T, tot, cl, repairs in o['games']:
            pm = collections.Counter(); sec = collections.Counter(); rep += repairs > 0
            for (h, a), (s, ph, pa, qh, qa) in tot.items():
                for p in h: pm[p] += ph - pa; sec[p] += s
                for p in a: pm[p] += pa - ph; sec[p] += s
            pos.append(sum(x[3] + x[4] for x in tot.values()) / 2)
            for k, t in enumerate(T):
                for p, (m, v) in g['teams'][t]['who'].items():
                    tm.append(abs(sec[p] / 60 - m))
                    try: v = int(float(str(v).replace('+', '')))
                    except ValueError: continue
                    n += 1; ex += pm[p] == v; near += abs(pm[p] - v) <= 2; me.append(abs(pm[p] - v))
        print(y, 'games', len(o['games']), 'expected', o['expected'], 'bad', collections.Counter(b[1] for b in o['bad']), '| +/- exact', round(ex / max(n, 1), 3), 'within 2', round(near / max(n, 1), 3), 'mean gap', round(sum(me) / max(n, 1), 2), '| minutes gap', round(sum(tm) / len(tm), 2), '| poss', round(sum(pos) / len(pos), 1), 'games with repairs', rep, flush=True)
