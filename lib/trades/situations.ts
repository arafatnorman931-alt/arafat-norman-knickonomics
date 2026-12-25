// Developing situations, written by hand from credible reporting. Every line says what it is and links to where it came from.
//   Official  the player, the team or the league said it on the record.
//   Reported  a named reporter or outlet said it, usually from unnamed sources.
// ABO's own analysis is never written here. It is worked out from the data files.
export const STATUSES = ['Monitoring', 'Reported dissatisfaction', 'Trade interest reported', 'Trade requested', 'Trade discussions reported', 'Potential agreement', 'Officially traded', 'Contract buyout', 'Reconciled', 'Rumor denied'] as const
export type Status = (typeof STATUSES)[number]
export type Kind = 'Official' | 'Reported'
export type Src = { label: string; url: string }
export type Moment = { date: string; kind: Kind; text: string; source: Src; status?: Status }
export type Said = { text: string; quote?: string; source: Src } | null
export type Situation = {
  slug: string; /** NBA IDs, the main player first. */ players: string[]; /** Basketball-Reference IDs, same order. */ ids: string[]; team: string; /** Where he went, once it is official. */ to?: string
  headline: string; short: string; why: string[]; role: string; player: Said; org: Said; timeline: Moment[]; /** Team code → what was reported, and by whom. */ interest: Record<string, { text: string; source: Src }>
  denied?: Record<string, { text: string; source: Src }>; /** Free to sign anywhere if released. */ minimum?: boolean; buyout?: string; history: string[]; reviewed: string
}
const ESPN = (id: string, slug: string): Src => ({ label: 'ESPN', url: `https://www.espn.com/nba/story/_/id/${id}/${slug}` })
const HR = (slug: string): Src => ({ label: 'Hoops Rumors', url: `https://www.hoopsrumors.com/2026/12/${slug}.html` })
const BUZZ = ESPN('50028196', '2026-27-nba-buzz-latest-live-updates-news-intel-trades-deals'), DD = ESPN('50875643', 'demar-derozan-nuggets-exploring-split-amid-reduced-role'), FORBES: Src = { label: 'Forbes, on Shams Charania’s report', url: 'https://www.forbes.com/sites/adamzagoria/2026/12/16/three-leading-suitors-for--washington-wizards-center-anthony-davis-report/' }
const BR_AD: Src = { label: 'Bleacher Report, on Jake Fischer’s report', url: 'https://bleacherreport.com/articles/25548357-new-anthony-davis-trade-rumors-link-cavaliers-t-wolves-potential-landing-spots-wizards-star' }, LAVINE = HR('heat-are-reportedly-zach-lavines-top-choice-if-hes-bought-out'), KNICKS = HR('knicks-rumors-core-trade-market-anunoby-bridges'), MONK = ESPN('50687617', 'tight-ankle-kept-monk-dnp-days-kings-fired-christie')

export const SITUATIONS: Situation[] = [
  {
    slug: 'demar-derozan-nuggets', players: ['201942'], ids: ['derozde01'], team: 'DEN', minimum: true, reviewed: '2026-12-24',
    headline: 'DeRozan and the Nuggets are working toward a split', short: 'He took himself out of Wednesday’s game and left the arena. Denver is looking at a trade or a release.',
    why: ['He signed for the veteran minimum in September, expecting to come off the bench for the first time since he was a rookie.', 'He told the team more than once that he was unhappy with his role and the style of play, according to ESPN.', 'Denver traded Aaron Gordon for Rui Hachimura, Kris Dunn and Derrick Jones Jr. on December 16. All three moved ahead of him in the rotation.'],
    role: 'He started every game he played for 16 straight seasons. In Denver he has been a reserve in all 26 of his games.',
    player: { text: 'He has not spoken since leaving the game. Earlier this season he said the adjustment to the bench was hard.', quote: 'I’d be lying if I told you it wasn’t tough.', source: DD }, org: { text: 'The team has made no public statement that ABO could find. ESPN reports that Denver has left the next step up to him.', source: DD },
    timeline: [
      { date: '2026-07-06', kind: 'Official', text: 'Sacramento waives DeRozan. Only part of his $25.7 million salary was guaranteed.', source: { label: 'Spotrac transactions', url: 'https://www.spotrac.com/nba/player/transactions/_/id/6327/demar-derozan' } },
      { date: '2026-09-08', kind: 'Official', text: 'He signs a one-year minimum contract with Denver, worth $3.9 million to him and $2.4 million against the cap.', source: { label: 'Spotrac transactions', url: 'https://www.spotrac.com/nba/player/transactions/_/id/6327/demar-derozan' }, status: 'Monitoring' },
      { date: '2026-12-15', kind: 'Reported', text: 'He becomes eligible to be traded. Shams Charania reports that Denver is open to trading anyone except Nikola Jokić.', source: BUZZ },
      { date: '2026-12-16', kind: 'Reported', text: 'Denver trades Aaron Gordon and Zeke Nnaji to the Clippers for Hachimura, Dunn and Jones.', source: BUZZ },
      { date: '2026-12-23', kind: 'Reported', text: 'He plays six minutes against the Lakers, takes himself out before halftime and leaves the arena early.', source: DD, status: 'Reported dissatisfaction' },
      { date: '2026-12-24', kind: 'Reported', text: 'Chris Haynes reports that his future in Denver is in question. Hours later Charania reports he will stay away while both sides work toward a separation.', source: DD, status: 'Trade discussions reported' },
    ],
    interest: {}, history: ['melo-rockets', 'iverson-grizzlies', 'westbrook-lakers', 'love-cavaliers'], buyout: 'A release costs Denver little. His full $3.9 million is guaranteed, and the $2.4 million cap charge stays unless he gives money back. He earned less than the $15 million limit that keeps bought-out players away from teams over the aprons, so all 29 other teams could sign him.',
  },
  {
    slug: 'anthony-davis-wizards', players: ['203076'], ids: ['davisan02'], team: 'WAS', reviewed: '2026-12-24',
    headline: 'Rival teams expect the Wizards to trade Anthony Davis', short: 'There are no extension talks. Golden State, Atlanta and Toronto are reported as the leading suitors.',
    why: ['Davis is 33 and can sign an extension worth up to about $276 million. Washington is building around much younger players.', 'He has a $62.8 million player option for next season. His agent has signaled he plans to turn it down, according to ESPN.', 'There is no reported fight between him and the team. This is about timing and money.'],
    role: 'He is still the first option when healthy. Back soreness kept him out on December 18 and 23.',
    player: { text: 'He has not asked for a trade in public. Brian Windhorst reports that he will not pressure Washington and will keep playing.', source: BUZZ }, org: { text: 'Washington has not said publicly that he is available. ESPN reports that no extension talks are active or expected before the deadline.', source: FORBES },
    timeline: [
      { date: '2026-11-30', kind: 'Reported', text: 'Charania reports that Davis and the Wizards will meet about his future, and that teams will look at trades if there is no long-term deal.', source: BUZZ, status: 'Monitoring' },
      { date: '2026-12-08', kind: 'Reported', text: 'No extension is expected. Atlanta, Golden State and Toronto are named as the leading suitors.', source: BUZZ, status: 'Trade interest reported' },
      { date: '2026-12-16', kind: 'Reported', text: 'Charania says rival executives expect a trade.', source: FORBES },
      { date: '2026-12-22', kind: 'Reported', text: 'Jake Fischer reports that Cleveland and Minnesota talked about it internally and found the price too high.', source: BR_AD },
      { date: '2026-12-23', kind: 'Reported', text: 'Davis sits out with back soreness for the second time in a week.', source: HR('wizards-notes-davis-coulibaly-george-riley-dybantsa-ukomadu') },
    ],
    interest: { GSW: { text: 'Named a leading suitor by Shams Charania.', source: FORBES }, ATL: { text: 'Named a leading suitor by Shams Charania.', source: FORBES }, TOR: { text: 'Named a leading suitor by Shams Charania.', source: FORBES }, ORL: { text: 'Asked about him before the season, Michael Scotto reported.', source: HR('southeast-notes-ad-magic-lavine-dort-wiggins-k-george') }, CLE: { text: 'Talked about it internally and found the price too high, Jake Fischer reported.', source: BR_AD }, MIN: { text: 'Talked about it internally and found the price too high, Jake Fischer reported.', source: BR_AD } },
    history: ['davis-pelicans', 'kawhi-spurs', 'butler-heat'],
  },
  {
    slug: 'zach-lavine-kings', players: ['203897'], ids: ['lavinza01'], team: 'SAC', reviewed: '2026-12-24',
    headline: 'The Kings are shopping LaVine, and a buyout could follow', short: 'Little trade interest is reported in his $49 million expiring deal. Miami is said to be his first choice if he is bought out.',
    why: ['Sacramento is rebuilding around rookie Darius Acuff Jr. and fired coach Doug Christie on December 3.', 'Other teams do not want to match a $49 million salary or pay the first-round pick the Kings are said to want.'],
    role: 'He is still starting and scoring, but Hoops Rumors expects his part to shrink as the season goes on.',
    player: { text: 'He has not asked for a trade in public. He praised Miami’s roster in a recent interview, Barry Jackson of the Miami Herald reported.', source: LAVINE }, org: { text: 'The Kings have not commented on a buyout.', source: LAVINE },
    timeline: [
      { date: '2026-12-03', kind: 'Reported', text: 'Sacramento fires Doug Christie after a 2–19 start. Mike Woodson takes over for now.', source: BUZZ, status: 'Monitoring' },
      { date: '2026-12-22', kind: 'Reported', text: 'Chris Mannix reports that the Kings are still trying to trade him and that interest is minimal. Miami would be his choice after a buyout, with Detroit and Dallas also possible.', source: LAVINE, status: 'Trade discussions reported' },
      { date: '2026-12-22', kind: 'Reported', text: 'Anthony Slater notes that Golden State cannot sign bought-out players who earned over $15 million.', source: BUZZ },
    ],
    interest: { MIA: { text: 'Reported by Chris Mannix as his first choice after a buyout.', source: LAVINE }, DET: { text: 'Named by Chris Mannix as a possible landing spot after a buyout.', source: LAVINE }, DAL: { text: 'Named by Chris Mannix as a possible landing spot after a buyout.', source: LAVINE } },
    denied: { GSW: { text: 'Cannot sign him after a buyout. A team over the first apron may not sign a released player who earned over about $15 million.', source: BUZZ } },
    buyout: 'He would likely have to give back a large part of what is left on his $49 million. He must be waived by March 1 to play in the playoffs for someone else. Teams over the first apron cannot sign him.', history: ['griffin-pistons', 'love-cavaliers', 'beal-suns'],
  },
  {
    slug: 'malik-monk-kings', players: ['1628370'], ids: ['monkma01'], team: 'SAC', reviewed: '2026-12-24',
    headline: 'Monk’s place in Sacramento is unsettled after a fine', short: 'The Kings fined him when he did not enter a game on November 30. He blamed a tight ankle and apologized to fans.',
    why: ['His minutes had been falling, and ESPN’s Anthony Slater says he was frustrated about it.', 'Coach Doug Christie asked him to check in against New Orleans and he did not go in. The two sides explain that differently.'],
    role: 'He came off the bench this season and lost minutes before the incident.',
    player: { text: 'He said his ankle was tight and he was not ready to go in, and he apologized to fans.', source: MONK }, org: { text: 'General manager Scott Perry fined him and held him out of the next game. The coach involved was fired that week.', source: MONK },
    timeline: [
      { date: '2026-11-30', kind: 'Reported', text: 'Monk does not enter the game against New Orleans when asked. Charania later reports it as a refusal.', source: MONK, status: 'Reported dissatisfaction' },
      { date: '2026-12-02', kind: 'Official', text: 'He is fined and does not play against Phoenix.', source: MONK },
      { date: '2026-12-03', kind: 'Reported', text: 'Sacramento fires Christie.', source: BUZZ },
      { date: '2026-12-04', kind: 'Official', text: 'Monk tells reporters that a tight ankle kept him out, and apologizes to fans.', source: MONK },
    ],
    interest: {}, history: ['westbrook-lakers', 'iverson-grizzlies'],
  },
  {
    slug: 'domantas-sabonis-kings', players: ['1627734'], ids: ['sabondo01'], team: 'SAC', reviewed: '2026-12-24',
    headline: 'Brooklyn and Toronto are linked to Sabonis', short: 'Sacramento is reported to want first-round picks for its center.',
    why: ['The Kings have one of the worst records in the league and are changing direction.', 'He is owed $48.6 million next season, so any team that trades for him takes on two years.'],
    role: 'He is still the starting center when healthy.', player: null, org: { text: 'Nothing on the record. Chris Mannix reports that the Kings want first-round draft capital in any deal.', source: LAVINE },
    timeline: [{ date: '2026-12-22', kind: 'Reported', text: 'Mannix names Brooklyn and Toronto as the main teams with interest.', source: LAVINE, status: 'Trade interest reported' }],
    interest: { BKN: { text: 'Named by Chris Mannix as a team with interest.', source: LAVINE }, TOR: { text: 'Named by Chris Mannix as a team with interest.', source: LAVINE } }, history: ['kawhi-spurs', 'davis-pelicans'],
  },
  {
    slug: 'knicks-starters', players: ['1628969', '1628384', '1628404'], ids: ['bridgmi01', 'anunoog01', 'hartjo01'], team: 'NYK', reviewed: '2026-12-24',
    headline: 'The champions are listening on Bridges, Anunoby and Hart', short: 'New York has lost most of its recent games. Only Jalen Brunson and Karl-Anthony Towns are reported as off the table.',
    why: ['New York lost eight of eleven games, and Brian Windhorst says it is measuring what its players are worth.', 'The payroll sits just under the second apron, which limits what the Knicks can add without sending someone out.'],
    role: 'All three are regular starters. A rival executive told the New York Post that Bridges looks the most available.',
    player: { text: 'Hart said the team is underachieving and that trades will be made if it does not start winning.', source: HR('josh-hart-trades-will-be-made-if-the-knicks-dont-start-winning') }, org: { text: 'Nothing on the record about any of the three. On December 24 the Knicks agreed to a four-year extension with Towns.', source: KNICKS },
    timeline: [
      { date: '2026-12-19', kind: 'Reported', text: 'Chris Haynes reports that New York would discuss anyone except Brunson and Towns.', source: KNICKS, status: 'Monitoring' },
      { date: '2026-12-22', kind: 'Reported', text: 'James Edwards of The Athletic reports that the Knicks are open to moving Anunoby, Bridges or Hart. Windhorst says they are searching but not offering players around.', source: KNICKS, status: 'Trade interest reported' },
      { date: '2026-12-24', kind: 'Reported', text: 'Towns agrees to a four-year, $220 million extension, Charania reports.', source: { label: 'Hoops Rumors', url: 'https://www.hoopsrumors.com/' } },
    ],
    interest: {}, history: ['irving-nets', 'butler-wolves'],
  },
  {
    slug: 'kristaps-porzingis-warriors', players: ['204001'], ids: ['porzikr01'], team: 'GSW', reviewed: '2026-12-24',
    headline: 'Golden State is shopping Porziņģis', short: 'He is open to a buyout if no trade comes, ESPN reports.',
    why: ['Golden State is over the first apron, so matching salary is the only way it can add a big name.', 'He makes $19.5 million this season and is owed $20.5 million next season.'],
    role: 'A part-time big man this season.', player: { text: 'Nothing on the record. ESPN reports that he is open to a buyout.', source: BUZZ }, org: null,
    timeline: [{ date: '2026-12-16', kind: 'Reported', text: 'Anthony Slater reports that the Warriors are shopping his contract, that no trade is close, and that he is open to a buyout.', source: BUZZ, status: 'Trade discussions reported' }],
    interest: {}, buyout: 'He is owed money for next season too, so a buyout would need a bigger discount. He earned over $15 million, so teams over the first apron could not sign him.', history: ['griffin-pistons', 'beal-suns'],
  },
  {
    slug: 'dejounte-murray-pelicans', players: ['1627749'], ids: ['murrade01'], team: 'NOP', to: 'PHX', reviewed: '2026-12-24',
    headline: 'Solved in three weeks: Murray went from New Orleans to Phoenix', short: 'He asked for a trade on November 13. The Suns sent Jalen Green for him on December 3.',
    why: ['New Orleans lost games by 51 and 34 points in the week he asked out.', 'He had been hurt for much of his time there.'],
    role: 'He started nine games for New Orleans this season before an ankle injury.',
    player: { text: 'He said rumors about his character before the trade hurt him.', source: { label: 'Bleacher Report', url: 'https://bleacherreport.com/articles/25541767-dejounte-murray-says-rumors-about-his-character-really-hurt-me-after-trade-suns-pelicans' } }, org: { text: 'New Orleans confirmed the request the same day and said it would look at trades that were in its best interest.', source: { label: 'WDSU', url: 'https://www.wdsu.com/article/report-dejounte-murray-requests-trade-from-new-orleans-pelicans/74426852' } },
    timeline: [
      { date: '2026-11-13', kind: 'Official', text: 'His agents ask for a trade. The Pelicans confirm it in a statement.', source: { label: 'WDSU', url: 'https://www.wdsu.com/article/report-dejounte-murray-requests-trade-from-new-orleans-pelicans/74426852' }, status: 'Trade requested' },
      { date: '2026-12-02', kind: 'Reported', text: 'Talks between the Suns and Pelicans restart, and Charania reports a deal that night.', source: ESPN('50670615', 'sources-suns-trading-jalen-green-pels-dejounte-murray'), status: 'Potential agreement' },
      { date: '2026-12-03', kind: 'Official', text: 'Phoenix gets Murray, a second-round pick and a second-round swap. New Orleans gets Jalen Green.', source: { label: 'Phoenix Suns', url: 'https://www.nba.com/suns/news/suns-add-guard-dejounte-murray-in-trade-with-new-orleans' }, status: 'Officially traded' },
    ],
    interest: {}, history: ['harden-rockets', 'irving-nets'],
  },
]

// ——— What happened before ———
/** `end` is the season it was settled. Games, scoring and team records come from ABO's own files. */
export type Case = { id: string; pid: string; name: string; end: number; from: string; to: string; title: string; why: string; how: string; got: string; money: string; after: string; lesson: string; url: string }
const W = (s: string) => `https://en.wikipedia.org/wiki/${s}`
export const CASES: Case[] = [
  { id: 'melo-rockets', pid: '2546', name: 'Carmelo Anthony', end: 2019, from: 'HOU', to: 'POR', title: 'A scorer who could not find a bench role', why: 'Houston used him off the bench and at power forward. It did not work, and he left the rotation after ten games.', how: 'The team announced in November 2018 that they would part ways. He was traded to Chicago in January and waived.', got: 'Tax savings. No player who helped.', money: 'He was on a minimum deal.', after: 'He sat out a year, then started for Portland and later played on as a reserve.', lesson: 'A quick split can cost an older scorer a full season before the right team calls.', url: W('Carmelo_Anthony') },
  { id: 'iverson-grizzlies', pid: '947', name: 'Allen Iverson', end: 2010, from: 'MEM', to: 'PHI', title: 'He would not come off the bench', why: 'Iverson signed with Memphis expecting to start and was used as a reserve.', how: 'He left the team after three games, and Memphis released him in November 2009.', got: 'Nothing.', money: 'A one-year deal, ended early.', after: 'He went back to Philadelphia in December. It was his last NBA season.', lesson: 'Refusing the role can end a great career faster than the role would have.', url: W('Allen_Iverson') },
  { id: 'westbrook-lakers', pid: '201566', name: 'Russell Westbrook', end: 2023, from: 'LAL', to: 'LAC', title: 'Moved to the bench, then moved on', why: 'A former MVP on a maximum salary did not fit beside LeBron James and Anthony Davis, and he became a reserve.', how: 'The Lakers traded him to Utah at the February 2023 deadline. Utah bought him out and he joined the Clippers.', got: 'D’Angelo Russell, Malik Beasley and Jarred Vanderbilt, for him, two others and a first-round pick.', money: 'His $47 million expiring deal was used to match salaries.', after: 'The Lakers reached the conference finals that spring. He became a starter for the Clippers.', lesson: 'Both sides can win if the team turns the salary into players who fit.', url: W('Russell_Westbrook') },
  { id: 'love-cavaliers', pid: '201567', name: 'Kevin Love', end: 2023, from: 'CLE', to: 'MIA', title: 'A calm buyout', why: 'He fell out of Cleveland’s rotation after years as a starter and a champion there.', how: 'The sides agreed on a buyout in February 2023.', got: 'Nothing on the court, and no public fight.', money: 'It was the last year of a large contract.', after: 'He signed with Miami, started in the playoffs and reached the Finals.', lesson: 'A buyout can suit a veteran who wants minutes more than money.', url: W('Kevin_Love') },
  { id: 'griffin-pistons', pid: '201933', name: 'Blake Griffin', end: 2021, from: 'DET', to: 'BKN', title: 'Giving money back to leave', why: 'Detroit was rebuilding and stopped playing him.', how: 'They agreed on a buyout in March 2021.', got: 'About $13 million in salary that he gave up.', money: 'Two seasons were left on his deal, so the discount was large.', after: 'He joined Brooklyn and started in the playoffs.', lesson: 'The more money is left, the more a player has to give up.', url: W('Blake_Griffin') },
  { id: 'beal-suns', pid: '203078', name: 'Bradley Beal', end: 2026, from: 'PHX', to: 'LAC', title: 'A buyout that stays on the books', why: 'Phoenix could not trade a maximum contract with a no-trade clause.', how: 'They agreed on a buyout in July 2025, and Phoenix spread the cost over five seasons.', got: 'Tax relief right away.', money: 'The contract list still shows $19.4 million a year for Phoenix.', after: 'He signed with the Clippers for much less.', lesson: 'Spreading the cost helps today and takes away room for years.', url: W('Bradley_Beal') },
  { id: 'davis-pelicans', pid: '203076', name: 'Anthony Davis', end: 2020, from: 'NOP', to: 'LAL', title: 'The same player, seven years earlier', why: 'Davis told New Orleans in January 2019 that he would not sign an extension.', how: 'The Pelicans waited until the summer and traded him to the Lakers.', got: 'Lonzo Ball, Brandon Ingram, Josh Hart and three first-round picks.', money: 'He signed a new maximum deal with the Lakers in 2020.', after: 'The Lakers won the title in his first season.', lesson: 'Waiting for the summer brought a bigger return than a rushed deadline deal.', url: W('Anthony_Davis') },
  { id: 'kawhi-spurs', pid: '202695', name: 'Kawhi Leonard', end: 2019, from: 'SAS', to: 'TOR', title: 'One year was enough', why: 'He and the Spurs disagreed over the treatment of an injury, and he asked out.', how: 'San Antonio traded him to Toronto in July 2018.', got: 'DeMar DeRozan, Jakob Poeltl and a first-round pick.', money: 'He had one season left, so Toronto took a risk.', after: 'Toronto won the 2019 title. He left for the Clippers a month later.', lesson: 'A contender can win with one season of a star, even if he leaves.', url: W('Kawhi_Leonard') },
  { id: 'butler-heat', pid: '202710', name: 'Jimmy Butler', end: 2025, from: 'MIA', to: 'GSW', title: 'Suspensions, then a trade', why: 'He wanted an extension Miami would not offer, and the team suspended him more than once.', how: 'Miami sent him to Golden State in February 2025 in a trade with several teams.', got: 'Andrew Wiggins, Davion Mitchell, Kyle Anderson and a protected first-round pick.', money: 'Golden State gave him a two-year extension at once.', after: 'The Warriors reached the second round that spring.', lesson: 'A public fight did not stop a trade, but the new team had to pay him.', url: W('Jimmy_Butler') },
  { id: 'butler-wolves', pid: '202710', name: 'Jimmy Butler', end: 2019, from: 'MIN', to: 'PHI', title: 'He asked out before the season', why: 'He told Minnesota in September 2018 that he would not re-sign.', how: 'The Wolves traded him to Philadelphia in November.', got: 'Robert Covington, Dario Šarić, Jerryd Bayless and a second-round pick.', money: 'He was on an expiring deal.', after: 'Philadelphia lost a seventh game to Toronto. He left for Miami that summer.', lesson: 'An expiring star brings back role players, not a new star.', url: W('Jimmy_Butler') },
  { id: 'irving-nets', pid: '202681', name: 'Kyrie Irving', end: 2023, from: 'BKN', to: 'DAL', title: 'From request to trade in two days', why: 'He and Brooklyn could not agree on an extension.', how: 'He asked for a trade on February 3, 2023, and Brooklyn sent him to Dallas two days later.', got: 'Spencer Dinwiddie, Dorian Finney-Smith, a first-round pick and second-round picks.', money: 'He was on an expiring deal and re-signed with Dallas.', after: 'Dallas missed the playoffs that year and reached the Finals the next.', lesson: 'The first months can look like a mistake and still turn out well.', url: W('Kyrie_Irving') },
  { id: 'harden-rockets', pid: '201935', name: 'James Harden', end: 2021, from: 'HOU', to: 'BKN', title: 'A star who forced the issue', why: 'He wanted to leave a team he thought was not good enough.', how: 'Houston traded him to Brooklyn in January 2021 in a four-team deal.', got: 'Victor Oladipo, three first-round picks from Brooklyn, one from Milwaukee, and four swaps.', money: 'He had two seasons and an option left.', after: 'Brooklyn lost in the second round. He asked out again a year later.', lesson: 'Picks can take years to pay off. Houston had the league’s worst record that season.', url: W('James_Harden') },
]
