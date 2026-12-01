'use client'
import { useState } from 'react'
import { championSeasons } from '@/lib/champions'
import { cpiFor, CPI_2026 } from '@/lib/cpi'
const championshipRecords = championSeasons.flatMap(s => s.players.map(p => ({...p, season:s.season, year:s.endYear, team:s.team, source:s.salarySource.url})))
const examples = [
 {name:'Allen Iverson',start:2000, salaries:[9000000,10130000,11250000,12375000,13500000,14625000,16453125,17184375],team:'Philadelphia / Denver'},
 {name:'James Harden',start:2014,salaries:[13701250,14728844,15756438,26540100,28299399,30421854,38199000],team:'Houston Rockets'}
].flatMap(p=>p.salaries.map((salary,i)=>({name:p.name,id:p.name,year:p.start+i,season:(p.start+i-1)+'–'+String(p.start+i).slice(-2),team:p.team,salary,source:'https://www.google.com/search?q='+encodeURIComponent(p.name+' historical NBA salary HoopsHype')})))
const sourced = [
{name:'Chris Paul',start:2014,salaries:[18668431,20068563,21468696,22868827,24599495,35654150,38506482,41358814,30800000],teams:['Los Angeles Clippers','Los Angeles Clippers','Los Angeles Clippers','Los Angeles Clippers','Houston Rockets','Houston Rockets','Oklahoma City Thunder','Phoenix Suns','Phoenix Suns'],source:'https://www.basketball-reference.com/players/p/paulch01.html'},
{name:'Damian Lillard',start:2013,salaries:[3065040,3202920,3340920,4236287,24328425,26153057,27977689,29802321,31626953,39344900],teams:['Portland Trail Blazers'],source:'https://www.basketball-reference.com/players/l/lillada01.html'},
{name:'Joel Embiid',start:2015,salaries:[4427640,4626960,4826160,6100266,25467250,25785591,29542010,31579390,33616770,47607350,51415938,55224526],teams:['Philadelphia 76ers'],source:'https://salarysport.com/basketball/player/joel-embiid/'},
{name:'John Stockton',start:1985,salaries:[null,150000,null,278000,300000,1050000,2000000,2100000,2200000,2400000,2600000,2800000,6000000,5000000,4000000,11000000,11000000,7000000,7875000],teams:['Utah Jazz'],source:'https://fanspo.com/nba/players/john-stockton/304/contract'},
{name:'Karl Malone',start:1986,salaries:[225000,null,835000,1350000,1800000,2260000,2556000,2854000,null,null,null,4657000,null,null,null,null,null,19250000],teams:['Utah Jazz'],source:'https://www.basketball-reference.com/players/m/malonka01.html'}
].flatMap(p=>p.salaries.map((salary,i)=>({name:p.name,id:p.name,year:p.start+i,season:(p.start+i-1)+'–'+String(p.start+i).slice(-2),team:p.teams[i]||p.teams[0],salary,source:p.name==='Karl Malone'&&p.start+i===1997?'https://groups.google.com/g/rec.sport.basketball.pro/c/7Jd9ggQPG7A':p.source})))
const featured = [
['Charles Barkley',1985,2000,'barklch01'],['Patrick Ewing',1986,2000,'ewingpa01'],['Reggie Miller',1988,2005,'millere01'],['Carmelo Anthony',2004,2017,'anthoca01'],['Russell Westbrook',2009,2019,'westbru01'],['Steve Nash',1997,2012,'nashst01'],['Tracy McGrady',1998,2009,'mcgratr01'],['Derrick Rose',2009,2016,'rosede01'],['Vince Carter',1999,2010,'cartevi01'],['Dwight Howard',2005,2012,'howardw01'],['Jimmy Butler',2020,2024,'butleji01'],['Paul George',2011,2024,'georgpa01']
] as const
const verifiedSeasonFigures: Record<string,Record<number,number>> = {'Patrick Ewing':{1996:18724000,1998:20500000,1999:18500000},'Reggie Miller':{1997:11250000}}
const featuredRecords = featured.flatMap(([name,start,end,slug])=>Array.from({length:end-start+1},(_,i)=>({name,id:name,year:start+i,season:(start+i-1)+'–'+String(start+i).slice(-2),team:'Team history pending',salary:verifiedSeasonFigures[name]?.[start+i]??null,source:'https://www.basketball-reference.com/players/'+slug[0]+'/'+slug+'.html'})))
const records = [...championshipRecords.filter(p=>![...examples,...sourced].some(e=>e.name===p.name&&e.year===p.year&&e.salary!==null)),...examples,...sourced.filter(e=>e.salary!==null||!championshipRecords.some(p=>p.name===e.name&&p.year===e.year))]
const names = [...new Set([...records,...featuredRecords].map(p=>p.name))].sort()
const fmt = (n:number) => Math.round(n).toLocaleString('en-US')
function Player({name,setName}:{name:string;setName:(v:string)=>void}){
 const [start,setStart]=useState(1985)
 const [end,setEnd]=useState(2026)
 const matches=[...records,...featuredRecords.filter(e=>!records.some(p=>p.name===e.name&&p.year===e.year))].filter(p=>p.name.toLowerCase()===name.trim().toLowerCase()&&p.year>=start&&p.year<=end).sort((a,b)=>a.year-b.year)
 const known=matches.filter(p=>typeof p.salary==='number')
 const total=known.reduce((sum,p)=>sum+(p.salary??0),0)
 const adjusted=known.filter(p=>!!cpiFor(p.year)).reduce((sum,p)=>sum+(p.salary??0)*CPI_2026/(cpiFor(p.year)||1),0)
 return <article className="min-w-0 rounded-xl border border-white/15 bg-slate-950/80 p-3 md:p-6">
 <label className="block text-sm font-semibold">NBA player name<input value={name} onChange={e=>setName(e.target.value)} placeholder="Search or enter any NBA player" className="mt-2 w-full rounded-lg border border-white/20 bg-slate-950 p-3" /></label>
 <select aria-label="Choose a player from existing records" value={names.includes(name)?name:''} onChange={e=>setName(e.target.value)} className="mt-2 w-full rounded-lg border border-white/20 bg-slate-950 p-2"><option value="">Choose from existing records</option>{names.filter(n=>!name||names.includes(name)||n.toLowerCase().includes(name.toLowerCase())).map(n=><option key={n}>{n}</option>)}</select>
 <h2 className="mt-5 break-words text-xl font-bold">{name || 'Select a player'}</h2>
 {name.trim() && <><p className="mt-3 text-sm text-slate-300">Full career earnings and contract history: not yet available in this database.</p><div className="mt-3 flex flex-wrap gap-3 text-sm"><a className="underline" href={'https://www.google.com/search?q='+encodeURIComponent(name+' NBA salary history HoopsHype')} target="_blank" rel="noreferrer">Find salary records</a><a className="underline" href={'https://www.google.com/search?q='+encodeURIComponent(name+' NBA contract history Spotrac SalarySwish')} target="_blank" rel="noreferrer">Find contracts</a></div></>}
 <div className="mt-4 grid gap-2 md:grid-cols-2">{([['Starting year',start,setStart],['Ending year',end,setEnd]] as const).map(([label,value,set])=><label key={label} className="text-sm">{label}<select className="block w-full rounded border border-white/20 bg-slate-950 p-2" value={value} onChange={e=>set(Number(e.target.value))}>{Array.from({length:81},(_,i)=>1947+i).filter(y=>label==='Starting year'?y<=end:y>=start).map(y=><option key={y}>{y}</option>)}</select></label>)}</div>
 <div className="mt-4 rounded-lg border border-white/15 p-3 text-sm"><p>Recorded salary total: {known.length?fmt(total):'Unavailable'}</p><p>Average recorded salary: {known.length?fmt(total/known.length):'Unavailable'}</p><p>2026 adjusted recorded total: {known.length&&known.every(p=>!!cpiFor(p.year))?fmt(adjusted):'Unavailable'}</p><p className="text-slate-400">{new Set(known.map(p=>p.year)).size} of {end-start+1} selected seasons have figures. Missing seasons are not zero. Historical records may require further verification.</p></div>
 <h3 className="mt-5 font-semibold">Available season salaries</h3>
 {matches.length===0?<p className="mt-2 text-sm text-slate-400">No matching salary records in the current dataset.</p>:matches.map(p=>{const cpi=cpiFor(p.year);return <div key={p.season+':'+p.id} className="mt-3 border-t border-white/10 pt-3 text-sm"><p className="font-semibold">{p.season} · {p.team}</p><p>Original USD: {p.salary===null?'Not verified':fmt(p.salary)}</p><p>2026 USD: {p.salary===null||!cpi?'Not verified':fmt(p.salary*CPI_2026/cpi)}</p><a className="text-xs underline" href={p.source} target="_blank" rel="noreferrer">Research source</a></div>})}
 </article>
}
export default function PlayersPage(){
 const [left,setLeft]=useState('James Harden')
 const [right,setRight]=useState('Allen Iverson')
 return <main className="mx-auto max-w-7xl px-4 py-8 md:px-8"><nav className="flex flex-wrap gap-4 text-sm"><a href="/" className="underline">Championship dashboard</a><span aria-current="page">NBA Player Financial Database</span></nav><h1 className="mt-8 text-3xl font-bold md:text-5xl">NBA Player Financial Database</h1><p className="mt-3 text-slate-300">Compare any two NBA players by name. Choose independent career periods, including two periods for the same player. Coverage includes championship records, sourced star salary histories, and provisional Harden and Iverson examples; other players can be entered for research.</p><div className="mt-6 grid grid-cols-2 gap-2 md:gap-6"><Player name={left} setName={setLeft}/><Player name={right} setName={setRight}/></div><p className="mt-5 text-xs text-slate-400">Amounts in USD. 2026 purchasing power uses provisional BLS CPI. Available season salaries are not complete career earnings.</p></main>
}
