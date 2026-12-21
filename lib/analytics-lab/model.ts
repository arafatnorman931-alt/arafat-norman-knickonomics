// Original A Basketball Omnia model. No missing metric is treated as zero.
import { derivedStats, type Advanced, type Game, type Source } from './research.mjs'
export type LabRow = {
  playerId: string; name: string; team: string; season: string; g: number;
  fg: number; fga: number; tp: number; tpa: number; ft: number; fta: number; pts: number | null;
  min?: number | null; gs?: number | null; ast?: number | null; trb?: number | null;
  stl?: number | null; blk?: number | null; tov?: number | null; rookie?: boolean;
  nbaId?: number; source: {label: string; url: string}; asOf?: string;
  salary?: {amount: number; source: string; note?: string; corroboration?: string};
  advanced?: Advanced; advancedSource?: Source; advancedAsOf?: string; games?: Game[];
  /** Individually checked box-score totals (a small named sample). */
  checkedSource?: Source; checkedAsOf?: string;
}
export const METRICS = ['scoring','efficiency','playmaking','defense','rebounding','impact','workload','ballSecurity'] as const
export type Metric = typeof METRICS[number]
export type Weights = Record<Metric, number>
export const DEFAULT_WEIGHTS: Weights = {scoring:60, efficiency:40, playmaking:0, defense:0, rebounding:0, impact:0, workload:0, ballSecurity:0}
export const FULL_WEIGHTS: Weights = {scoring:30, efficiency:25, playmaking:20, defense:15, rebounding:10, impact:0, workload:0, ballSecurity:0}
export const RESEARCH_WEIGHTS: Weights = {scoring:20,efficiency:15,playmaking:10,defense:10,rebounding:5,impact:25,workload:10,ballSecurity:5}
export const LABELS: Record<Metric,string> = {scoring:'Scoring',efficiency:'True shooting',playmaking:'Assists',defense:'Steals + blocks',rebounding:'Rebounds',impact:'Box plus/minus',workload:'Minutes per game',ballSecurity:'Ball security'}
export const ratio = (n: number | null | undefined, d: number | null | undefined): number | null =>
  n != null && d != null && Number.isFinite(n) && Number.isFinite(d) && d > 0 ? n/d : null
export const perGame = (n: number | null | undefined, r: LabRow) => ratio(n,r.g)
export const ts = (r: LabRow) => ratio(r.pts,2*(r.fga+0.44*r.fta))
export const efg = (r: LabRow) => ratio(r.fg+0.5*r.tp,r.fga)
export const keyOf = (r: LabRow) => r.season+'|'+r.playerId
export function validRow(r: LabRow) {
  const counts = [r.g,r.fg,r.fga,r.tp,r.tpa,r.ft,r.fta]
  return counts.every(n=>Number.isInteger(n)&&n>=0) && r.g>0 && r.fg<=r.fga && r.tp<=r.tpa && r.tp<=r.fg && r.tpa<=r.fga && r.ft<=r.fta && (r.pts===null || (Number.isInteger(r.pts)&&r.pts===2*r.fg+r.tp+r.ft))
}
export function metric(r: LabRow,k: Metric): number | null {
  switch(k) {
    case 'scoring': return perGame(r.pts,r)
    case 'efficiency': return ts(r)
    case 'playmaking': return perGame(r.ast,r)
    case 'defense': return r.stl==null||r.blk==null?null:perGame(r.stl+r.blk,r)
    case 'rebounding': return perGame(r.trb,r)
    case 'impact': return r.advanced?.bpm??null
    case 'workload': return derivedStats(r).mpg
    case 'ballSecurity': {const v=derivedStats(r).turnoverRate;return v===null?null:-v}
  }
}
// Midrank percentile: ties receive the same score. A one-player cohort is neutral.
export function percentile(value: number | null, values: number[]): number | null {
  if(value===null || !Number.isFinite(value) || !values.length) return null
  if(values.length===1) return 50
  const below=values.filter(v=>v<value).length, equal=values.filter(v=>v===value).length
  return Math.max(0,Math.min(100,100*(below+Math.max(0,equal-1)/2)/(values.length-1)))
}
export function validWeights(w: Weights) {
  return METRICS.every(k=>Number.isFinite(w[k])&&w[k]>=0&&w[k]<=100) && METRICS.reduce((s,k)=>s+w[k],0)===100
}
export type Rated = {row:LabRow; metrics:Record<Metric,number|null>; score:number|null; value:number|null; role:number|null; defense:number|null}
export function rankRows(rows: LabRow[], weights: Weights, minGames=10, minFga=3): Rated[] {
  const qualified=rows.filter(r=>validRow(r)&&r.g>=minGames&&r.fga/r.g>=minFga)
  const active=METRICS.filter(k=>weights[k]>0)
  const complete=qualified.filter(r=>active.every(k=>metric(r,k)!==null))
  const games=complete.map(r=>r.g)
  const populations=Object.fromEntries(METRICS.map(k=>[k,complete.map(r=>metric(r,k)).filter((n):n is number=>n!==null)])) as Record<Metric,number[]>
  const defensePopulation=qualified.map(r=>metric(r,'defense')).filter((n):n is number=>n!==null)
  const rolePopulation=qualified.filter(r=>r.fga/r.g<=10 && ts(r)!==null).map(r=>ts(r)!)
  return qualified.map(row=>{
    const metrics=Object.fromEntries(METRICS.map(k=>[k,percentile(metric(row,k),populations[k])])) as Record<Metric,number|null>
    const score=validWeights(weights)&&active.every(k=>metrics[k]!==null)?active.reduce((s,k)=>s+weights[k]*metrics[k]!/100,0):null
    const availability=percentile(row.g,games)
    return {row,metrics,score,value:score===null||availability===null?null:0.7*score+0.3*availability,
      role:row.fga/row.g<=10?percentile(ts(row),rolePopulation):null,
      defense:percentile(metric(row,'defense'),defensePopulation)}
  })
}
export const descending = (a:number|null,b:number|null) => a===null?(b===null?0:1):b===null?-1:b-a
export function ordered(rows:Rated[], field:'score'|'value'|'role'|'defense') {
  return [...rows].filter(r=>r[field]!==null).sort((a,b)=>descending(a[field],b[field])||a.row.name.localeCompare(b.row.name)||keyOf(a.row).localeCompare(keyOf(b.row)))
}
export function contractEfficiency(r:LabRow) {
  return r.salary && r.salary.amount>0 ? ratio(r.pts,r.salary.amount/1e6) : null
}
// Team shooting aggregate is NOT official team totals: combined/traded rows excluded.
export function teamShooting(rows:LabRow[], normalize:(team:string)=>string|null) {
  const groups=new Map<string,{team:string;players:number;fg:number;fga:number;tp:number;fta:number;pts:number}>()
  for(const r of rows) {
    if(!validRow(r)||r.pts===null||r.team.includes('/')||/^(TOT|\d+TM)$/i.test(r.team)) continue
    const team=normalize(r.team)
    if(!team) continue
    const t=groups.get(team)??{team,players:0,fg:0,fga:0,tp:0,fta:0,pts:0}
    t.players++;t.fg+=r.fg;t.fga+=r.fga;t.tp+=r.tp;t.fta+=r.fta;t.pts+=r.pts
    groups.set(team,t)
  }
  return [...groups.values()].map(t=>({...t,ts:ratio(t.pts,2*(t.fga+0.44*t.fta)),efg:ratio(t.fg+0.5*t.tp,t.fga)})).sort((a,b)=>descending(a.ts,b.ts)||a.team.localeCompare(b.team))
}

