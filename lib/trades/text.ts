// Server-only: short sentences built from the data files for the situation pages.
import formJson from '@/data/feeds/form.json'
import type { LeagueRow } from '@/lib/league/store'
import { CLUTCH } from '@/lib/ratings/store'
import { TEAM_NOW } from '@/lib/salary/team-names'
import { ASSETS } from '@/lib/trades/data'
import type { Asset } from '@/lib/trades/engine'

type Sum = { g: number; min: number; pts: number; fg: number; fga: number; ft: number; fta: number; trb: number; ast: number }
const forms = new Map((formJson.rows as unknown as { id: string; last5: Sum | null }[]).map((r) => [r.id, r.last5]))
export type Stretch = { label: string; g: number; mpg: number; ppg: number; fg: number; ts: number }
const stretch = (label: string, s: Sum): Stretch => ({ label, g: s.g, mpg: s.min / s.g, ppg: s.pts / s.g, fg: s.fga ? s.fg / s.fga : NaN, ts: s.fga + s.fta ? s.pts / (2 * (s.fga + 0.44 * s.fta)) : NaN })
/** His last five games against everything before them. */
export function lately(r: LeagueRow): [Stretch, Stretch] | null {
  const l = forms.get(r.id); if (!l || r.g - l.g < 5 || l.g < 3) return null
  const rest: Sum = { g: r.g - l.g, min: (r.mpT ?? r.mp * r.g) - l.min, pts: r.ptsT - l.pts, fg: r.fgT - l.fg, fga: r.fgaT - l.fga, ft: r.ftT - l.ft, fta: r.ftaT - l.fta, trb: 0, ast: 0 }
  return [stretch('Before', rest), stretch(`Last ${l.g} games`, l)]
}
const order = [...ASSETS].sort((a, b) => b.salary - a.salary).map((a) => a.id)
export const teamText = (t: string) => TEAM_NOW[t] ?? t
export const clutchText = (nba: string) => { const c = CLUTCH.find((x) => x.id === nba); return c ? `${c.pts} points in ${c.g} ${c.g === 1 ? 'game' : 'games'}` : null }
export const payRank = (id: string) => `${order.indexOf(id) + 1} of ${order.length}`
const mate = (a: Asset) => ASSETS.filter((x) => x.team === a.team && x.id !== a.id && x.mpg >= 24)
export function fitText(a: Asset): string {
  if (/^C/.test(a.pos)) return 'He is a big man, so he is best with shooters around him and guards who can pass to him near the rim.'
  if (a.tpa < 3) return `He takes only ${a.tpa.toFixed(1)} threes a game, so he needs shooters beside him. Lineups with two non-shooters would crowd his space.`
  const n = mate(a).filter((x) => (x.usg ?? 0) >= 25).length
  return n >= 2 ? `${n} other regulars already use a quarter of the plays, so he needs lineups where he can handle the ball without them.` : 'He shoots enough to play beside another scorer, so a defender or a rim protector would help most.'
}
export function improveText(a: Asset): string {
  const l = [a.tpa < 3 ? 'take more catch-and-shoot threes' : '', a.ast < 3 ? 'move the ball sooner' : '', a.stocks < 1 ? 'give more on defense' : ''].filter(Boolean)
  return l.length ? `The numbers point to a few things: ${l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0]}.` : 'His numbers have no obvious hole, so this is about when he plays and with whom.'
}
export function lostText(a: Asset, r: LeagueRow, loss: number): string[] {
  const team = teamText(a.team), out = [`${r.pts.toFixed(1)} points, ${r.trb.toFixed(1)} rebounds and ${r.ast.toFixed(1)} assists in ${r.mp.toFixed(0)} minutes a game.`]
  out.push(loss < -0.3 ? `ABO’s model says the ${team} would be ${Math.abs(loss).toFixed(1)} points per 100 possessions worse if his minutes went to players they already have.` : loss > 0.3 ? `ABO’s model says the ${team} would be ${loss.toFixed(1)} points per 100 possessions better if his minutes went to players they already have.` : `ABO’s model sees almost no change for the ${team} if his minutes went to players they already have.`)
  if (r.onOff !== null && r.onOff !== undefined) out.push(`They have been ${Math.abs(r.onOff).toFixed(1)} points per 100 possessions ${r.onOff >= 0 ? 'better' : 'worse'} with him on the court. Teammates and opponents affect that number.`)
  out.push(`A ${a.salary > 5e6 ? `$${(a.salary / 1e6).toFixed(1)} million salary that can be matched in a trade` : 'small contract, so there is little salary to trade'}.`)
  return out
}
