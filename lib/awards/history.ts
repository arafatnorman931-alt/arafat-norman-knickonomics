// Historical award voting, copied exactly from Basketball-Reference award pages
// (https://www.basketball-reference.com/awards/awards_YYYY.html), retrieved 14 Dec 2026.
//
// A record is COMPLETE when the points listed add up to (number of voters × points on one
// ballot). Only complete records get vote-share percentages; see lib/awards/percentages.ts.
// To add a season: append an AwardVote with every candidate who received a vote.

import type { AwardId } from '@/lib/awards/types'
import votesJson from '@/data/awards/votes.json'

export type Candidate = {
  rank: string
  name: string
  id: string
  age: number
  team: string
  first: number
  points: number
  /** Season per-game line as listed on the voting table. */
  g: number
  pts: number
  trb: number
  ast: number
}

export type AwardVote = {
  award: AwardId
  /** Season label, e.g. "2025–26". */
  season: string
  pointsMax: number
  /** Points on one ballot, when that season used a different one. Rookie voters named one player before 2002–03. */
  ballot?: number[]
  source: { label: string; url: string }
  candidates: Candidate[]
}

const src = (year: number) => ({ label: `Basketball-Reference ${year - 1}–${String(year).slice(-2)} awards voting`, url: `https://www.basketball-reference.com/awards/awards_${year}.html` })
type Row = [string, string, string, number, string, number, number, number, number, number, number]
const rows = (r: Row[]): Candidate[] =>
  r.map(([rank, name, id, age, team, first, points, g, pts, trb, ast]) => ({ rank, name, id, age, team, first, points, g, pts, trb, ast }))

const byHand: AwardVote[] = [
  {
    award: 'mvp', season: '2025–26', pointsMax: 1000, source: src(2026),
    candidates: rows([
      ['1', 'Shai Gilgeous-Alexander', 'gilgesh01', 27, 'OKC', 83, 939, 68, 31.1, 4.3, 6.6],
      ['2', 'Nikola Jokić', 'jokicni01', 30, 'DEN', 10, 634, 65, 27.7, 12.9, 10.7],
      ['3', 'Victor Wembanyama', 'wembavi01', 22, 'SAS', 5, 569, 64, 25.0, 11.5, 3.1],
      ['4', 'Luka Dončić', 'doncilu01', 26, 'LAL', 0, 250, 64, 33.5, 7.7, 8.3],
      ['5', 'Cade Cunningham', 'cunnica01', 24, 'DET', 2, 117, 64, 23.9, 5.5, 9.9],
      ['6', 'Jaylen Brown', 'brownja02', 29, 'BOS', 0, 89, 71, 28.7, 6.9, 5.1],
      ['7T', 'Kawhi Leonard', 'leonaka01', 34, 'LAC', 0, 1, 65, 27.9, 6.4, 3.6],
      ['7T', 'Donovan Mitchell', 'mitchdo01', 29, 'CLE', 0, 1, 70, 27.9, 4.5, 5.7],
    ]),
  },
  {
    award: 'roy', season: '2025–26', pointsMax: 500, source: src(2026),
    candidates: rows([
      ['1', 'Cooper Flagg', 'flaggco01', 19, 'DAL', 56, 412, 70, 21.0, 6.7, 4.5],
      ['2', 'Kon Knueppel', 'knuepko01', 20, 'CHO', 44, 386, 81, 18.5, 5.3, 3.4],
      ['3', 'VJ Edgecombe', 'edgecvj01', 20, 'PHI', 0, 96, 75, 16.0, 5.6, 4.2],
      ['4', 'Dylan Harper', 'harpedy01', 19, 'SAS', 0, 5, 69, 11.8, 3.4, 3.9],
      ['5', 'Cedric Coward', 'cowarce01', 22, 'MEM', 0, 1, 62, 13.6, 5.9, 2.8],
    ]),
  },
  {
    award: 'mvp', season: '2024–25', pointsMax: 1000, source: src(2025),
    candidates: rows([
      ['1', 'Shai Gilgeous-Alexander', 'gilgesh01', 26, 'OKC', 71, 913, 76, 32.7, 5.0, 6.4],
      ['2', 'Nikola Jokić', 'jokicni01', 29, 'DEN', 29, 787, 70, 29.6, 12.7, 10.2],
      ['3', 'Giannis Antetokounmpo', 'antetgi01', 30, 'MIL', 0, 470, 67, 30.4, 11.9, 6.5],
      ['4', 'Jayson Tatum', 'tatumja01', 26, 'BOS', 0, 311, 72, 26.8, 8.7, 6.0],
      ['5', 'Donovan Mitchell', 'mitchdo01', 28, 'CLE', 0, 74, 71, 24.0, 4.5, 5.0],
      ['6', 'LeBron James', 'jamesle01', 40, 'LAL', 0, 16, 70, 24.4, 7.8, 8.2],
      ['7T', 'Cade Cunningham', 'cunnica01', 23, 'DET', 0, 12, 70, 26.1, 6.1, 9.1],
      ['7T', 'Anthony Edwards', 'edwaran01', 23, 'MIN', 0, 12, 79, 27.6, 5.7, 4.5],
      ['9', 'Stephen Curry', 'curryst01', 36, 'GSW', 0, 2, 70, 24.5, 4.4, 6.0],
      ['10T', 'Jalen Brunson', 'brunsja01', 28, 'NYK', 0, 1, 65, 26.0, 2.9, 7.3],
      ['10T', 'James Harden', 'hardeja01', 35, 'LAC', 0, 1, 79, 22.8, 5.8, 8.7],
      ['10T', 'Evan Mobley', 'mobleev01', 23, 'CLE', 0, 1, 71, 18.5, 9.3, 3.2],
    ]),
  },
  {
    award: 'roy', season: '2024–25', pointsMax: 500, source: src(2025),
    candidates: rows([
      ['1', 'Stephon Castle', 'castlst01', 20, 'SAS', 92, 482, 81, 14.7, 3.7, 4.1],
      ['2', 'Zaccharie Risacher', 'risacza01', 19, 'ATL', 5, 245, 75, 12.6, 3.6, 1.2],
      ['3', 'Jaylen Wells', 'wellsja01', 21, 'MEM', 3, 123, 79, 10.4, 3.4, 1.7],
      ['4', 'Alex Sarr', 'sarral01', 19, 'WAS', 0, 34, 67, 13.0, 6.5, 2.4],
      ['5', 'Zach Edey', 'edeyza01', 22, 'MEM', 0, 10, 66, 9.2, 8.3, 1.0],
      ['6', "Kel'el Ware", 'wareke01', 20, 'MIA', 0, 4, 64, 9.3, 7.4, 0.9],
      ['7T', 'Matas Buzelis', 'buzelma01', 20, 'CHI', 0, 1, 80, 8.6, 3.5, 1.0],
      ['7T', 'Jared McCain', 'mccaija01', 20, 'PHI', 0, 1, 23, 15.3, 2.4, 2.6],
    ]),
  },
  {
    award: 'mvp', season: '2023–24', pointsMax: 990, source: src(2024),
    candidates: rows([
      ['1', 'Nikola Jokić', 'jokicni01', 28, 'DEN', 79, 926, 79, 26.4, 12.4, 9.0],
      ['2', 'Shai Gilgeous-Alexander', 'gilgesh01', 25, 'OKC', 15, 640, 75, 30.1, 5.5, 6.2],
      ['3', 'Luka Dončić', 'doncilu01', 24, 'DAL', 4, 566, 70, 33.9, 9.2, 9.8],
      ['4', 'Giannis Antetokounmpo', 'antetgi01', 29, 'MIL', 1, 192, 73, 30.4, 11.5, 6.5],
      ['5', 'Jalen Brunson', 'brunsja01', 27, 'NYK', 0, 142, 77, 28.7, 3.6, 6.7],
      ['6', 'Jayson Tatum', 'tatumja01', 25, 'BOS', 0, 86, 74, 26.9, 8.1, 4.9],
      ['7', 'Anthony Edwards', 'edwaran01', 22, 'MIN', 0, 18, 79, 25.9, 5.4, 5.1],
      ['8', 'Domantas Sabonis', 'sabondo01', 27, 'SAC', 0, 3, 82, 19.4, 13.7, 8.2],
      ['9', 'Kevin Durant', 'duranke01', 35, 'PHO', 0, 1, 75, 27.1, 6.6, 5.0],
    ]),
  },
  {
    award: 'roy', season: '2023–24', pointsMax: 495, source: src(2024),
    candidates: rows([
      ['1', 'Victor Wembanyama', 'wembavi01', 20, 'SAS', 99, 495, 71, 21.4, 10.6, 3.9],
      ['2', 'Chet Holmgren', 'holmgch01', 21, 'OKC', 0, 295, 82, 16.5, 7.9, 2.4],
      ['3', 'Brandon Miller', 'millebr02', 21, 'CHO', 0, 86, 74, 17.3, 4.3, 2.4],
      ['4', 'Jaime Jaquez Jr.', 'jaqueja01', 22, 'MIA', 0, 10, 75, 11.9, 3.8, 2.6],
      ['5', 'Brandin Podziemski', 'podzibr01', 20, 'GSW', 0, 4, 74, 9.2, 5.8, 3.7],
      ['6', 'Dereck Lively II', 'livelde01', 19, 'DAL', 0, 1, 55, 8.8, 6.9, 1.1],
    ]),
  },
  {
    award: 'mvp', season: '2015–16', pointsMax: 1310, source: src(2016),
    candidates: rows([
      ['1', 'Stephen Curry', 'curryst01', 27, 'GSW', 131, 1310, 79, 30.1, 5.4, 6.7],
      ['2', 'Kawhi Leonard', 'leonaka01', 24, 'SAS', 0, 634, 72, 21.2, 6.8, 2.6],
      ['3', 'LeBron James', 'jamesle01', 31, 'CLE', 0, 631, 76, 25.3, 7.4, 6.8],
      ['4', 'Russell Westbrook', 'westbru01', 27, 'OKC', 0, 486, 80, 23.5, 7.8, 10.4],
      ['5', 'Kevin Durant', 'duranke01', 27, 'OKC', 0, 147, 72, 28.2, 8.2, 5.0],
      ['6', 'Chris Paul', 'paulch01', 30, 'LAC', 0, 107, 74, 19.5, 4.2, 10.0],
      ['7', 'Draymond Green', 'greendr01', 25, 'GSW', 0, 50, 81, 14.0, 9.5, 7.4],
      ['8', 'Damian Lillard', 'lillada01', 25, 'POR', 0, 26, 75, 25.1, 4.0, 6.8],
      ['9', 'James Harden', 'hardeja01', 26, 'HOU', 0, 9, 82, 29.0, 6.1, 7.5],
      ['10', 'Kyle Lowry', 'lowryky01', 29, 'TOR', 0, 6, 77, 21.2, 4.7, 6.4],
    ]),
  },
  {
    award: 'roy', season: '2015–16', pointsMax: 650, source: src(2016),
    candidates: rows([
      ['1', 'Karl-Anthony Towns', 'townska01', 20, 'MIN', 130, 650, 82, 18.3, 10.5, 2.0],
      ['2', 'Kristaps Porziņģis', 'porzikr01', 20, 'NYK', 0, 363, 72, 14.3, 7.3, 1.3],
      ['3', 'Nikola Jokić', 'jokicni01', 20, 'DEN', 0, 59, 80, 10.0, 7.0, 2.4],
      ['4', 'Devin Booker', 'bookede01', 19, 'PHO', 0, 49, 76, 13.8, 2.5, 2.6],
      ['5', 'Jahlil Okafor', 'okafoja01', 20, 'PHI', 0, 34, 53, 17.5, 7.0, 1.2],
      ['6', 'Justise Winslow', 'winslju01', 19, 'MIA', 0, 7, 78, 6.4, 5.2, 1.5],
      ['7', 'Emmanuel Mudiay', 'mudiaem01', 19, 'DEN', 0, 4, 68, 12.8, 3.4, 5.5],
      ['8', 'Myles Turner', 'turnemy01', 19, 'IND', 0, 3, 60, 10.3, 5.5, 0.7],
      ['9', "D'Angelo Russell", 'russeda01', 19, 'LAL', 0, 1, 80, 13.2, 3.4, 3.3],
    ]),
  },
]

// 1996–97 to 2022–23: votes and points from the same pages, read on 23 Dec 2026. Ages, teams and averages are ABO's own.
type Stored = { award: string; end: number; max: number; ballot?: number[]; rows: Row[] }
const stored: AwardVote[] = (votesJson as unknown as Stored[]).map((v) => ({ award: v.award as AwardId, season: `${v.end - 1}–${String(v.end).slice(-2)}`, pointsMax: v.max, ballot: v.ballot, source: src(v.end), candidates: rows(v.rows) }))
export const AWARD_VOTES: AwardVote[] = [...byHand, ...stored].sort((a, b) => b.season.localeCompare(a.season))

export const AWARD_DATA_RETRIEVED = '2026-12-23'
