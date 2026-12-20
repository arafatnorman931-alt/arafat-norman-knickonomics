#!/usr/bin/env node
// Optional source-backed context. Failed requests retain the last matching-season snapshot.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { fetchBref, fetchNba, parseNbaStats, NBA_HEADERS, seasonEndYear, seasonLabel, validateRows } from './lib/sources.mjs'
const path=fileURLToPath(new URL('../data/analytics-context.json',import.meta.url))
const old=JSON.parse(readFileSync(path,'utf8'))
const ids=JSON.parse(readFileSync(new URL('../data/nba-player-ids.json',import.meta.url),'utf8')).ids
const idMap=Object.fromEntries(Object.entries(ids).map(([bref,nba])=>[nba,bref]))
const end=Number(process.env.SEASON_END_YEAR)||seasonEndYear()
const season=seasonLabel(end), nbaSeason=season.replace('–','-')
const next=old.season===season?{...old}:{season,prior:null,rookies:null,teams:null}
const stamp=()=>new Date().toISOString()
async function get(endpoint,params){
  const url='https://stats.nba.com/stats/'+endpoint+'?'+new URLSearchParams(params)
  const res=await fetch(url,{headers:NBA_HEADERS,signal:AbortSignal.timeout(30000)})
  if(!res.ok)throw Error('NBA response '+res.status)
  return res.json()
}
const common={LeagueID:'00',Season:nbaSeason,SeasonType:'Regular Season',PerMode:'Totals',LastNGames:'0',Month:'0',OpponentTeamID:'0',PaceAdjust:'N',Period:'0',PlusMinus:'N',Rank:'N',TeamID:'0'}
async function attempt(name,fn){try{await fn();console.log(name+': validated')}catch(e){console.warn(name+': '+e.message+'; retaining matching-season data')}}
if(!next.prior) await attempt('prior season',async()=>{
  let result
  try{result=await fetchBref(end-1,(url,opts)=>fetch(url,{...opts,signal:AbortSignal.timeout(30000)}));validateRows(result.rows)}
  catch{result=await fetchNba(end-1,idMap);validateRows(result.rows)}
  next.prior={season:seasonLabel(end-1),updatedAt:stamp(),source:result.source,players:result.rows}
})
await attempt('rookies',async()=>{
  const json=await get('leaguedashplayerstats',{...common,MeasureType:'Base',PlayerExperience:'Rookie'})
  const rows=parseNbaStats(json,idMap)
  // Guard against an ignored filter or an empty/truncated response.
  if(rows.length<5||rows.length>100||new Set(rows.map(r=>r.nbaId)).size!==rows.length)throw Error('unexpected rookie cohort')
  for(const r of rows)if(!Number.isInteger(r.nbaId)||r.nbaId<=0||r.g<=0||r.pts!==2*r.fg+r.tp+r.ft)throw Error('invalid rookie row')
  next.rookies={updatedAt:stamp(),source:{label:'NBA.com traditional stats, rookie filter',url:'https://www.nba.com/stats/players/traditional?Season='+nbaSeason+'&PlayerExperience=Rookie'},ids:rows.map(r=>r.playerId),nbaIds:rows.map(r=>r.nbaId)}
})
await attempt('team ratings',async()=>{
  const json=await get('leaguedashteamstats',{...common,MeasureType:'Advanced',PerMode:'PerGame'})
  const set=json.resultSets?.[0]??json.resultSet
  if(!set)throw Error('missing team table')
  const h=Object.fromEntries(set.headers.map((v,i)=>[v,i]))
  for(const k of ['TEAM_ID','TEAM_NAME','GP','W','L','OFF_RATING','DEF_RATING','NET_RATING'])if(!(k in h))throw Error('missing '+k)
  const rows=set.rowSet.map(r=>({id:r[h.TEAM_ID],name:r[h.TEAM_NAME],g:r[h.GP],w:r[h.W],l:r[h.L],off:r[h.OFF_RATING],def:r[h.DEF_RATING],net:r[h.NET_RATING]}))
  if(rows.length!==30||new Set(rows.map(r=>r.id)).size!==30||rows.some(r=>!Number.isInteger(r.id)||r.id<1610612737||r.id>1610612766||!r.name||![r.g,r.w,r.l].every(n=>Number.isInteger(n)&&n>=0)||r.g!==r.w+r.l||![r.off,r.def,r.net].every(Number.isFinite)||r.off<=0||r.def<=0||Math.abs(r.off-r.def-r.net)>0.21))throw Error('invalid team table')
  next.teams={updatedAt:stamp(),source:{label:'NBA.com advanced team statistics',url:'https://www.nba.com/stats/teams/advanced?Season='+nbaSeason},rows}
})
if(JSON.stringify(old)!==JSON.stringify(next))writeFileSync(path,JSON.stringify(next,null,1)+'\n')
