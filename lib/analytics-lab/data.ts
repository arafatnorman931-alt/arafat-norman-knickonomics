import current from '@/data/current-season.json'
import context from '@/data/analytics-context.json'
import approved from '@/data/analytics-approved.json'
import { approvedDatasets } from './research.mjs'
import { historySeasons } from '@/lib/shooting/history'
import { championSeasons } from '@/lib/champions'
import { franchiseAbbr } from '@/lib/media'
import { reviewedSalary, reviewedBox } from '@/lib/reviewed-facts'
import { LEAGUE, LEAGUE_BY_ID, LEAGUE_SEASON } from '@/lib/league/store'
import { type LabRow, validRow, keyOf } from './model'

type Snapshot = {season:string;updatedAt:string;coverage:string;coverageNote?:string;source:{label:string;url:string};players:(Omit<LabRow,'season'|'source'> & {sourceUrl?:string})[]}
const snapshot=current as unknown as Snapshot
export const LAB_SNAPSHOT = {season:snapshot.season,updatedAt:snapshot.updatedAt,coverage:snapshot.coverage,coverageNote:snapshot.coverageNote?.replace(/Updated automatically each morning\./, 'Refresh requires verified provider permission.'),source:snapshot.source}
type Context = {season:string|null;prior:Snapshot|null;rookies:{updatedAt:string;source:{label:string;url:string};ids:string[];nbaIds:number[]}|null;teams:{updatedAt:string;source:{label:string;url:string};rows:{id:number;name:string;g:number;w:number;l:number;off:number;def:number;net:number}[]}|null}
const extra=context as unknown as Context
export const LAB_CONTEXT=extra.season===snapshot.season?extra:{season:snapshot.season,prior:null,rookies:null,teams:null}
const rookieIds=new Set(LAB_CONTEXT.rookies?.ids??[])
const rookieNbaIds=new Set(LAB_CONTEXT.rookies?.nbaIds??[])
// Fields the exact-totals file lacks come from the shared league store. Published per-game figures are
// multiplied by games so that dividing by games gives back exactly the published figure.
function fromLeague(r:LabRow):LabRow {
  const p=r.season===LEAGUE_SEASON?LEAGUE_BY_ID.get(r.playerId):undefined
  if(!p||p.g!==r.g)return r
  const fill=(have:number|null|undefined,perGame:number)=>have??perGame*r.g
  const url=LEAGUE.advanced.source
  return {...r,min:fill(r.min,p.mp),gs:r.gs??(p.startShare===null?null:p.startShare*r.g),ast:fill(r.ast,p.ast),trb:fill(r.trb,p.trb),stl:fill(r.stl,p.stl),blk:fill(r.blk,p.blk),tov:fill(r.tov,p.tov),
    rookie:r.rookie??p.rookie,
    ...(r.advancedSource?{checkedSource:r.advancedSource,checkedAsOf:r.advancedAsOf}:{}),
    advanced:{per:p.per??undefined,bpm:p.bpm??undefined,vorp:p.vorp??undefined,dbpm:p.dbpm??undefined},advancedSource:url,advancedAsOf:LEAGUE.advanced.asOf,
    salary:r.salary??(p.salary===null?undefined:{amount:p.salary,source:LEAGUE.salaries.source.url,note:`Listed season salary as of ${LEAGUE.salaries.asOf}.`})}
}
const currentRows:LabRow[]=snapshot.players.map(p=>({...p,season:snapshot.season,source:{label:p.sourceUrl?'Player source':snapshot.source.label,url:p.sourceUrl??snapshot.source.url},asOf:p.asOf??snapshot.updatedAt,rookie:LAB_CONTEXT.rookies?(rookieIds.has(p.playerId)||(p.nbaId!=null&&rookieNbaIds.has(p.nbaId))):undefined}))
const history:LabRow[]=historySeasons().map(p=>({...p}))
const prior=LAB_CONTEXT.prior
const priorRows:LabRow[]=prior?prior.players.map(p=>({...p,season:prior.season,source:prior.source,asOf:prior.updatedAt})):[]
const salaries=new Map<string,{team:string;amount:number;source:string;note?:string}>()
for(const s of championSeasons) for(const p of s.players) {
  const source=p.salarySource?.url??s.salarySource.url
  if(p.onRoster&&!p.twoWay&&p.salary!==null&&p.salary>0&&/^https:\/\//.test(source)) {
    salaries.set(s.season+'|'+p.id,{team:s.abbr,amount:p.salary,source,note:p.salaryNote})
  }
}
const approvedRows=new Map(approvedDatasets(approved).flatMap(d=>d.players.map(p=>[d.season+'|'+p.playerId,{dataset:d,player:p}] as const)))
export const LAB_ROWS:LabRow[]=[...new Map([...history,...priorRows,...currentRows].filter(validRow).map(r=>[keyOf(r),r])).values()].map(r=>{
  const salary=salaries.get(keyOf(r))
  // Only same-season, same-team salary records; no combined traded seasons or prior-year salary substitution.
  const sameTeam=(team:string)=>!r.team.includes('/')&&!/^(TOT|\d+TM)$/i.test(r.team)&&franchiseAbbr(r.team)!==null&&franchiseAbbr(r.team)===franchiseAbbr(team)
  const checked=reviewedBox(r)
  const reviewed=reviewedSalary(r)
  const base=salary&&sameTeam(salary.team)?{...checked,salary:{amount:salary.amount,source:salary.source,note:salary.note}}:reviewed?{...checked,salary:reviewed}:checked
  const match=approvedRows.get(keyOf(r))
  if(!match||match.player.g!==r.g)return fromLeague(base)
  const {player:p,dataset:d}=match
  const games=p.games?.length===r.g&&p.games.reduce((n,g)=>n+g.pts,0)===r.pts?p.games:undefined
  return {...base,...p.totals,advanced:p.advanced,advancedSource:d.source,advancedAsOf:d.asOf,games,
    ...(p.salary&&sameTeam(p.salary.team)?{salary:{amount:p.salary.amount,source:p.salary.source,note:p.salary.note}}:{})}
})
export const LAB_SEASONS=[...new Set(LAB_ROWS.map(r=>r.season))].sort((a,b)=>b.localeCompare(a))

