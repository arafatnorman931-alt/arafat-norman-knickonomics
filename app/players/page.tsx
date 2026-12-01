'use client'
import { useState } from 'react'
import { championSeasons } from '@/lib/champions'
import { cpiFor, CPI_2026 } from '@/lib/cpi'
const records = championSeasons.flatMap(s => s.players.map(p => ({...p, season:s.season, year:s.endYear, team:s.team, source:s.salarySource.url})))
const names = [...new Set(records.map(p=>p.name))].sort()
const fmt = (n:number) => Math.round(n).toLocaleString('en-US')
function Player({name,setName}:{name:string;setName:(v:string)=>void}){
 const matches=records.filter(p=>p.name.toLowerCase()===name.trim().toLowerCase()).sort((a,b)=>a.year-b.year)
 return <article className="min-w-0 rounded-xl border border-white/15 bg-slate-950/80 p-3 md:p-6">
 <label className="block text-sm font-semibold">NBA player name<input value={name} onChange={e=>setName(e.target.value)} placeholder="Search or enter any NBA player" className="mt-2 w-full rounded-lg border border-white/20 bg-slate-950 p-3" /></label>
 <select aria-label="Choose a player from existing records" value={names.includes(name)?name:''} onChange={e=>setName(e.target.value)} className="mt-2 w-full rounded-lg border border-white/20 bg-slate-950 p-2"><option value="">Choose from existing records</option>{names.filter(n=>!name||names.includes(name)||n.toLowerCase().includes(name.toLowerCase())).map(n=><option key={n}>{n}</option>)}</select>
 <h2 className="mt-5 break-words text-xl font-bold">{name || 'Select a player'}</h2>
 {name.trim() && <><p className="mt-3 text-sm text-slate-300">Full career earnings and contract history: not yet available in this database.</p><div className="mt-3 flex flex-wrap gap-3 text-sm"><a className="underline" href={'https://www.google.com/search?q='+encodeURIComponent(name+' NBA salary history HoopsHype')} target="_blank" rel="noreferrer">Find salary records</a><a className="underline" href={'https://www.google.com/search?q='+encodeURIComponent(name+' NBA contract history Spotrac SalarySwish')} target="_blank" rel="noreferrer">Find contracts</a></div></>}
 <h3 className="mt-5 font-semibold">Available season salaries</h3>
 {matches.length===0?<p className="mt-2 text-sm text-slate-400">No matching salary records in the current dataset.</p>:matches.map(p=>{const cpi=cpiFor(p.year);return <div key={p.season+':'+p.id} className="mt-3 border-t border-white/10 pt-3 text-sm"><p className="font-semibold">{p.season} · {p.team}</p><p>Original USD: {p.salary===null?'Not verified':fmt(p.salary)}</p><p>2026 USD: {p.salary===null||!cpi?'Not verified':fmt(p.salary*CPI_2026/cpi)}</p><a className="text-xs underline" href={p.source} target="_blank" rel="noreferrer">Source</a></div>})}
 </article>
}
export default function PlayersPage(){
 const [left,setLeft]=useState('James Harden')
 const [right,setRight]=useState('Stephen Curry')
 return <main className="mx-auto max-w-7xl px-4 py-8 md:px-8"><nav className="flex flex-wrap gap-4 text-sm"><a href="/" className="underline">Championship dashboard</a><span aria-current="page">NBA Player Financial Database</span></nav><h1 className="mt-8 text-3xl font-bold md:text-5xl">NBA Player Financial Database</h1><p className="mt-3 text-slate-300">Compare any two NBA players by name. Current salary coverage is limited to the existing championship dataset; other players can be entered for source research. Missing figures are never estimated.</p><div className="mt-6 grid grid-cols-2 gap-2 md:gap-6"><Player name={left} setName={setLeft}/><Player name={right} setName={setRight}/></div><p className="mt-5 text-xs text-slate-400">Amounts in USD. 2026 purchasing power uses provisional BLS CPI. Available season salaries are not complete career earnings.</p></main>
}
