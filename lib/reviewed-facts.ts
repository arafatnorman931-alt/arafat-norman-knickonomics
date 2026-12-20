// Individually checked public facts, not a syndicated feed or bulk copy of a provider's dataset.
// Review date: 2026-12-20. See docs/data-coverage-review.md for sources, limitations and rights.
import { franchiseAbbr } from '@/lib/media'
import type { LabRow } from '@/lib/analytics-lab/model'

export const FACT_REVIEW_DATE = '2026-12-20'
const proof = (slug: string) => 'https://proofsports.github.io/nba/player/' + slug + '/'
const swish = (slug: string) => 'https://www.salaryswish.com/players/' + slug
const spreadsheet = (slug: string) => 'https://spreadsheetsports.com/salary-cap/' + slug + '/'
type Contract = {
  playerId: string; name: string; team: string; teamName: string; season: string; amount: number;
  source: string; corroboration: string; secondary?: string; reviewed: string; note: string
}
function contract(playerId: string, name: string, team: string, teamName: string, amount: number, slug: string, proofSlug=slug, secondary?: string): Contract {
  return {playerId,name,team,teamName,season:'2026–27',amount,source:swish(slug),corroboration:proof(proofSlug),secondary,reviewed:FACT_REVIEW_DATE,
    note:'Reported 2026–27 scheduled season salary, individually cross-checked on Dec 20, 2026; not cash earned to date or total contract value.'}
}
export const REVIEWED_CURRENT_CONTRACTS: Contract[] = [
  contract('wembavi01','Victor Wembanyama','SAS','San Antonio Spurs',16_868_246,'victor-wembanyama'),
  contract('gilgesh01','Shai Gilgeous-Alexander','OKC','Oklahoma City Thunder',40_806_150,'shai-gilgeousalexander','shai-gilgeous-alexander',spreadsheet('oklahoma-city-thunder')),
  contract('brunsja01','Jalen Brunson','NYK','New York Knicks',37_739_521,'jalen-brunson','jalen-brunson',spreadsheet('new-york-knicks')),
  contract('hardeja01','James Harden','CLE','Cleveland Cavaliers',30_647_619,'james-harden'),
  contract('jokicni01','Nikola Jokić','DEN','Denver Nuggets',59_033_114,'nikola-jokic'),
  contract('anunoog01','OG Anunoby','NYK','New York Knicks',42_500_000,'og-anunoby','og-anunoby',spreadsheet('new-york-knicks')),
  contract('bridgmi01','Mikal Bridges','NYK','New York Knicks',33_482_145,'mikal-bridges','mikal-bridges',spreadsheet('new-york-knicks')),
  contract('hartjo01','Josh Hart','NYK','New York Knicks',20_923_760,'josh-hart','josh-hart',spreadsheet('new-york-knicks')),
  contract('townska01','Karl-Anthony Towns','NYK','New York Knicks',57_078_728,'karl-anthony-towns','karl-anthony-towns',spreadsheet('new-york-knicks')),
  contract('curryst01','Stephen Curry','GSW','Golden State Warriors',62_587_158,'stephen-curry'),
  contract('barnesc01','Scottie Barnes','TOR','Toronto Raptors',41_754_690,'scottie-barnes'),
  contract('tatumja01','Jayson Tatum','BOS','Boston Celtics',58_456_566,'jayson-tatum'),
  contract('flaggco01','Cooper Flagg','DAL','Dallas Mavericks',14_517_480,'cooper-flagg'),
  contract('murraja01','Jamal Murray','DEN','Denver Nuggets',50_105_628,'jamal-murray'),
  contract('bookede01','Devin Booker','PHX','Phoenix Suns',57_078_728,'devin-booker'),
  contract('mitchdo01','Donovan Mitchell','CLE','Cleveland Cavaliers',50_105_628,'donovan-mitchell'),
  contract('maxeyty01','Tyrese Maxey','PHI','Philadelphia 76ers',40_770_520,'tyrese-maxey'),
  contract('cunnica01','Cade Cunningham','DET','Detroit Pistons',50_105_628,'cade-cunningham'),
]
export function reviewedSalary(row: Pick<LabRow,'season'|'playerId'|'team'>) {
  if (row.team.includes('/') || /^(TOT|\d+TM)$/i.test(row.team)) return undefined
  const match=REVIEWED_CURRENT_CONTRACTS.find(c=>c.season===row.season && c.playerId===row.playerId && franchiseAbbr(row.team)===c.team)
  return match ? {amount:match.amount,source:match.source,note:match.note,corroboration:match.corroboration} : undefined
}

// Small named sample of ordinary box-score totals from NBA.com or StatMuse, checked against every shooting
// count and the team in the existing Basketball-Reference snapshot. Never apply to a newer,
// changed snapshot. Do not treat the sample as a full league-wide defensive/advanced dataset.
type Fingerprint = Pick<LabRow,'g'|'pts'|'fg'|'fga'|'tp'|'tpa'|'ft'|'fta'>
type CheckedBox = { playerId:string; team:string; fingerprint:Fingerprint; totals: Required<Pick<LabRow,'min'|'trb'|'ast'|'stl'|'blk'|'tov'>>; source:string }
const nbaTotals='https://www.nba.com/stats/leaders?PerMode=Totals&Season=2026-27&SeasonType=Regular+Season&StatCategory=PTS'
function box(playerId:string,team:string,counts:[number,number,number,number,number,number,number,number],stats:[number,number,number,number,number,number],source=nbaTotals): CheckedBox {
  const [g,pts,fg,fga,tp,tpa,ft,fta]=counts
  const [min,trb,ast,stl,blk,tov]=stats
  return {playerId,team,fingerprint:{g,pts,fg,fga,tp,tpa,ft,fta},totals:{min,trb,ast,stl,blk,tov},source}
}
export const REVIEWED_BOX: CheckedBox[]=[
  box('wembavi01','SAS',[27,865,317,595,60,174,171,217],[852,339,85,37,101,58]),
  box('doncilu01','LAL',[23,837,268,586,110,305,191,223],[837,154,180,41,12,114]),
  box('gilgesh01','OKC',[26,799,282,611,59,164,176,209],[889,108,134,23,22,53]),
  box('brunsja01','NYK',[28,710,252,589,68,192,138,173],[988,80,169,22,8,60]),
  box('jokicni01','DEN',[26,625,238,451,34,105,115,134],[946,265,227,39,20,99],'https://www.nba.com/stats/leaders?PerMode=Totals'),
  box('hardeja01','CLE',[26,493,140,339,75,187,138,154],[878,122,169,24,12,79],'https://www.nba.com/stats/leaders?PerMode=Totals&Season=2026-27&SeasonType=Regular+Season&StatCategory=FG3M'),
  box('bridgmi01','NYK',[28,312,128,285,45,135,11,16],[830,103,79,29,16,36],'https://www.nba.com/stats/leaders?PerMode=Totals&StatCategory=STL'),
  box('townska01','NYK',[26,554,198,360,47,121,111,142],[851,343,105,21,21,74]),
  box('bookede01','PHO',[27,694,231,503,59,169,173,196],[947,76,136,27,6,69],'https://www.nba.com/stats/leaders?PerMode=Totals'),
  box('flaggco01','DAL',[26,692,233,478,39,130,187,213],[910,178,200,57,26,91],'https://www.nba.com/stats/leaders?PerMode=Totals'),
  box('tatumja01','BOS',[25,686,220,507,78,218,168,200],[875,178,175,26,15,87],'https://www.nba.com/stats/leaders?PerMode=Totals&Season=2026-27&SeasonType=Regular+Season&StatCategory=FG3M'),
  box('mitchdo01','CLE',[27,682,248,507,69,195,117,147],[916,119,140,42,11,75],'https://www.nba.com/stats/leaders?PerMode=Totals&Season=2026-27&SeasonType=Regular+Season&StatCategory=FG3M'),
  box('maxeyty01','PHI',[27,662,215,461,57,176,175,195],[947,89,142,32,13,50],'https://www.nba.com/stats/leaders?PerMode=Totals'),
  box('murraja01','DEN',[25,651,218,436,78,179,137,153],[908,112,138,35,24,60],'https://www.nba.com/stats/leaders?PerMode=Totals'),
  box('barnesc01','TOR',[20,561,224,442,18,63,95,128],[699,136,111,31,23,55],'https://www.nba.com/stats/leaders?PerMode=Totals&StatCategory=PTS'),
  box('curryst01','GSW',[15,431,128,247,71,148,104,106],[417,55,60,11,3,27],'https://www.nba.com/stats/leaders?PerMode=Totals&StatCategory=PTS'),
  box('cunnica01','DET',[15,363,128,274,29,92,78,94],[522,76,125,20,13,49],'https://www.statmuse.com/nba/ask/cade-cunningham-total-points'),
]
export function reviewedBox(row: LabRow): LabRow {
  const match=REVIEWED_BOX.find(b=>b.playerId===row.playerId&&b.team===row.team)
  if (!match || row.season!=='2026–27' || row.asOf?.slice(0,10)!==FACT_REVIEW_DATE ||
      !Object.entries(match.fingerprint).every(([key,v])=>row[key as keyof Fingerprint]===v)) return row
  // Never replace upstream fields that were already supplied.
  const totals=Object.fromEntries(Object.entries(match.totals).filter(([k])=>row[k as keyof LabRow]==null))
  return Object.keys(totals).length ? {...row,...totals,advancedSource:{label:(match.source.includes('statmuse.com')?'StatMuse':'NBA.com')+' · individually checked box-score totals',url:match.source},advancedAsOf:FACT_REVIEW_DATE} : row
}
