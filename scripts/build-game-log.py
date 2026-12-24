#!/usr/bin/env python3
"""One plain line per player and game since 2001-02, for scripts/build-records.mjs --past.

  python3 scripts/build-game-log.py --dir /tmp/sdv --out /tmp/log.csv

--dir holds the SportsDataverse player_box files (p2002.parquet ...), as for build-modern.py (CC BY 4.0).
Uses the player ids that build-modern.py wrote to data/history/espn-ids.json.
"""
import argparse, glob, json
import pandas as pd

ap = argparse.ArgumentParser(); ap.add_argument('--dir', required=True); ap.add_argument('--out', required=True); ap.add_argument('--last', type=int, default=2026)
A = ap.parse_args(); D = A.dir.rstrip('/') + '/'
ids = {int(k): v for k, v in json.load(open('data/history/espn-ids.json')).items()}
CUP = {'2023-12-09', '2024-12-17', '2025-12-16'}  # NBA Cup finals do not count in season statistics
F = {'min': 'minutes', 'pts': 'points', 'trb': 'rebounds', 'ast': 'assists', 'stl': 'steals', 'blk': 'blocks', 'tov': 'turnovers', 'fg': 'field_goals_made', 'fga': 'field_goals_attempted', 'tp': 'three_point_field_goals_made', 'tpa': 'three_point_field_goals_attempted', 'ft': 'free_throws_made', 'fta': 'free_throws_attempted'}
NOW = {'GS': 'GSW', 'NY': 'NYK', 'SA': 'SAS', 'UTAH': 'UTA', 'WSH': 'WAS', 'NJ': 'BKN', 'NO': 'NOP', 'SEA': 'OKC'}
NBA = set('ATL BOS BKN CHA CHI CLE DET IND MIA MIL NYK ORL PHI TOR WAS DAL DEN GSW HOU LAC LAL MEM MIN NOP OKC PHX POR SAC SAS UTA'.split())
b = pd.concat([pd.read_parquet(f, columns=['game_id', 'season', 'season_type', 'game_date', 'athlete_id', 'team_abbreviation', 'opponent_team_abbreviation', 'team_winner', *F.values()]) for f in sorted(glob.glob(D + 'p20*.parquet'))], ignore_index=True)
b = b[b.athlete_id.notna() & b.season_type.isin([2, 3]) & (b.season <= A.last)].copy()
b['team'] = b.team_abbreviation.replace(NOW); b['opp'] = b.opponent_team_abbreviation.replace(NOW)
print('teams left out:', sorted(set(b[~b.team.isin(NBA)].team)))
b = b[b.team.isin(NBA) & b.opp.isin(NBA)]; day = b.game_date.astype(str).str[:10]
b = b[~(day.isin(CUP) & (b.season_type == 2))].copy(); b['date'] = b.game_date.astype(str).str[:10]
b = b[b.minutes.notna() & ((b.minutes > 0) | (b[list(F.values())].fillna(0).sum(axis=1) > 0))]
b['id'] = b.athlete_id.astype(int).map(ids); print('no id:', int(b.id.isna().sum())); b = b[b.id.notna()]
b['phase'] = (b.season_type == 3).astype(int); b['end'] = b.season
b = b.rename(columns={v: k for k, v in F.items()}); b['id'] = b.id.astype(int); b['w'] = b.team_winner.map(lambda v: 1 if str(v).lower() == 'true' else 0)
for k in F: b[k] = b[k].fillna(0).astype(int)
b = b.sort_values(['date', 'game_id', 'id']).drop_duplicates(['game_id', 'id'])
b[['id', 'end', 'phase', 'date', 'game_id', 'team', 'opp', *F, 'w']].to_csv(A.out, index=False)
print(len(b), 'lines,', b.game_id.nunique(), 'games')
