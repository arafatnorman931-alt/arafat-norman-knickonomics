import current from '@/data/current-season.json'
import { historySeasons } from '@/lib/shooting/history'
import { championSeasons } from '@/lib/champions'
import { franchiseAbbr } from '@/lib/media'
import { type LabRow, validRow, keyOf } from './model'

type Snapshot = {season:string;updatedAt:string;coverage:string;coverageNote?:string;source:{label:string;url:string};players:(Omit<LabRow,'season'|'source'> & {sourceUrl?:string})[]}
const snapshot=current as unknown as Snapshot
export const LAB_SNAPSHOT = {season:snapshot.season,updatedAt:snapshot.updatedAt,coverage:snapshot.coverage,coverageNote:snapshot.coverageNote,source:snapshot.source}
const currentRows:LabRow[]=snapshot.players.map(p=>({...p,season:snapshot.season,source:{label:p.sourceUrl?'Player source':snapshot.source.label,url:p.sourceUrl??snapshot.source.url},asOf:p.asOf??snapshot.updatedAt}))
const history:LabRow[]=historySeasons().map(p=>({...p}))
const salaries=new Map<string,{team:string;amount:number;source:string;note?:string}>()
for(const s of championSeasons) for(const p of s.players) {
  const source=p.salarySource?.url??s.salarySource.url
  if(p.onRoster&&!p.twoWay&&p.salary!==null&&p.salary>0&&/^https:\/\//.test(source)) {
    salaries.set(s.season+'|'+p.id,{team:s.abbr,amount:p.salary,source,note:p.salaryNote})
  }
}
export const LAB_ROWS:LabRow[]=[...new Map([...history,...currentRows].filter(validRow).map(r=>[keyOf(r),r])).values()].map(r=>{
  const salary=salaries.get(keyOf(r))
  // Only same-season, same-team salary records; no combined traded seasons or prior-year salary substitution.
  return salary&&!r.team.includes('/')&&franchiseAbbr(r.team)!==null&&franchiseAbbr(r.team)===franchiseAbbr(salary.team)?{...r,salary:{amount:salary.amount,source:salary.source,note:salary.note}}:r
})
export const LAB_SEASONS=[...new Set(LAB_ROWS.map(r=>r.season))].sort((a,b)=>b.localeCompare(a))
