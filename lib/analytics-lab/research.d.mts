import type { LabRow, Rated } from './model'
export type Source = {label:string;url:string}
export type Advanced = Partial<Record<'per'|'bpm'|'vorp'|'ws'|'ws48'|'dbpm'|'usg'|'onOff'|'ortg'|'drtg',number>>
export type Game = {id:string;date:string;min:number;pts:number}
export type ApprovedPlayer = {playerId:string;g:number;totals?:Partial<Record<'min'|'gs'|'ast'|'trb'|'stl'|'blk'|'tov',number>>;advanced?:Advanced;salary?:{amount:number;team:string;source:string;note?:string};games?:Game[]}
export type ApprovedDataset = {season:string;asOf:string;source:Source;permission:string;players:ApprovedPlayer[]}
export const ADVANCED_FIELDS: (keyof Advanced)[]
export function approvedDatasets(input:unknown):ApprovedDataset[]
export function derivedStats(r:LabRow):{threeRate:number|null;freeThrowRate:number|null;pointsPerAttempt:number|null;astTo:number|null;turnoverRate:number|null;points36:number|null;mpg:number|null}
export function midrank(value:number|null,population:number[]):number|null
export function modelTier(value:number|null,population:number[]):string|null
export function quantile(values:number[],p:number):number|null
export function contractBenchmarks(rated:Rated[],cap:number|null):{row:LabRow;performance:number|null;cost:number|null;modelValue:number;burden:number|null;cvi:number|null;fair:number|null;gap:number|null;capShare:number|null;gapShare:number|null}[]
export function priorSeason(season:string):string|null
export function seasonTrends(rows:LabRow[],allRows:LabRow[],minGames?:number):{row:LabRow;before:LabRow;now:number;prior:number;delta:number;tsDelta:number|null}[]
export function recentTrend(games:Game[]):{now:number;prior:number;delta:number;label:'Hot'|'Cold'|'Steady';through:string}|null
export function teamPower<T extends {id:number;name:string;g:number;w:number;net:number}>(rows:T[]):(T&{power:number})[]
