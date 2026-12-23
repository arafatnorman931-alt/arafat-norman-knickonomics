#!/usr/bin/env python3
"""Joins the seasons from build-ratings.py with older ones from the DatabaseBasketball archive.

  python3 scripts/merge-ratings.py --built /tmp/nr --archive /tmp/archive --last 2026

Writes data/ratings/{players,teams,lineups,meta}.json. Team ratings need turnovers, offensive rebounds and opponent
totals, on file from 1973–74; individual ratings need player turnovers too, from 1977–78. Earlier team ratings are
estimates: possessions are read off shots and free throws with a ratio fitted on seasons where the truth is known.
"""
import argparse, csv, glob, importlib.util, json, os, collections, statistics as st
A = argparse.ArgumentParser(); A.add_argument('--built'); A.add_argument('--archive'); A.add_argument('--last', type=int); a = A.parse_args()
sp = importlib.util.spec_from_file_location('b', os.path.join(os.path.dirname(__file__), 'build-ratings.py')); B = importlib.util.module_from_spec(sp); sp.loader.exec_module(B)
def rows(name):
    f = [x for x in glob.glob(a.archive + '/**/' + name + '.*', recursive=True) if x.endswith(('.txt', '.csv'))][0]
    return list(csv.DictReader(open(f, encoding='utf-8-sig')))
n = lambda v: float(v or 0)
CODE = json.load(open('data/history/teams.json'))['names']; ids = json.load(open('data/careers/archive-ids.json')); flat = {}
def walk(o):
    for k, v in o.items():
        if isinstance(v, dict): walk(v)
        elif isinstance(v, (int, str)) and str(v).isdigit(): flat[k.strip().upper()] = int(v)
walk(ids)
FIRST_PBP = 2003
teams, players, est = [], [], []
T = {}
for r in rows('team_season'):
    if r['leag'] != 'N': continue
    y = int(r['year']) + 1; side = lambda p: {'pts': n(r[p + '_pts']), 'fg': n(r[p + '_fgm']), 'fga': n(r[p + '_fga']), 'tp': n(r[p + '_3pm']), 'ft': n(r[p + '_ftm']), 'fta': n(r[p + '_fta']), 'orb': n(r[p + '_oreb']), 'drb': n(r[p + '_dreb']), 'trb': n(r[p + '_reb']), 'ast': n(r[p + '_asts']), 'stl': n(r[p + '_stl']), 'blk': n(r[p + '_blk']), 'tov': n(r[p + '_to']), 'pf': n(r[p + '_pf'])}
    t, o = side('o'), side('d'); w, l = int(n(r['won'])), int(n(r['lost'])); T[(y, r['team'].strip())] = (t, o, w, l)
full = {k for k, (t, o, w, l) in T.items() if t['tov'] and t['orb'] and o['fga'] and o['orb'] and o['tov']}
print('team seasons with everything', min(y for y, _ in full), 'to', max(y for y, _ in full), len(full))
# ——— The ratio of possessions to shots and free throws, and how good it is where the truth is known ———
ratio = lambda k: B.possessions(*T[k][:2]) / (T[k][0]['fga'] + 0.44 * T[k][0]['fta'])
fit = st.mean(ratio(k) for k in full if 1974 <= k[0] <= 1980)
def guess(k):
    t, o, w, l = T[k]; return fit * (t['fga'] + 0.44 * t['fta'])
err = []
for k in full:
    if 1974 <= k[0] <= 1980:
        t, o, w, l = T[k]; p, q = B.possessions(t, o), guess(k); err.append((100 * t['pts'] / q - 100 * t['pts'] / p, 100 * o['pts'] / q - 100 * o['pts'] / p, 100 * (t['pts'] - o['pts']) / q - 100 * (t['pts'] - o['pts']) / p))
mae = [round(st.mean(abs(e[i]) for e in err), 2) for i in range(3)]; print('estimate, average miss (offense, defense, net)', mae, 'on', len(err), 'team seasons; ratio', round(fit, 4))
for (y, c), (t, o, w, l) in sorted(T.items()):
    if y >= FIRST_PBP: continue
    if (y, c) in full: teams.append([c, y, 0, w, l, round(B.possessions(t, o), 1), int(t['pts']), int(o['pts'])])
    elif t['fga'] and o['pts']: est.append([c, y, 0, w, l, round(guess((y, c)), 1), int(t['pts']), int(o['pts'])])
lost = collections.Counter()
split = {(r['ilkid'].strip(), r['year']) for r in rows('player_regular_season') if r['team'].strip() != 'TOT'}
CLUBS = {('HOWARJU01', 2002): ('WAS', 'DAL')} # the archive has only his combined line, so his two teams are averaged
for r in rows('player_regular_season'):
    y = int(r['year']) + 1
    if r['leag'] != 'N' or y < 1978 or y >= FIRST_PBP: continue
    k = (y, r['team'].strip()); two = CLUBS.get((r['ilkid'].strip().upper(), y)); i = flat.get(r['ilkid'].strip().upper())
    if two and k[1] == 'TOT':
        x, z = T[(y, two[0])], T[(y, two[1])]; mean = lambda p, q: {s: (p[s] + q[s]) / 2 for s in p}; T[k] = (mean(x[0], z[0]), mean(x[1], z[1]), 41, 41); full.add(k)
    if k not in full or not i: lost[(y, r['team'].strip()) if k not in full else 'id'] += 1; continue
    t, o, w, l = T[k]; t = {**t, 'min': (w + l) * 240.0}
    p = {'min': n(r['minutes']), 'pts': n(r['pts']), 'fg': n(r['fgm']), 'fga': n(r['fga']), 'tp': n(r['tpm']), 'ft': n(r['ftm']), 'fta': n(r['fta']), 'orb': n(r['oreb']), 'drb': n(r['dreb']), 'ast': n(r['asts']), 'stl': n(r['stl']), 'blk': n(r['blk']), 'tov': n(r['turnover']), 'pf': n(r['pf'])}
    v = B.individual(p, t, o)
    players.append([i, y, 0, two[1] if two else k[1], int(n(r['gp'])), round(p['min']), *([round(v[0], 1) if v[0] is not None else None, round(v[1], 1), round(v[2], 1)] if v else [None, 0, None])])
print('older player rows', len(players), 'left out', dict(lost))
lineups, meta = [], {'coverage': {}, 'scale': {}, 'clutch': {}}
for y in range(FIRST_PBP, a.last + 1):
    o = json.load(open(f'{a.built}/{y}.json')); teams += o['teams']; players += o['players']; lineups += o['lineups']
    meta['coverage'][y] = o['coverage']; meta['scale'][y] = o['scale']
    if y >= 2023: meta['clutch'][y] = sorted((c for c in o['clutch'] if c[2] == 0), key=lambda c: -c[3])[:60]
os.makedirs('data/ratings', exist_ok=True)
# Early box-score files miss a few games. Records shown are the official ones; the ninth number is the games the rating covers.
official = json.load(open('data/history/teams.json'))['seasons']
for t in teams:
    o = official.get(f'{t[1]}|{t[0]}')
    if t[2] == 0 and o and list(t[3:5]) != o[:2]: n0 = t[3] + t[4]; t[3:5] = o[:2]; t.append(n0)
def write(name, head, l): open(f'data/ratings/{name}.json', 'w').write(json.dumps(head, ensure_ascii=False)[:-1] + ',"rows":[\n' + ',\n'.join(json.dumps(r, separators=(',', ':')) for r in l) + '\n]}\n')
write('players', {'fields': ['id', 'end', 'phase', 'team', 'g', 'min', 'ortg', 'usedPoss', 'drtg', 'onMin', 'onOff', 'onPts', 'onDef', 'onAgainst', 'offOff', 'offPts', 'offDef', 'offAgainst']}, sorted(players, key=lambda r: (r[1], r[2], r[3], r[0])))
write('teams', {'fields': ['team', 'end', 'phase', 'w', 'l', 'poss', 'pts', 'against', 'gamesCovered']}, teams)
write('lineups', {'fields': ['team', 'end', 'phase', 'ids', 'g', 'min', 'off', 'pts', 'def', 'against']}, lineups)
open('data/ratings/meta.json', 'w').write(json.dumps({'last': a.last, 'firstPbp': FIRST_PBP, 'firstTeams': min(y for y, _ in full), 'firstPlayers': 1978, 'estimate': {'ratio': round(fit, 4), 'miss': mae, 'tested': len(err), 'rows': est}, **meta}, separators=(',', ':')) + '\n')
print({k: os.path.getsize(f'data/ratings/{k}.json') // 1024 for k in ('players', 'teams', 'lineups', 'meta')}, 'KB', len(players), len(teams), len(lineups))
