// Salaries added after the original dataset, each with its own source.
//
// Pre-2017 seasons: Patricia Bender's NBA salary archive (eskimo.com/~pbender), a long-standing
// reference compiled from published team payrolls. Its figures were cross-checked against salaries
// already in this dataset (e.g. Stephen Curry and Andrew Bogut 2014–15 match exactly).
// 2018–19 onward: SalarySwish player contract pages.
//
// Rules applied:
//  • A salary is added only when the source shows the contract the champion actually carried.
//    Players bought out elsewhere and re-signed for a prorated minimum (e.g. Sam Cassell 2007–08,
//    Glenn Robinson 2004–05) stay null, because the listed figure was not paid by the champion.
//  • Ambiguous cases (mid-season conversions, multiple short contracts) stay null.
//  • Players traded mid-season keep their full-season salary, with a note.
//  • Two-way contracts are shown but excluded from payroll totals (not CBA "team salary").
//
// To add a figure: append { season, name, salary, source, note? } below. The name must match the
// player's name in lib/champions.ts exactly.

import type { ChampionSeason, SourceRef } from '@/lib/champions'

const bender = (file: string, label: string): SourceRef => ({
  label: `Patricia Bender NBA salary archive (${label})`,
  url: `https://www.eskimo.com/~pbender/misc/${file}`,
})
const swish = (slug: string): SourceRef => ({
  label: 'SalarySwish contract history',
  url: `https://www.salaryswish.com/players/${slug}`,
})

type Addition = { season: string; name: string; salary: number; source: SourceRef; note?: string; twoWay?: boolean }

const B13 = bender('salaries13.txt', '2012–13, rosters 2/27/13')
const B14 = bender('salaries14.txt', '2013–14, rosters 4/16/14')
const B15 = bender('salaries15.txt', '2014–15, rosters 4/15/15')
const B12 = bender('salaries12.txt', '2011–12, rosters 3/10/12')
const B11 = bender('salaries11.txt', '2010–11, rosters 2/25/11')
const B10 = bender('salaries10.txt', '2009–10, rosters 2/23/10')
const B09 = bender('salaries09.txt', '2008–09, rosters 2/23/09')
const B08 = bender('salaries08.txt', '2007–08, rosters 2/22/08')
const B05 = bender('salaries05.txt', '2004–05, rosters 12/20/04')
const B04 = bender('salaries04.txt', '2003–04, rosters 1/1/04')
const B02 = bender('salaries02.txt', '2001–02, rosters 12/17/01')
const B01 = bender('salaries01.txt', '2000–01, USA Today 12/8/00')
const B16 = bender('salaries16.txt', '2015–16')

const LOCKOUT = 'Full contract salary; 2011–12 pay was prorated to 66 of 82 games'
const PRORATED = 'Prorated amount for a partial-season contract'
const TRADED = 'Full-season salary; player was traded during the season'
const TWO_WAY = 'Two-way contract (maximum base salary); excluded from team payroll'

export const SALARY_ADDITIONS: Addition[] = [
  // 2025–26 Knicks
  { season: '2025–26', name: 'Guerschon Yabusele', salary: 5_500_000, source: swish('guerschon-yabusele') },
  { season: '2025–26', name: 'Tosan Evbuomwan', salary: 636_434, source: swish('tosan-evbuomwan'), note: `${TWO_WAY}; waived Jan 7, 2026`, twoWay: true },
  { season: '2025–26', name: 'Trey Jemison', salary: 636_434, source: swish('trey-jemison'), note: TWO_WAY, twoWay: true },
  { season: '2025–26', name: 'Dillon Jones', salary: 303_586, source: swish('dillon-jones'), note: `${TWO_WAY}; rest-of-season deal signed Jan 20, 2026`, twoWay: true },
  { season: '2025–26', name: 'Kevin McCullar Jr.', salary: 636_434, source: swish('kevin-mccullar-jr'), note: TWO_WAY, twoWay: true },
  // 2024–25 Thunder
  { season: '2024–25', name: 'Alex Ducas', salary: 578_577, source: swish('alex-ducas'), note: TWO_WAY, twoWay: true },
  { season: '2024–25', name: 'Adam Flagler', salary: 584_412, source: swish('adam-flagler'), note: TWO_WAY, twoWay: true },
  // 2023–24 Celtics
  { season: '2023–24', name: 'Dalano Banton', salary: 2_019_706, source: swish('dalano-banton'), note: TRADED },
  { season: '2023–24', name: 'Lamar Stevens', salary: 2_092_354, source: swish('lamar-stevens'), note: TRADED },
  { season: '2023–24', name: 'JD Davison', salary: 559_782, source: swish('jd-davison'), note: TWO_WAY, twoWay: true },
  { season: '2023–24', name: 'Drew Peterson', salary: 559_782, source: swish('drew-peterson'), note: `${TWO_WAY}; rest-of-season deal`, twoWay: true },
  // 2022–23 Nuggets
  { season: '2022–23', name: 'Bones Hyland', salary: 2_151_520, source: swish('nahshon-bones-hyland'), note: TRADED + '; base salary, not cap hit' },
  { season: '2022–23', name: 'Davon Reed', salary: 1_902_133, source: swish('davon-reed'), note: TRADED },
  { season: '2022–23', name: 'Jack White', salary: 508_891, source: swish('jack-white'), note: TWO_WAY, twoWay: true },
  // 2021–22 Warriors
  { season: '2021–22', name: 'Chris Chiozza', salary: 462_629, source: swish('chris-chiozza'), note: TWO_WAY + '; reported base, $50,000 initially guaranteed', twoWay: true },
  // 2020–21 Bucks
  { season: '2020–21', name: 'D.J. Augustin', salary: 6_666_667, source: swish('dj-augustin'), note: TRADED },
  { season: '2020–21', name: 'Torrey Craig', salary: 1_678_854, source: swish('torrey-craig'), note: TRADED },
  { season: '2020–21', name: 'D.J. Wilson', salary: 4_548_280, source: swish('dj-wilson'), note: TRADED },
  { season: '2020–21', name: 'Jaylen Adams', salary: 449_155, source: swish('jaylen-adams'), note: `${TWO_WAY}; waived Mar 4, 2021`, twoWay: true },
  // 2018–19 Raptors
  { season: '2018–19', name: 'C.J. Miles', salary: 8_333_333, source: {label:'Raptors HQ contract report',url:'https://www.raptorshq.com/2018/5/11/17339610/nba-toronto-raptors-salary-cap-sheet-review'}, note: TRADED },
  { season: '2018–19', name: 'Malachi Richardson', salary: 1_569_360, source: {label:'Sportsnet contract report',url:'https://www.sportsnet.ca/basketball/nba/person-interest-new-toronto-raptors-guard-malachi-richardson/'}, note: TRADED },
  { season: '2018–19', name: 'Jonas Valančiūnas', salary: 16_539_326, source: swish('jonas-valanciunas'), note: TRADED },
  { season: '2018–19', name: 'Greg Monroe', salary: 2_165_481, source: swish('greg-monroe'), note: TRADED },
  { season: '2018–19', name: 'Delon Wright', salary: 2_536_898, source: swish('delon-wright'), note: TRADED },
  // 2015–16 Cavaliers
  { season: '2015–16', name: 'Anderson Varejão', salary: 10_258_800, source: B16, note: `${TRADED} (listed under Portland after the deadline deal)` },
  { season: '2015–16', name: 'Joe Harris', salary: 845_059, source: B16, note: `${TRADED} (listed under Orlando)` },
  // 2014–15 Warriors
  { season: '2014–15', name: 'Leandro Barbosa', salary: 1_448_490, source: B15 },
  { season: '2014–15', name: 'Harrison Barnes', salary: 3_049_920, source: B15 },
  { season: '2014–15', name: 'Festus Ezeli', salary: 1_112_880, source: B15 },
  { season: '2014–15', name: 'Draymond Green', salary: 915_243, source: B15 },
  { season: '2014–15', name: 'Justin Holiday', salary: 816_482, source: B15 },
  { season: '2014–15', name: 'Ognjen Kuzmić', salary: 816_482, source: B15 },
  { season: '2014–15', name: 'Shaun Livingston', salary: 5_305_000, source: B15 },
  { season: '2014–15', name: 'James Michael McAdoo', salary: 259_637, source: B15, note: PRORATED },
  { season: '2014–15', name: 'Brandon Rush', salary: 1_145_685, source: B15 },
  { season: '2014–15', name: 'Marreese Speights', salary: 3_657_500, source: B15 },
  { season: '2014–15', name: 'Klay Thompson', salary: 3_245_152, source: B15 },
  // 2013–14 Spurs
  { season: '2013–14', name: 'Jeff Ayres', salary: 1_750_000, source: B14 },
  { season: '2013–14', name: 'Aron Baynes', salary: 788_872, source: B14 },
  { season: '2013–14', name: 'Marco Belinelli', salary: 2_750_000, source: B14 },
  { season: '2013–14', name: 'Matt Bonner', salary: 3_945_000, source: B14 },
  { season: '2013–14', name: 'Shannon Brown', salary: 139_583, source: B14, note: `${PRORATED} (signed Feb 1, released Feb 21)` },
  { season: '2013–14', name: 'Austin Daye', salary: 947_907, source: B14 },
  { season: '2013–14', name: 'Nando De Colo', salary: 1_463_000, source: B14, note: `${TRADED} (listed under Toronto)` },
  { season: '2013–14', name: 'Boris Diaw', salary: 4_702_500, source: B14 },
  { season: '2013–14', name: 'Danny Green', salary: 3_762_500, source: B14 },
  { season: '2013–14', name: 'Damion James', salary: 75_443, source: B14, note: PRORATED },
  { season: '2013–14', name: 'Othyus Jeffers', salary: 52_017, source: B14, note: PRORATED },
  { season: '2013–14', name: 'Cory Joseph', salary: 1_182_600, source: B14 },
  { season: '2013–14', name: 'Patty Mills', salary: 1_133_950, source: B14, note: 'Listed as Patrick Mills' },
  { season: '2013–14', name: 'Malcolm Thomas', salary: 274_830, source: B14, note: PRORATED },
  // 2012–13 Heat
  { season: '2012–13', name: 'James Jones', salary: 1_500_000, source: B13, note: 'Active contract salary; excludes separate buyout obligation' },
  { season: '2012–13', name: 'Juwan Howard', salary: 135_698, source: {label:'Solobasket Miami salary report',url:'https://www.solobasket.com/nba/salarios-miami-heat-2012-13'}, note: 'Reported partial-season salary; signed in March' },
  { season: '2012–13', name: 'Ray Allen', salary: 3_090_000, source: B13 },
  { season: '2012–13', name: 'Chris Andersen', salary: 699_952, source: B13, note: PRORATED },
  { season: '2012–13', name: 'Joel Anthony', salary: 3_750_000, source: B13 },
  { season: '2012–13', name: 'Shane Battier', salary: 3_135_000, source: B13 },
  { season: '2012–13', name: 'Mario Chalmers', salary: 4_000_000, source: B13 },
  { season: '2012–13', name: 'Norris Cole', salary: 1_035_960, source: B13 },
  { season: '2012–13', name: 'Josh Harrellson', salary: 354_197, source: B13, note: PRORATED },
  { season: '2012–13', name: 'Terrel Harris', salary: 186_656, source: B13, note: PRORATED },
  { season: '2012–13', name: 'Udonis Haslem', salary: 4_060_000, source: B13 },
  { season: '2012–13', name: 'Rashard Lewis', salary: 1_352_181, source: B13 },
  { season: '2012–13', name: 'Mike Miller', salary: 5_800_000, source: B13 },
  { season: '2012–13', name: 'Dexter Pittman', salary: 854_389, source: B13 },
  { season: '2012–13', name: 'Jarvis Varnado', salary: 275_805, source: B13, note: PRORATED },
  // 2011–12 Heat (lockout season)
  { season: '2011–12', name: 'James Jones', salary: 1_500_000, source: B12, note: LOCKOUT + '; excludes separate buyout obligation' },
  { season: '2011–12', name: 'Joel Anthony', salary: 3_600_000, source: B12, note: LOCKOUT },
  { season: '2011–12', name: 'Shane Battier', salary: 3_000_000, source: B12, note: LOCKOUT },
  { season: '2011–12', name: 'Mario Chalmers', salary: 4_000_000, source: B12, note: LOCKOUT },
  { season: '2011–12', name: 'Norris Cole', salary: 1_035_960, source: B12, note: LOCKOUT },
  { season: '2011–12', name: 'Eddy Curry', salary: 1_229_255, source: B12, note: LOCKOUT },
  { season: '2011–12', name: 'Mickell Gladness', salary: 248_263, source: B12, note: PRORATED },
  { season: '2011–12', name: 'Terrel Harris', salary: 473_604, source: B12, note: LOCKOUT },
  { season: '2011–12', name: 'Udonis Haslem', salary: 3_780_000, source: B12, note: LOCKOUT },
  { season: '2011–12', name: 'Juwan Howard', salary: 1_352_181, source: B12, note: LOCKOUT },
  { season: '2011–12', name: 'LeBron James', salary: 16_022_500, source: B12, note: LOCKOUT },
  { season: '2011–12', name: 'Mike Miller', salary: 5_400_000, source: B12, note: LOCKOUT },
  { season: '2011–12', name: 'Dexter Pittman', salary: 762_195, source: B12, note: LOCKOUT },
  { season: '2011–12', name: 'Dwyane Wade', salary: 15_691_000, source: B12, note: LOCKOUT },
  // 2010–11 Mavericks
  { season: '2010–11', name: 'J.J. Barea', salary: 1_815_000, source: B11 },
  { season: '2010–11', name: 'Rodrigue Beaubois', salary: 1_156_080, source: B11 },
  { season: '2010–11', name: 'Caron Butler', salary: 10_561_960, source: B11 },
  { season: '2010–11', name: 'Brian Cardinal', salary: 1_352_181, source: B11 },
  { season: '2010–11', name: 'Tyson Chandler', salary: 12_600_000, source: B11 },
  { season: '2010–11', name: 'Brendan Haywood', salary: 6_900_000, source: B11 },
  { season: '2010–11', name: 'Dominique Jones', salary: 1_110_120, source: B11 },
  { season: '2010–11', name: 'Ian Mahinmi', salary: 762_196, source: B11 },
  { season: '2010–11', name: 'Shawn Marion', salary: 7_305_500, source: B11 },
  { season: '2010–11', name: 'Steve Novak', salary: 384_766, source: B11, note: `${PRORATED} (released Jan 5)` },
  { season: '2010–11', name: 'Sasha Pavlović', salary: 134_863, source: B11, note: PRORATED },
  { season: '2010–11', name: 'DeShawn Stevenson', salary: 4_151_786, source: B11 },
  { season: '2010–11', name: 'Peja Stojaković', salary: 636_320, source: B11, note: `${PRORATED} (signed Jan 24)` },
  { season: '2010–11', name: 'Jason Terry', salary: 10_650_000, source: B11 },
  // 2009–10 Lakers
  { season: '2009–10', name: 'Shannon Brown', salary: 2_000_000, source: B10 },
  { season: '2009–10', name: 'Jordan Farmar', salary: 1_947_240, source: B10 },
  { season: '2009–10', name: 'Pau Gasol', salary: 16_452_000, source: B10 },
  { season: '2009–10', name: 'D.J. Mbenga', salary: 959_111, source: B10 },
  { season: '2009–10', name: 'Adam Morrison', salary: 5_257_229, source: B10 },
  { season: '2009–10', name: 'Josh Powell', salary: 959_111, source: B10 },
  { season: '2009–10', name: 'Sasha Vujačić', salary: 5_000_000, source: B10 },
  { season: '2009–10', name: 'Luke Walton', salary: 4_840_000, source: B10 },
  { season: '2009–10', name: 'Metta World Peace', salary: 5_854_000, source: B10, note: 'Listed as Ron Artest' },
  // 2008–09 Lakers
  { season: '2008–09', name: 'Chris Mihm', salary: 2_500_000, source: B09, note: TRADED },
  { season: '2008–09', name: 'Vladimir Radmanović', salary: 6_049_400, source: B09, note: TRADED },
  { season: '2008–09', name: 'Trevor Ariza', salary: 3_100_000, source: B09 },
  { season: '2008–09', name: 'Shannon Brown', salary: 797_581, source: B09, note: TRADED },
  { season: '2008–09', name: 'Andrew Bynum', salary: 2_769_300, source: B09 },
  { season: '2008–09', name: 'Jordan Farmar', salary: 1_080_000, source: B09 },
  { season: '2008–09', name: 'Derek Fisher', salary: 4_700_000, source: B09 },
  { season: '2008–09', name: 'D.J. Mbenga', salary: 880_658, source: B09 },
  { season: '2008–09', name: 'Adam Morrison', salary: 4_159_200, source: B09, note: TRADED },
  { season: '2008–09', name: 'Josh Powell', salary: 854_957, source: B09 },
  { season: '2008–09', name: 'Sasha Vujačić', salary: 4_524_887, source: B09 },
  { season: '2008–09', name: 'Luke Walton', salary: 4_420_000, source: B09 },
  { season: '2008–09', name: 'Sun Yue', salary: 442_114, source: B09 },
  // 2007–08 Celtics
  { season: '2007–08', name: 'Tony Allen', salary: 1_868_141, source: B08 },
  { season: '2007–08', name: 'Glen Davis', salary: 427_163, source: B08 },
  { season: '2007–08', name: 'Eddie House', salary: 1_500_000, source: B08 },
  { season: '2007–08', name: 'Kendrick Perkins', salary: 4_480_912, source: B08 },
  { season: '2007–08', name: 'James Posey', salary: 3_206_000, source: B08 },
  { season: '2007–08', name: 'Leon Powe', salary: 687_456, source: B08 },
  { season: '2007–08', name: 'Gabe Pruitt', salary: 650_000, source: B08 },
  { season: '2007–08', name: 'Brian Scalabrine', salary: 3_000_000, source: B08 },
  // 2004–05 Spurs
  { season: '2004–05', name: 'Bruce Bowen', salary: 3_000_000, source: B05 },
  { season: '2004–05', name: 'Devin Brown', salary: 695_046, source: B05 },
  { season: '2004–05', name: 'Robert Horry', salary: 1_100_000, source: B05 },
  { season: '2004–05', name: 'Linton Johnson', salary: 620_046, source: B05 },
  { season: '2004–05', name: 'Sean Marks', salary: 745_046, source: B05 },
  { season: '2004–05', name: 'Tony Massenburg', salary: 1_100_000, source: B05 },
  { season: '2004–05', name: 'Nazr Mohammed', salary: 5_250_000, source: B05, note: `${TRADED} (acquired from New York in Feb 2005)` },
  { season: '2004–05', name: 'Rasho Nesterović', salary: 6_160_000, source: B05 },
  { season: '2004–05', name: 'Malik Rose', salary: 5_462_500, source: B05, note: TRADED },
  { season: '2004–05', name: 'Beno Udrih', salary: 841_680, source: B05 },
  { season: '2004–05', name: 'Mike Wilks', salary: 720_046, source: B05 },
  // 2003–04 Pistons
  { season: '2003–04', name: 'Chucky Atkins', salary: 3_900_000, source: B04, note: TRADED },
  { season: '2003–04', name: 'Elden Campbell', salary: 4_000_000, source: B04 },
  { season: '2003–04', name: 'Hubert Davis', salary: 2_956_250, source: B04 },
  { season: '2003–04', name: 'Tremaine Fowlkes', salary: 638_679, source: B04 },
  { season: '2003–04', name: 'Lindsey Hunter', salary: 3_000_000, source: B04 },
  { season: '2003–04', name: 'Darko Miličić', salary: 3_595_800, source: B04 },
  { season: '2003–04', name: 'Mehmet Okur', salary: 1_100_000, source: B04 },
  { season: '2003–04', name: 'Tayshaun Prince', salary: 971_160, source: B04 },
  { season: '2003–04', name: 'Željko Rebrača', salary: 4_200_000, source: B04 },
  { season: '2003–04', name: 'Bob Sura', salary: 6_266_666, source: B04 },
  { season: '2003–04', name: 'Corliss Williamson', salary: 5_000_000, source: B04 },
  // 2001–02 Lakers
  { season: '2001–02', name: 'Joe Crispin', salary: 48_705, source: B02, note: `${PRORATED} (released Nov 25)` },
  { season: '2001–02', name: 'Derek Fisher', salary: 3_000_000, source: B02 },
  { season: '2001–02', name: 'Rick Fox', salary: 3_791_250, source: B02 },
  { season: '2001–02', name: 'Devean George', salary: 834_250, source: B02 },
  { season: '2001–02', name: 'Robert Horry', salary: 5_300_000, source: B02 },
  { season: '2001–02', name: 'Lindsey Hunter', salary: 3_425_760, source: B02 },
  { season: '2001–02', name: 'Mark Madsen', salary: 759_960, source: B02 },
  { season: '2001–02', name: 'Jelani McCoy', salary: 565_850, source: B02 },
  { season: '2001–02', name: 'Stanislav Medvedenko', salary: 465_850, source: B02 },
  { season: '2001–02', name: 'Mike Penberthy', salary: 28_405, source: B02, note: `${PRORATED} (released Nov 10)` },
  { season: '2001–02', name: 'Brian Shaw', salary: 963_415, source: B02 },
  // 2000–01 Lakers
  { season: '2000–01', name: 'Derek Fisher', salary: 3_380_000, source: B01 },
  { season: '2000–01', name: 'Greg Foster', salary: 1_760_000, source: B01 },
  { season: '2000–01', name: 'Rick Fox', salary: 3_400_000, source: B01 },
  { season: '2000–01', name: 'Devean George', salary: 849_720, source: B01 },
  { season: '2000–01', name: 'Ron Harper', salary: 2_200_000, source: B01 },
  { season: '2000–01', name: 'Robert Horry', salary: 4_800_000, source: B01 },
  { season: '2000–01', name: 'Tyronn Lue', salary: 865_800, source: B01 },
  { season: '2000–01', name: 'Mark Madsen', salary: 707_040, source: B01 },
  { season: '2000–01', name: 'Stanislav Medvedenko', salary: 316_969, source: B01 },
  { season: '2000–01', name: 'Mike Penberthy', salary: 316_969, source: B01 },
  { season: '2000–01', name: 'Isaiah Rider', salary: 736_000, source: B01 },
  { season: '2000–01', name: 'Brian Shaw', salary: 2_250_000, source: B01 },
]

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[.']/g, '').toLowerCase().trim()

/** Fills null salaries from SALARY_ADDITIONS. Never overwrites a salary already in the dataset. */
export function applySalaryAdditions(seasons: ChampionSeason[]): { applied: number; unmatched: string[] } {
  let applied = 0
  const unmatched: string[] = []
  for (const add of SALARY_ADDITIONS) {
    const season = seasons.find((s) => s.season === add.season)
    const players = season?.players.filter((p) => norm(p.name) === norm(add.name)) ?? []
    if (!season || players.length === 0) {
      unmatched.push(`${add.season} ${add.name}`)
      continue
    }
    for (const p of players) {
      if (p.salary !== null) continue
      p.salary = add.salary
      p.salarySource = add.source
      if (add.note) p.salaryNote = add.note
      if (add.twoWay) p.twoWay = true
      applied++
    }
    // A season whose every salary is now verified becomes complete.
    if (season.players.every((p) => p.salary !== null)) season.payrollStatus = 'complete'
  }
  return { applied, unmatched }
}

