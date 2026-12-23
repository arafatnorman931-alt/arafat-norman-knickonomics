'use client'
import { useMemo, useState } from 'react'
import { PlayerHeadshot } from '@/components/media'
import { NowLine } from '@/components/salary/salary-now'
import { endYearOf } from '@/lib/cpi'
import { capFor, SALARY_CAP_SOURCE, CURRENT_CAP_SOURCE, CURRENT_CAP_SEASON } from '@/lib/salary-cap'
import { keyOf, type LabRow, type Rated } from '@/lib/analytics-lab/model'
import { derivedStats, modelTier, contractBenchmarks, seasonTrends, recentTrend } from '@/lib/analytics-lab/research.mjs'

const th='whitespace-nowrap px-3 py-3 text-right font-medium'
const td='whitespace-nowrap px-3 py-2 text-right tabular-nums'
const fmt=(v:number|null|undefined,d=1)=>v==null?'—':v.toFixed(d)
const pct=(v:number|null|undefined)=>v==null?'—':(v*100).toFixed(1)+'%'
const money=(v:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(v)
const link='underline underline-offset-4'
const control='mt-1 block min-h-11 w-full rounded-lg border border-white/20 bg-slate-950 px-3 text-base'
const empty='mt-4 rounded-lg border border-white/10 p-4 text-sm text-slate-300'
function Person({r}:{r:LabRow}) {return <div className="flex items-center gap-2"><PlayerHeadshot id={r.playerId} name={r.name} team={r.team} nbaId={r.nbaId} size={36}/><div><div className="font-medium">{r.name}</div><div className="text-xs text-slate-400">{r.team} · {r.season}</div></div></div>}
function Source({r,advanced=false}:{r:LabRow;advanced?:boolean}){const s=advanced?r.advancedSource:r.source;return s?<a className={link} href={s.url} target="_blank" rel="noreferrer">{s.label}{advanced&&r.advancedAsOf?' · '+r.advancedAsOf:''}</a>:<>—</>}
const metrics:{label:string;get:(r:LabRow)=>number|null;format?:(v:number|null)=>string;advanced?:boolean;ascending?:boolean}[]=[
  {label:'3PA rate',get:r=>derivedStats(r).threeRate,format:pct},
  {label:'FTA rate',get:r=>derivedStats(r).freeThrowRate,format:pct},
  {label:'PTS / shooting attempt',get:r=>derivedStats(r).pointsPerAttempt,format:v=>fmt(v,2)},
  {label:'PTS / 36 min',get:r=>derivedStats(r).points36},
  {label:'MPG',get:r=>derivedStats(r).mpg},
  {label:'AST / TO',get:r=>derivedStats(r).astTo,format:v=>fmt(v,2)},
  {label:'Turnover rate',get:r=>derivedStats(r).turnoverRate,format:pct,ascending:true},
  {label:'PER',get:r=>r.advanced?.per??null,advanced:true},
  {label:'BPM',get:r=>r.advanced?.bpm??null,advanced:true},
  {label:'DBPM',get:r=>r.advanced?.dbpm??null,advanced:true},
  {label:'VORP',get:r=>r.advanced?.vorp??null,advanced:true},
  {label:'Win shares',get:r=>r.advanced?.ws??null,advanced:true},
  {label:'WS / 48',get:r=>r.advanced?.ws48??null,advanced:true,format:v=>fmt(v,3)},
  {label:'USG%',get:r=>r.advanced?.usg??null,advanced:true,format:v=>v===null?'—':fmt(v)+'%'},
  {label:'On/off',get:r=>r.advanced?.onOff??null,advanced:true},
  {label:'ORtg',get:r=>r.advanced?.ortg??null,advanced:true},
  {label:'DRtg',get:r=>r.advanced?.drtg??null,advanced:true,ascending:true},
]
export function AdvancedView({rated,visible}:{rated:Rated[];visible:(r:LabRow)=>boolean}){
  const [sort,setSort]=useState(2)
  const [limit,setLimit]=useState(50)
  const metric=metrics[sort]
  const pop=rated.flatMap(p=>p.score===null?[]:[p.score])
  const rows=rated.filter(p=>visible(p.row)).sort((a,b)=>{
    const x=metric.get(a.row),y=metric.get(b.row)
    return x===null?(y===null?0:1):y===null?-1:metric.ascending?x-y:y-x
  })
  return <><p className="mt-2 text-sm text-slate-300">Explore calculated rates and independently published advanced metrics. Missing fields remain blank. Tiers reflect the selected model, not official awards or roster roles.</p>
    <label className="mt-4 block max-w-sm text-sm">Sort metric<select className={control} value={sort} onChange={e=>{setSort(Number(e.target.value));setLimit(50)}}>{metrics.map((m,i)=><option key={m.label} value={i}>{m.label}</option>)}</select></label>
    <p className="mt-2 text-xs text-slate-400">{rows.filter(p=>metric.get(p.row)!==null).length} of {rows.length} displayed players have {metric.label}. Usage and shot rates describe style, not necessarily quality.</p>
    {rows.length?<div className="mt-4 overflow-x-auto"><table className="w-full min-w-[1450px] text-sm"><thead className="text-slate-400"><tr><th className="p-3 text-left">Player</th><th className={th}>Model tier</th>{metrics.map(m=><th key={m.label} className={th}>{m.label}</th>)}<th className={th}>Sources</th></tr></thead><tbody>{rows.slice(0,limit).map(p=><tr key={keyOf(p.row)} className="border-t border-white/10"><td className="p-2"><Person r={p.row}/></td><td className={td}>{modelTier(p.score,pop)??'—'}</td>{metrics.map(m=><td key={m.label} className={td}>{(m.format??fmt)(m.get(p.row))}</td>)}<td className={td}><div><Source r={p.row}/></div>{p.row.advancedSource&&<div><Source r={p.row} advanced/></div>}</td></tr>)}</tbody></table></div>:<p className={empty}>No players match the filters.</p>}
    {limit<rows.length&&<button className="mt-3 rounded-lg border border-white/20 px-4 py-2 text-sm" onClick={()=>setLimit(n=>n+50)}>Show 50 more</button>}
  </>
}
export function TrendsView({rows,allRows,minGames,visible}:{rows:LabRow[];allRows:LabRow[];minGames:number;visible:(r:LabRow)=>boolean}){
  const [mode,setMode]=useState<'season'|'recent'>('season')
  const [direction,setDirection]=useState<'rise'|'fall'>('rise')
  const trend=useMemo(()=>seasonTrends(rows,allRows,minGames),[rows,allRows,minGames])
  const recent=useMemo(()=>rows.flatMap(row=>{const t=row.games&&recentTrend(row.games);return t&&row.g>=minGames?[{row,...t}]:[]}),[rows,minGames])
  const list=trend.filter(t=>visible(t.row)).sort((a,b)=>direction==='rise'?b.delta-a.delta:a.delta-b.delta)
  const recentList=recent.filter(t=>visible(t.row)).sort((a,b)=>direction==='rise'?b.delta-a.delta:a.delta-b.delta)
  return <><div className="mt-3 flex flex-wrap gap-2">{(['season','recent'] as const).map(m=><button key={m} aria-pressed={mode===m} className={'rounded-lg border px-3 py-2 text-sm '+(mode===m?'border-[var(--team-accent)] bg-white/10':'border-white/20')} onClick={()=>setMode(m)}>{m==='season'?'Season changes':'Hot & cold'}</button>)}</div>
  <label className="mt-4 block max-w-sm text-sm">Direction<select className={control} value={direction} onChange={e=>setDirection(e.target.value as typeof direction)}><option value="rise">Biggest risers</option><option value="fall">Biggest fallers</option></select></label>
  {mode==='season'?<><p className="mt-3 text-sm text-slate-300">Compare PPG and true shooting with the immediately preceding season (at least 20 prior games). Historical coverage is curated; this is not a recent-game streak.</p>{list.length?<div className="mt-4 overflow-x-auto"><table className="w-full min-w-[700px] text-sm"><thead className="text-slate-400"><tr><th className="p-2 text-left">Player</th><th className={th}>Prior PPG</th><th className={th}>Current PPG</th><th className={th}>Δ PPG</th><th className={th}>Δ TS (pp)</th><th className={th}>Sources</th></tr></thead><tbody>{list.slice(0,50).map(t=><tr key={keyOf(t.row)} className="border-t border-white/10"><td className="p-2"><Person r={t.row}/></td><td className={td}>{fmt(t.prior)}</td><td className={td}>{fmt(t.now)}</td><td className={td}>{t.delta>0?'+':''}{fmt(t.delta)}</td><td className={td}>{t.tsDelta===null?'—':fmt(t.tsDelta*100)}</td><td className={td}><Source r={t.before}/> · <Source r={t.row}/></td></tr>)}</tbody></table></div>:<p className={empty}>No comparable prior-season records for this selection.</p>}</>:<><p className="mt-3 text-sm text-slate-300">Last five qualifying appearances versus the previous ten, using complete, permission-reviewed game logs. Hot/cold means at least +3/−3 PPG. Not a live prediction.</p>{recentList.length?<div className="mt-4 overflow-x-auto"><table className="w-full min-w-[680px] text-sm"><thead className="text-slate-400"><tr><th className="p-2 text-left">Player</th><th className={th}>Last 5 PPG</th><th className={th}>Previous 10</th><th className={th}>Change</th><th className={th}>Trend</th><th className={th}>Through</th><th className={th}>Source</th></tr></thead><tbody>{recentList.slice(0,50).map(t=><tr key={keyOf(t.row)} className="border-t border-white/10"><td className="p-2"><Person r={t.row}/></td><td className={td}>{fmt(t.now)}</td><td className={td}>{fmt(t.prior)}</td><td className={td}>{fmt(t.delta)}</td><td className={td}>{t.label}</td><td className={td}>{t.through}</td><td className={td}><Source r={t.row} advanced/></td></tr>)}</tbody></table></div>:<p className={empty}>Recent game logs unavailable. No hot/cold labels are inferred from season totals.</p>}</>}
  </>
}
export function ValueIndex({rated,season,visible}:{rated:Rated[];season:string;visible:(r:LabRow)=>boolean}){
  const cap=capFor(season)
  const all=useMemo(()=>contractBenchmarks(rated,cap),[rated,cap])
  const rows=all.filter(p=>visible(p.row))
  return <div className="mt-6 border-t border-white/15 pt-5"><h3 className="text-xl font-semibold">ABO Index</h3><p className="mt-2 text-sm text-slate-300">Compare the availability-weighted model score with salary burden, scaled against a fixed 35% of the season cap. ABO Index = 50 + (model value − burden score) / 2. Above 50 means model value exceeds the cost score. This is a descriptive index, not a market appraisal.</p><p className="mt-2 text-xs text-slate-400">ABO Index uses the selected model and a known cap. The separate salary benchmark requires at least five matched records; team/name filters do not change the benchmark. Salary cap: {cap===null?'unavailable':money(cap)} · <a className={link} href={(season===CURRENT_CAP_SEASON?CURRENT_CAP_SOURCE:SALARY_CAP_SOURCE).url} target="_blank" rel="noreferrer">Cap source</a>.</p>
  {rows.length?<><p className="mt-3 text-xs text-slate-400">{all.length} matched records in benchmark · {rows.length} displayed. Players without a listed salary are left out; this is not a market estimate.</p><div className="mt-3 overflow-x-auto"><table className="w-full min-w-[1050px] text-sm"><thead className="text-slate-400"><tr><th className="p-2 text-left">Player</th><th className={th}>ABO Index</th><th className={th}>Model value</th><th className={th}>Cost score</th><th className={th}>Original Salary</th><th className={th}>Model benchmark</th><th className={th}>Gap</th><th className={th}>Cap share</th><th className={th}>Gap / cap</th><th className={th}>Sources</th></tr></thead><tbody>{rows.map(p=><tr key={keyOf(p.row)} className="border-t border-white/10"><td className="p-2"><Person r={p.row}/></td><td className={td}><span className={'rounded px-2 py-1 font-semibold '+(p.cvi!==null&&p.cvi>50?'bg-emerald-500/20 text-emerald-100':p.cvi!==null&&p.cvi<50?'bg-red-500/20 text-red-100':'bg-white/10')}>{fmt(p.cvi)}</span></td><td className={td}>{fmt(p.modelValue)}</td><td className={td}>{fmt(p.burden)}</td><td className={td}>{money(p.row.salary!.amount)}<NowLine amount={p.row.salary!.amount} year={endYearOf(p.row.season)} /></td><td className={td}>{p.fair===null?'—':money(p.fair)}</td><td className={td}>{p.gap===null?'—':money(p.gap)}</td><td className={td}>{pct(p.capShare)}</td><td className={td}>{pct(p.gapShare)}</td><td className={td}><Source r={p.row}/> · <a className={link} href={p.row.salary!.source} target="_blank" rel="noreferrer">Salary</a>{p.row.salary?.corroboration&&<> · <a className={link} href={p.row.salary.corroboration} target="_blank" rel="noreferrer">Cross-check</a></>}{p.row.advancedSource&&<> · <Source r={p.row} advanced/></>}</td></tr>)}</tbody></table></div></>:<p className={empty}>{all.length?'No matched players for these filters.':'ABO Index unavailable: qualified same-season salary matches and valid model scores are required. No salaries are estimated or carried forward.'}</p>}</div>
}
export function ProofReferences(){return <div className="mt-5 border-t border-white/15 pt-4"><h3 className="font-semibold">Research inspiration and data rights</h3><p className="mt-2 text-sm text-slate-300">Proof Sports is an independent fan project, not an official NBA source. Its transparent evaluation, player tiers, form and contract research inspired these independent A Basketball Omnia views. No Proof Sports ratings, code or datasets are republished. The source pages identify Basketball-Reference as their data provider.</p><div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">{[['Methodology','https://proofsports.github.io/nba/methodology/'],['Player rankings','https://proofsports.github.io/nba/players/'],['Most valuable','https://proofsports.github.io/nba/most-valuable/'],['Team rankings','https://proofsports.github.io/nba/teams/'],['Award races','https://proofsports.github.io/nba/awards/'],['About / data source','https://proofsports.github.io/about/']].map(([label,url])=><a key={url} className={link} href={url} target="_blank" rel="noreferrer">{label}</a>)}</div><p className="mt-3 text-xs text-slate-400">Reference review: Dec 20, 2026. No redistribution permission established. Additional bulk statistics, game logs and salary inputs require documented provider permission. Existing repository data remains subject to its providers’ terms; attribution alone is not a license.</p></div>}

