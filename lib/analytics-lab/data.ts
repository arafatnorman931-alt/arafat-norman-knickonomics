import current from '@/data/current-season.json'
import context from '@/data/analytics-context.json'
import { historySeasons } from '@/lib/shooting/history'
import { championSeasons } from '@/lib/champions'
import { franchiseAbbr } from '@/lib/media'
import { type LabRow, validRow, keyOf } from './model'

type Snapshot = {season:string;updatedAt:string;coverage:string;coverageNote?:string;source:{label:string;url:string};players:(Omit<LabRow,'season'|'source'> & {sourceUrl?:string})[]}
const snapshot=current as unknown as Snapshot
export const LAB_SNAPSHOT = {season:snapshot.season,updatedAt:snapshot.updatedAt,coverage:snapshot.coverage,coverageNote:snapshot.coverageNote,source:snapshot.source}
type Context = {season:string|null;prior:Snapshot|null;rookies:{updatedAt:string;source:{label:string;url:string};ids:string[];nbaIds:number[]}|null;teams:{updatedAt:string;source:{label:string;url:string};rows:{id:number;name:string;g:number;w:number;l:number;off:number;def:number;net:number}[]}|null}
const extra=context as unknown as Context
export const LAB_CONTEXT=extra.season===snapshot.season?extra:{season:snapshot.season,prior:null,rookies:null,teams:null}
const rookieIds=new Set(LAB_CONTEXT.rookies?.ids??[])
const rookieNbaIds=new Set(LAB_CONTEXT.rookies?.nbaIds??[])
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
export const LAB_ROWS:LabRow[]=[...new Map([...history,...priorRows,...currentRows].filter(validRow).map(r=>[keyOf(r),r])).values()].map(r=>{
  const salary=salaries.get(keyOf(r))
  // Only same-season, same-team salary records; no combined traded seasons or prior-year salary substitution.
  return salary&&!r.team.includes('/')&&franchiseAbbr(r.team)!==null&&franchiseAbbr(r.team)===franchiseAbbr(salary.team)?{...r,salary:{amount:salary.amount,source:salary.source,note:salary.note}}:r
})
export const LAB_SEASONS=[...new Set(LAB_ROWS.map(r=>r.season))].sort((a,b)=>b.localeCompare(a))
