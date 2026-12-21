// Original A Basketball Omnia research calculations. No external data is fetched here.
const finite = n => typeof n === 'number' && Number.isFinite(n)
const div = (n,d) => finite(n)&&finite(d)&&d>0?n/d:null
const mean = a => a.reduce((s,v)=>s+v,0)/a.length
export const ADVANCED_FIELDS = ['per','bpm','vorp','ws','ws48','dbpm','usg','onOff','ortg','drtg']
export function derivedStats(r) {
  const attempts=r.fga+0.44*r.fta
  return {
    threeRate:div(r.tpa,r.fga), freeThrowRate:div(r.fta,r.fga),
    pointsPerAttempt:div(r.pts,attempts), astTo:div(r.ast,r.tov),
    turnoverRate:r.tov==null?null:div(r.tov,attempts+r.tov),
    points36:r.pts==null?null:div(36*r.pts,r.min),
    mpg:div(r.min,r.g)
  }
}
export function midrank(value, population) {
  if(!finite(value)||!population.length||!population.every(finite))return null
  if(population.length===1)return 50
  return 100*(population.filter(v=>v<value).length+(population.filter(v=>v===value).length-1)/2)/(population.length-1)
}
// Percentile tiers are relative to the selected model, not actual awards or lineup roles.
export function modelTier(value,population) {
  if(population.length<30)return null
  const p=midrank(value,population)
  if(p===null)return null
  return p>=95?'MVP-level':p>=85?'All-NBA-level':p>=70?'All-Star-level':p>=40?'Starter-level':p>=15?'Rotation-level':'Developing'
}
export function quantile(values,p) {
  if(!values.length||!finite(p)||p<0||p>1||!values.every(finite))return null
  const sorted=[...values].sort((a,b)=>a-b), i=p*(sorted.length-1), lo=Math.floor(i), hi=Math.ceil(i)
  return sorted[lo]+(sorted[hi]-sorted[lo])*(i-lo)
}
// ABO Index compares model value with a fixed 35%-of-cap cost reference; the salary benchmark
// is a separate matched-sample quantile estimate, never a market appraisal.
export function contractBenchmarks(rated,cap) {
  const matched=rated.filter(p=>finite(p.value)&&finite(p.row.salary?.amount)&&p.row.salary.amount>0)
  if(!matched.length||new Set(matched.map(p=>p.row.season)).size!==1||new Set(matched.map(p=>p.row.playerId)).size!==matched.length)return []
  const values=matched.map(p=>p.value), salaries=matched.map(p=>p.row.salary.amount)
  return matched.map(p=>{
    const performance=matched.length>=5?midrank(p.value,values):null,cost=matched.length>=5?midrank(p.row.salary.amount,salaries):null
    const fair=performance===null?null:quantile(salaries,performance/100),gap=fair===null?null:fair-p.row.salary.amount
    const capShare=div(p.row.salary.amount,cap),burden=capShare===null?null:100*Math.min(1,capShare/0.35)
    return {row:p.row,performance,cost,modelValue:p.value,burden,cvi:burden===null?null:50+(p.value-burden)/2,fair,gap,capShare,gapShare:div(gap,cap)}
  }).sort((a,b)=>(b.cvi??-1)-(a.cvi??-1)||a.row.name.localeCompare(b.row.name))
}
export function priorSeason(season) {
  const m=/^(\d{4})–\d{2}$/.exec(season)
  if(!m)return null
  const y=Number(m[1]);return (y-1)+'–'+String(y).slice(-2)
}
export function seasonTrends(rows,allRows,minGames=10) {
  if(!rows.length)return []
  const previous=priorSeason(rows[0].season)
  const old=new Map(allRows.filter(r=>r.season===previous).map(r=>[r.playerId,r]))
  return rows.flatMap(row=>{
    const before=old.get(row.playerId)
    if(!before||before.g<20||row.g<minGames||row.pts==null||before.pts==null)return []
    const now=row.pts/row.g,prior=before.pts/before.g
    const a=div(row.pts,2*(row.fga+0.44*row.fta)),b=div(before.pts,2*(before.fga+0.44*before.fta))
    return [{row,before,now,prior,delta:now-prior,tsDelta:a===null||b===null?null:a-b}]
  }).sort((a,b)=>b.delta-a.delta||a.row.name.localeCompare(b.row.name))
}
// Last five appearances versus the preceding ten, all at least ten minutes.
// The threshold is a descriptive points-per-game change, not a prediction.
export function recentTrend(games) {
  const valid=games.filter(g=>g.min>=10).sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id))
  if(valid.length<15)return null
  const recent=valid.slice(-5),before=valid.slice(-15,-5)
  const now=mean(recent.map(g=>g.pts)),prior=mean(before.map(g=>g.pts)),delta=now-prior
  return {now,prior,delta,label:delta>=3?'Hot':delta<=-3?'Cold':'Steady',through:recent[4].date}
}
// Team power is our own two-input model. Requires complete 30-team official/approved data.
export function teamPower(rows) {
  if(rows.length!==30||new Set(rows.map(r=>r.id)).size!==30||rows.some(r=>!finite(r.net)||!finite(r.w)||!finite(r.g)||r.g<=0||r.w<0||r.w>r.g))return []
  const net=rows.map(r=>r.net),wins=rows.map(r=>r.w/r.g)
  return rows.map(r=>({...r,power:0.65*midrank(r.net,net)+0.35*midrank(r.w/r.g,wins)})).sort((a,b)=>b.power-a.power||a.name.localeCompare(b.name))
}
const urlOk=s=>typeof s==='string'&&/^https:\/\/[^\s]+$/.test(s)
const dateOk=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
// An operator must verify permission outside the app. The manifest records that evidence;
// it is not itself a grant of rights. Reject malformed/duplicate records rather than guessing.
export function approvedDatasets(input) {
  if(!input||!Array.isArray(input.datasets))throw Error('Expected datasets array')
  const keys=new Set()
  for(const d of input.datasets){
    if(!/^\d{4}–\d{2}$/.test(d.season)||!dateOk(d.asOf)||!d.source?.label||!urlOk(d.source.url)||typeof d.permission!=='string'||!d.permission.trim()||!Array.isArray(d.players))throw Error('Missing approved source metadata')
    for(const p of d.players){
      const key=d.season+'|'+p.playerId
      if(typeof p.playerId!=='string'||!p.playerId||keys.has(key)||!Number.isInteger(p.g)||p.g<1||p.g>82)throw Error('Invalid or duplicate player-season')
      keys.add(key)
      if(p.totals!=null){
        for(const [k,v] of Object.entries(p.totals)){
          if(!['min','gs','ast','trb','stl','blk','tov'].includes(k)||!finite(v)||v<0||(k!=='min'&&!Number.isInteger(v))||(k==='gs'&&v>p.g))throw Error('Invalid optional total '+k)
        }
      }
      if(p.advanced!=null){
        for(const [k,v] of Object.entries(p.advanced)){
          if(!ADVANCED_FIELDS.includes(k)||!finite(v)||(k==='usg'&&(v<0||v>100))||(['ortg','drtg'].includes(k)&&v<0))throw Error('Invalid advanced metric '+k)
        }
      }
      if(p.salary!=null&&(!finite(p.salary.amount)||p.salary.amount<=0||typeof p.salary.team!=='string'||!p.salary.team||!urlOk(p.salary.source)))throw Error('Invalid salary')
      if(p.games!=null){
        if(!Array.isArray(p.games)||p.games.length!==p.g||new Set(p.games.map(g=>g.id)).size!==p.games.length||p.games.some(g=>typeof g.id!=='string'||!g.id||!dateOk(g.date)||g.date>d.asOf||!finite(g.min)||g.min<0||g.min>70||!Number.isInteger(g.pts)||g.pts<0))throw Error('Invalid game logs')
      }
    }
  }
  return input.datasets
}
