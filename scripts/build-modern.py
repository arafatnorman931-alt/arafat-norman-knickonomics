#!/usr/bin/env python3
"""Builds the seasons after the DatabaseBasketball archive from SportsDataverse's open box scores (CC BY 4.0).

  python3 scripts/build-modern.py --dir /tmp/sdv

--dir holds player_box (p2002.parquet …), player_season_stats (ps….parquet), nba_player_crosswalk (cw….parquet)
and player_core files from the sportsdataverse-data releases. Adds season rows to
public/careers-archive, team seasons and player details to data/history, and writes data/history/games.json (career
highs, triple- and double-doubles). Run it after scripts/import-archive.mjs, then build-player-index.mjs.
Same row order as scripts/import-archive.mjs. Needs pandas and pyarrow. Same input, same output.
"""
import argparse, glob, json, re, unicodedata
import pandas as pd

ap = argparse.ArgumentParser(); ap.add_argument('--dir', required=True); ap.add_argument('--first', type=int, default=2011); ap.add_argument('--last', type=int, default=2026); ap.add_argument('--quiet', action='store_true')
A = ap.parse_args(); D = A.dir.rstrip('/') + '/'
ALL_STAR = {'CAN', 'CHK', 'DUR', 'EAST', 'GIA', 'KEN', 'LEB', 'SHQ', 'STARS', 'STE', 'STRIPES', 'USA', 'WEST', 'WORLD'}
RISING = {401018033, 401098038, 401197814}  # USA v World rookie games, not the All-Star Game
CUP = {'2023-12-09', '2024-12-17', '2025-12-16'}  # NBA Cup finals do not count in season statistics
F = {'g': None, 'min': 'minutes', 'pts': 'points', 'trb': 'rebounds', 'ast': 'assists', 'stl': 'steals', 'blk': 'blocks', 'tov': 'turnovers', 'fg': 'field_goals_made', 'fga': 'field_goals_attempted', 'tp': 'three_point_field_goals_made', 'tpa': 'three_point_field_goals_attempted', 'ft': 'free_throws_made', 'fta': 'free_throws_attempted', 'orb': 'offensive_rebounds', 'drb': 'defensive_rebounds', 'pf': 'fouls'}
COL = list(F)
fold = lambda s: re.sub(r'\s(jr|sr|ii|iii|iv|v)$', '', re.sub(r'[^a-z ]', '', unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode().lower().replace('-', ' ')).strip())
def code(abbr, end):
    if abbr == 'CHA': return 'CHR' if end <= 2014 else 'CHA'
    if abbr == 'NO': return 'NOH' if end <= 2013 else 'NOP'
    return {'GS': 'GSW', 'NY': 'NYK', 'SA': 'SAS', 'UTAH': 'UTA', 'WSH': 'WAS', 'PHX': 'PHO', 'NJ': 'NJN'}.get(abbr, abbr)

site = json.load(open('data/players/nba-list.json'))['players']; names = {str(i): n for i, n, _ in site}
box = pd.concat([pd.read_parquet(f) for f in sorted(glob.glob(D + 'p20*.parquet'))], ignore_index=True)
box = box[box.athlete_id.notna()].copy(); box['aid'] = box.athlete_id.astype(int)
stars_rows = box[box.team_abbreviation.isin(ALL_STAR) & ~box.game_id.isin(RISING)]
real = box[~box.team_abbreviation.isin(ALL_STAR) & box.season_type.isin([2, 3])].copy()
cup = real[real.game_date.astype(str).isin(CUP) & (real.season_type == 2)].game_id.unique(); real = real[~real.game_id.isin(cup)]
print('NBA Cup finals left out:', list(cup))

# ——— ESPN id → NBA id: the published crosswalk first, then one name on the site's own list ———
cw = pd.concat([pd.read_parquet(f) for f in sorted(glob.glob(D + 'cw*.parquet'))], ignore_index=True)
cw = cw[cw.nba_player_id.notna() & cw.espn_athlete_id.notna()]
vote = cw.groupby(['espn_athlete_id', 'nba_player_id']).size().reset_index(name='n').sort_values('n', ascending=False)
link, notes = {}, []
by = {}
for i, n in names.items(): by.setdefault(fold(n), []).append(i)
espn_name = real.sort_values('game_date').groupby('aid').athlete_display_name.last().to_dict()
played = set(real[real.minutes.notna()].aid)
for aid, l in vote.groupby('espn_athlete_id'):
    ok = [i for i in l.nba_player_id if i in names]
    if ok: link[int(aid)] = ok[0]
    if len(ok) > 1: notes.append(['two ids', int(aid), espn_name.get(int(aid)), ok])
over = json.load(open('data/history/modern-ids.json')) if glob.glob('data/history/modern-ids.json') else {}
for a, i in over.items(): link[int(a)] = i
for aid in played:
    if aid not in link:
        l = by.get(fold(espn_name[aid]), []); free = [i for i in l if i not in link.values()]
        if len(free) == 1: link[aid] = free[0]
        else: notes.append(['no id', aid, espn_name[aid], l])
for aid, i in list(link.items()):
    if aid in played and fold(espn_name[aid]).split()[-1:] != fold(names[i]).split()[-1:] and str(aid) not in over: notes.append(['name differs', aid, espn_name[aid], i, names[i]])
rev = {}
for a, i in link.items():
    if a in played: rev.setdefault(i, []).append(a)
for i, l in rev.items():
    if len(l) > 1: notes.append(['shared nba id', names[i], l, [espn_name[a] for a in l]])

# A few players have two ESPN ids. Their games belong together.
main = {}
for i, l in rev.items():
    for a in l: main[a] = max(l, key=lambda x: (real.aid == x).sum())
real['aid'] = real.aid.map(lambda a: main.get(a, a))

# ——— One line per game, then per season ———
real['on'] = real.minutes.notna() & ((real.minutes > 0) | (real[[c for c in F.values() if c]].fillna(0).sum(axis=1) > 0))
g = real[real.on].copy()
for k, c in F.items(): g[k] = 1 if c is None else g[c].fillna(0).astype(int)
g['phase'] = (g.season_type == 3).astype(int); g['end'] = g.season; g['team'] = [code(a, e) for a, e in zip(g.team_abbreviation, g.season)]
g = g.sort_values(['game_date', 'game_id'])
part = g.groupby(['aid', 'end', 'phase'])
rows = part[COL].sum(); rows['team'] = part.team.agg(lambda x: x.iloc[0] if x.nunique() == 1 else 'TOT'); rows['teams'] = part.team.agg(lambda x: list(dict.fromkeys(x)))
rows = rows.reset_index()

# ——— Published season totals fill the few games without a box score ———
ps = pd.concat([pd.read_parquet(f) for f in sorted(glob.glob(D + 'ps*.parquet'))], ignore_index=True)
ps['k'] = ps.category + ':' + ps.stat_name
wide = ps.drop_duplicates(['athlete_id', 'season', 'k']).pivot(index=['athlete_id', 'season'], columns='k', values='display_value')
def split(v):
    try: a, b = str(v).replace(',', '').split('-'); return int(a), int(b)
    except Exception: return None
num = lambda v: int(round(float(str(v).replace(',', ''))))
fixed, worse = [], []
for ix, r in rows[(rows.phase == 0)].iterrows():
    key = (r.aid, r.end)
    if key not in wide.index: continue
    w = wide.loc[key]; fg, tp, ft = split(w.get('totals:fieldGoalsMade-fieldGoalsAttempted')), split(w.get('totals:threePointFieldGoalsMade-threePointFieldGoalsAttempted')), split(w.get('totals:freeThrowsMade-freeThrowsAttempted'))
    if not fg or not tp or not ft: continue
    t = {'g': num(w['averages:gamesPlayed']), 'pts': num(w['totals:points']), 'trb': num(w['totals:totalRebounds']), 'ast': num(w['totals:assists']), 'stl': num(w['totals:steals']), 'blk': num(w['totals:blocks']), 'tov': num(w['totals:turnovers']), 'fg': fg[0], 'fga': fg[1], 'tp': tp[0], 'tpa': tp[1], 'ft': ft[0], 'fta': ft[1], 'orb': num(w['totals:offensiveRebounds']), 'drb': num(w['totals:defensiveRebounds']), 'pf': num(w['totals:fouls'])}
    if all(t[k] == r[k] for k in t): continue
    sound = t['pts'] == 2 * t['fg'] + t['tp'] + t['ft']
    gap = {k: t[k] - int(r[k]) for k in t if t[k] != r[k]}
    if sound and t['g'] >= r.g and r.end >= A.first:
        if t['g'] > r.g: rows.at[ix, 'min'] = round(float(w['averages:avgMinutes']) * t['g'])
        for k in t: rows.at[ix, k] = t[k]
        fixed.append([espn_name[r.aid], int(r.end), gap])
    else: worse.append([espn_name[r.aid], int(r.end), gap])
rows['nba'] = rows.aid.map(link)
ok = (rows.pts == 2 * rows.fg + rows.tp + rows.ft) & (rows.fg <= rows.fga) & (rows.tp <= rows.tpa) & (rows.ft <= rows.fta)
m = rows[(rows.end.between(A.first, A.last)) | ((rows.end == A.first - 1) & (rows.phase == 1))]
if '--quiet' not in __import__('sys').argv:
    print('rows', len(m), 'players', m.aid.nunique(), 'without an NBA id', m[m.nba.isna()].aid.nunique(), 'unsound', int((~ok).loc[m.index].sum()), 'season lines completed from published totals', len(fixed))
    for n in notes: print(n)
if m.nba.isna().any() or (~ok).loc[m.index].any() or m.duplicated(['nba', 'end', 'phase']).any(): raise SystemExit('fix the players or rows above first')

# ——— Season rows go into the same files as the archive ———
SH = 16
shards = [json.load(open(f'public/careers-archive/{k}.json')) for k in range(SH)]
modern = lambda r: r[0] >= A.first or (r[0] == A.first - 1 and r[1] == 1)
for sh in shards:
    for i in list(sh):
        sh[i] = [r for r in sh[i] if not modern(r)]
        if not sh[i]: del sh[i]
old = {i for sh in shards for i in sh}
for r in m.itertuples():
    sh = shards[int(r.nba) % SH]; sh.setdefault(r.nba, []).append([int(r.end), int(r.phase), r.team] + [int(getattr(r, k)) for k in COL])
for k, sh in enumerate(shards):
    for l in sh.values(): l.sort(key=lambda r: (r[0], r[1], r[2]))
    json.dump(dict(sorted(sh.items(), key=lambda x: int(x[0]))), open(f'public/careers-archive/{k}.json', 'w'), separators=(',', ':'), ensure_ascii=False)

# ——— Team seasons, for PER and usage ———
T = json.load(open('data/history/teams.json')); T['names'].update({'BKN': 'Brooklyn Nets', 'NOP': 'New Orleans Pelicans'}); T['names'] = dict(sorted(T['names'].items()))
reg = g[(g.phase == 0) & g.end.between(A.first, A.last)]
one = reg.groupby(['end', 'game_id', 'team']).agg({**{k: 'sum' for k in COL}, 'team_winner': 'first'}).reset_index()
both = one.merge(one, on=['end', 'game_id'], suffixes=('', '_o')); both = both[both.team != both.team_o]
T['seasons'] = {k: v for k, v in T['seasons'].items() if int(k[:4]) < A.first}
for (end, team), t in both.groupby(['end', 'team']):
    S = lambda k: int(t[k].sum()); won = int(t.team_winner.astype(bool).sum())
    poss = lambda a, b: t[f'fga{a}'].sum() + 0.4 * t[f'fta{a}'].sum() - 1.07 * t[f'orb{a}'].sum() / (t[f'orb{a}'].sum() + t[f'drb{b}'].sum()) * (t[f'fga{a}'].sum() - t[f'fg{a}'].sum()) + t[f'tov{a}'].sum()
    pace = 48 * (poss('', '_o') + poss('_o', '')) / (2 * t['min'].sum() / 5)
    T['seasons'][f'{end}|{team}'] = [won, len(t) - won] + [S(k) for k in ['fg', 'fga', 'tp', 'ft', 'fta', 'orb', 'trb', 'ast', 'tov', 'pf', 'pts']] + [S(k + '_o') for k in ['pts', 'fg', 'fga', 'trb', 'orb']] + [round(pace, 2)]
json.dump(T, open('data/history/teams.json', 'w'), separators=(',', ':'), ensure_ascii=False); open('data/history/teams.json', 'a').write('\n')

# ——— Height, weight, birth date and draft for players the archive does not have ———
bio = json.load(open('data/history/bio.json'))
core = pd.concat([pd.read_parquet(f) for f in sorted(glob.glob(D + 'player_core_*.parquet'))], ignore_index=True).drop_duplicates('athlete_id', keep='last').set_index('athlete_id')
dr = pd.concat([pd.read_parquet(f) for f in sorted(glob.glob(D + 'draft_*.parquet'))], ignore_index=True); picks = {(int(r.season), int(r.overall_pick)): r for r in dr.itertuples() if pd.notna(r.overall_pick)}
colleges = {int(r.college_id): r.college_name for r in dr.itertuples() if pd.notna(r.college_id) and isinstance(r.college_name, str)}
pos_of = g.groupby('aid').athlete_position_abbreviation.agg(lambda x: x.dropna().mode().iloc[0] if x.notna().any() else None).to_dict()
G = {'PG': 'G', 'SG': 'G', 'G': 'G', 'SF': 'F', 'PF': 'F', 'F': 'F', 'C': 'C'}
teams_of = {}
for r in m.sort_values(['end', 'phase']).itertuples(): teams_of.setdefault(r.nba, []).extend(r.teams)
# This season's rookies have no finished season yet, but their details belong on their profiles.
fresh = {link[a]: a for a in g[g.end == A.last + 1].aid.unique() if a in link and link[a] not in set(m.nba) and link[a] not in old}
for r in g[g.end == A.last + 1].itertuples():
    if link.get(r.aid) in fresh and r.team not in teams_of.setdefault(link[r.aid], []): teams_of[link[r.aid]].append(r.team)
for i in sorted(set(m.nba) | set(fresh), key=int):
    a = fresh[i] if i in fresh else main[int(m[m.nba == i].aid.iloc[0])]; b = {k: v for k, v in bio[i].items()} if i in old and i in bio else None
    c = core.loc[a] if a in core.index else None; val = lambda k: None if c is None or pd.isna(c[k]) else c[k]
    y, n = val('draft_year'), val('draft_selection'); p = picks.get((int(y), int(n))) if y and n else None
    new = {'pos': G.get(pos_of.get(a)), 'h': int(val('height')) if val('height') else None, 'w': int(val('weight')) if val('weight') else None,
           'college': {'ASU': 'Arizona State'}.get(p.college_name, p.college_name) if p is not None and isinstance(p.college_name, str) else colleges.get(int(val('college_id'))) if val('college_id') else None, 'born': val('date_of_birth')[:10] if val('date_of_birth') else None,
           'draft': [int(p.season), int(p.round), int(p.pick), code(p.team_abbreviation, int(p.season))] if p is not None else None}
    if b is None: b = {**new, 'teams': [], 'stars': [], 'src': 'sdv'}
    else:
        for k, v in new.items():
            if not b.get(k) and v: b[k] = v
    b['teams'] = list(dict.fromkeys([t for t in b['teams']] + teams_of[i])); b['stars'] = [y for y in b['stars'] if y < A.first]; bio[i] = b
# All-Star years: everyone in the box score, plus the two games the box scores lack (Wikipedia, CC BY-SA).
extra = json.load(open('data/history/all-stars-2011-2012.json'))
fn = {}
for i, n in names.items(): fn.setdefault(fold(n), []).append(i)
found = {}
for y, l in extra['players'].items():
    for n in l:
        c = [i for i in fn[fold(n)] if i in bio and i in set(m.nba)]; assert len(c) == 1, (n, c); found.setdefault(c[0], set()).add(int(y))
for r in stars_rows[(stars_rows.season >= A.first) & (stars_rows.season <= A.last) & (stars_rows.team_abbreviation != 'CAN')].itertuples():
    i = link.get(main.get(r.aid, r.aid)); found.setdefault(i, set()).add(int(r.season))
for i, ys in found.items(): bio[i]['stars'] = sorted(set(bio[i]['stars']) | ys)
open('data/history/bio.json', 'w').write('{\n' + ',\n'.join(json.dumps(k) + ':' + json.dumps(bio[k], separators=(',', ':'), ensure_ascii=False) for k in sorted(bio, key=int)) + '\n}\n')

# ESPN id → NBA id for everyone, so the daily update can recognise players.
open('data/history/espn-ids.json', 'w').write('{\n' + ',\n'.join(f'"{a}":{link[a]}' for a in sorted(link) if a in played) + '\n}\n')

# ——— Single games since 2001–02 ———
g['nba'] = g.aid.map(link); day = g.game_date.astype(str); out = {}
five = ['pts', 'trb', 'ast', 'stl', 'blk']; tens = (g[five] >= 10).sum(axis=1); g['dd'] = tens >= 2; g['td'] = tens >= 3; g['qd'] = tens >= 4; g['day'] = day
g['opp'] = [code(a, e) for a, e in zip(g.opponent_team_abbreviation, g.season)]
done = g[g.nba.notna() & (g.end <= A.last)]  # this season is added every day by scripts/update-season.mjs
for (i, ph), t in done.groupby(['nba', 'phase']):
    hi = [[int(t[k].max())] + [t.loc[t[k].idxmax(), 'day'], t.loc[t[k].idxmax(), 'opp']] for k in ['pts', 'trb', 'ast', 'stl', 'blk', 'tp']]
    out.setdefault(i, [None, None])[ph] = [len(t), int(t.dd.sum()), int(t.td.sum()), int(t.qd.sum()), *[int((t.pts >= n).sum()) for n in (30, 40, 50, 60)], int(t.day.min()[:4]) , hi]
through = max(done.day)
open('data/history/games.json', 'w').write(json.dumps({'through': through, 'first': 2002, 'fields': ['g', 'dd', 'td', 'qd', 'p30', 'p40', 'p50', 'p60', 'since', 'highs'], 'highs': ['pts', 'trb', 'ast', 'stl', 'blk', 'tp'], 'players': {k: out[k] for k in sorted(out, key=int)}}, separators=(',', ':')) + '\n')

rp = json.load(open('data/careers/archive-report.json')); every = [r for sh in shards for l in sh.values() for r in l]
rp['modern'] = {'label': 'SportsDataverse hoopR NBA box scores', 'url': 'https://github.com/sportsdataverse/hoopR-nba-data', 'license': 'CC BY 4.0', 'licenseUrl': 'https://creativecommons.org/licenses/by/4.0/', 'first': A.first, 'last': A.last, 'games': through, 'players': int(m.nba.nunique()), 'regularRows': int((m.phase == 0).sum()), 'playoffRows': int((m.phase == 1).sum()), 'completedFromSeasonTotals': len([f for f in fixed if f[1] <= A.last])}
rp['coverage'] = {'regular': [1947, A.last], 'playoffs': [1950, A.last]}; rp['playersWithArchive'] = sum(len(s) for s in shards); rp['regularRows'] = sum(r[1] == 0 for r in every); rp['playoffRows'] = sum(r[1] == 1 for r in every)
rp['withPosition'] = sum(bool(b['pos']) for b in bio.values()); rp['withHeight'] = sum(bool(b['h']) for b in bio.values()); rp['withDraft'] = sum(bool(b['draft']) for b in bio.values()); rp['allStars'] = sum(bool(b['stars']) for b in bio.values())
json.dump(rp, open('data/careers/archive-report.json', 'w'), indent=2, ensure_ascii=False); open('data/careers/archive-report.json', 'a').write('\n')
print({k: rp[k] for k in ['modern', 'playersWithArchive', 'regularRows', 'playoffRows', 'withPosition', 'withHeight', 'withDraft', 'allStars']})
