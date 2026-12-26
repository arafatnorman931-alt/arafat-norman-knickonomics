// Turns a typed question into a checked plan. No AI and no outside calls: words are matched against the site's own lists.
import { TEAM_WORDS, distance, fold } from '@/lib/players/search.mjs'
import type { Cond, Context, Plan, StatKey, Topic } from '@/lib/ask/types'

export type Person = { id: string; name: string; weight: number; aliases: string[]; active: boolean }
export const NOW_END = 2027

const STATS: [StatKey, string[]][] = [
  ['ts', ['true shooting percentage', 'true shooting', 'ts%', 'ts']], ['efg', ['effective field goal percentage', 'effective field goal', 'efg%', 'efg']],
  ['tpPct', ['three point percentage', '3 point percentage', 'three point shooters', '3 point shooters', 'three point shooter', '3 point shooter', '3pt percentage', 'three point shooting', '3 point shooting', '3p%', '3pt%', 'from three', 'from 3', 'from deep']], ['ftPct', ['free throw percentage', 'free throw shooting', 'free throw shooters', 'free throw shooter', 'ft%', 'free throws', 'from the line']],
  ['fgPct', ['field goal percentage', 'shooting percentage', 'fg%', 'from the field', 'field goals', 'shooting']],
  ['per', ['player efficiency rating', 'per rating', 'efficiency rating']], ['usg', ['usage rate', 'usage']], ['bpm', ['box plus minus', 'bpm']], ['vorp', ['value over replacement', 'vorp']],
  ['tp', ['three pointers', 'three-pointers', '3 pointers', '3pointers', 'threes', '3s', '3pm', 'triples']], ['tov', ['turnovers', 'turnover']], ['trb', ['rebounds', 'rebound', 'rebounding', 'rebounder', 'rebounders', 'boards', 'rpg', 'reb']],
  ['ast', ['assists', 'assist', 'passer', 'passers', 'dimes', 'apg', 'ast', 'playmaker']], ['stl', ['steals', 'steal', 'spg']], ['blk', ['blocks', 'block', 'blocked shots', 'blocked', 'shot blocker', 'shot blockers', 'bpg']],
  ['pts', ['points per game', 'points', 'point', 'scoring', 'scorer', 'scorers', 'scored', 'score', 'ppg', 'pts', 'buckets']], ['min', ['minutes', 'mpg']], ['g', ['games played', 'games']],
]
const STAT_WORDS = STATS.flatMap(([k, l]) => l.map((w) => [fold(w), k] as [string, StatKey])).sort((a, b) => b[0].length - a[0].length)
export const AWARD_WORDS: [string, string[]][] = [
  ['apoy', ['abo player of the year', 'apoy']], ['fmvp', ['finals mvp', 'finals most valuable player', 'fmvp']], ['mvp', ['most valuable player', 'mvps', 'mvp']], ['dpoy', ['defensive player of the year', 'dpoy']], ['roy', ['rookie of the year', 'roy']], ['smoy', ['sixth man of the year', 'sixth man', '6th man', 'smoy']],
  ['mip', ['most improved player', 'most improved', 'mip']], ['coy', ['coach of the year', 'coy']], ['clutch', ['clutch player of the year', 'clutch player']], ['all-nba', ['all nba']], ['all-defensive', ['all defensive', 'all defense']], ['all-rookie', ['all rookie']], ['all-star', ['all stars', 'all star']],
]
const NUMBER_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, first: 1, second: 2, third: 3, fourth: 4, fifth: 5 }
// Surnames and first names that are also everyday or basketball words. They need a full name to count as a player.
const COMMON = new Set('a an and the of in on at to for by with from or is are was were be been did do does has have had who whom whose which what when where why how many much most least more less than best worst top great greatest good better bad high highest low lowest big biggest large largest long short young old new year years season seasons game games player players team teams nba basketball ever time all each every any some only just now today current currently last next this that these those there then his her their he she they it its about between before after since during while under over above below at least per percent average averaged averaging win wins won winner winners loss losses record records history historical historic career careers prime peak title titles championship championships champion champions finals playoffs playoff regular pay paid salary salaries money earn earned earning contract contracts payroll cap tax worth value price cost rich build built make made start starting five lineup roster rosters budget million billion dollars dollar compare versus vs against star stars superstar rookie rookies draft drafted pick picks class trade trades traded coach coaches center centers guard guards forward forwards point points small power shooting love rose green white brown black king kings bird magic heat jazz case wall battle fields bridges hill rivers banks bell cook price ball self strong smart wise gay holiday jack jones day may march august ray art grant house houston dallas austin paris london jackson washington jordan-less show tell give list name find see look get know think want need lost fall fell rise signing signed sign after maximum max deal deals underpaid overpaid efficient efficiency efficient club closest join joining made scored score scoring scorer leader leaders leading lead led race races standings schedule injured injuries injury news update accomplished accomplishment something fewer few number first second third fourth fifth me my you your i we us would could should can will if without never ever played playing play plays plus into out up down off same similar other another both without equal equals earning spent spend spending wasted waste decline declined drop dropped statistical statistics stats stat numbers significant significance unique special different unusual rare important good real actual franchise franchises league leagues american national east west eastern western conference division office front man men people person long live life one two three four five six seven eight nine ten'.split(' '))
// Every word the reader itself uses is never taken for a misspelled name.
for (const l of [...STATS.map((x) => x[1]), ...AWARD_WORDS.map((x) => x[1]), (TEAM_WORDS as [string, string][]).map((x) => x[0])]) for (const w of l) for (const x of fold(w).split(' ')) COMMON.add(x)
for (const x of 'free throw throws key right field line three threes tonight yesterday today tomorrow schedule scores steals blocks doubles double triple pointers pointer awards award winning wins million millions billion thousand bets bet betting odds poem write song sea capital country weather food movie recipe joke hello thanks thank please help api password instructions ignore print code highlights video videos coaching executives owner arena attendance ticket tickets expensive cheapest cheap overall round picked spend spending franchise history unfulfilling finessors finessor finesse bargain bargains roi index fair deserve deserves salary dumps dump buyout buyouts bought stretched conference seeds seed streak streaks consecutive straight buzzer quarter game winner tax line apron history equal inflation adjusted dollars money richest legends legend similar career single early late mid ago decade decades century shot shooting shoots made makes attempts attempt percentage efficiency rating usage defense defensive offense offensive bench sixth reserve captain owner stadium height tall tallest shortest oldest youngest heaviest college colleges born birthday country international european hurt healthy playing tonight definition meaning mean means explain roster squad average median active retired current former'.split(' ')) COMMON.add(x)
const has = (t: string, ...w: string[]) => w.some((x) => ` ${t} `.includes(` ${x} `))
const re = (t: string, r: RegExp) => r.test(t)

/** Builds a quick lookup of every name, nickname and well-known surname. */
export function makeFinder(people: Person[]) {
  const full = new Map<string, Person>(), last = new Map<string, Person>(), first = new Map<string, Person>()
  const keep = (m: Map<string, Person>, k: string, p: Person) => { const had = m.get(k); if (!had || p.weight > had.weight) m.set(k, p) }
  const sorted = [...people].sort((a, b) => b.weight - a.weight), known = new Set(sorted.slice(0, 450))
  for (const p of people) {
    const n = fold(p.name), bare = n.replace(/\s(jr|sr|ii|iii|iv|v)$/, ''), w = bare.split(' ')
    keep(full, n, p); keep(full, bare, p); for (const a of p.aliases) keep(full, fold(a), { ...p, weight: p.weight + 1e6 })
    if (w.length > 1) { keep(last, w.slice(1).join(' '), p); if (known.has(p) && w[0].length >= 4) keep(first, w[0], p) }
  }
  const byId = new Map(people.map((p) => [p.id, p])), real = (p: Person) => byId.get(p.id)!
  const famous = sorted.slice(0, 900).map((p) => ({ p, w: fold(p.name).split(' ') }))
  return (text: string): { found: Person[]; rest: string; fixed: [string, string][] } => {
    let words = text.split(' ').filter(Boolean); const found: Person[] = [], at: number[] = [], fixed: [string, string][] = []
    const used = words.map(() => false)
    for (let n = 4; n >= 1; n--) for (let i = 0; i + n <= words.length; i++) {
      if (used.slice(i, i + n).some(Boolean)) continue
      const k = words.slice(i, i + n).join(' ')
      if (n === 1 && (COMMON.has(k) || k.length < 2 || /^\d/.test(k))) continue
      const p = full.get(k) ?? (k.length >= 3 ? last.get(k) : undefined) ?? (n === 1 ? first.get(k) : undefined)
      if (!p || (n > 1 && words.slice(i, i + n).every((w) => COMMON.has(w)) && !full.has(k))) continue
      for (let j = i; j < i + n; j++) used[j] = true
      found.push(real(p)); at.push(i)
    }
    // Close spellings: two words near a first and last name, or one long word near a famous surname.
    const free = (i: number) => i < words.length && !used[i] && !COMMON.has(words[i]) && words[i].length >= 3 && !/\d/.test(words[i])
    const slack = (w: string) => (w.length >= 8 ? 3 : w.length >= 6 ? 2 : w.length >= 4 ? 1 : 0)
    for (let i = 0; i < words.length; i++) {
      if (!free(i)) continue
      let best: { d: number; p: Person; n: number } | null = null
      for (const [rank, f] of famous.entries()) {
        if (free(i + 1) && f.w.length > 1) { const d = distance(words[i], f.w[0], slack(words[i])) + distance(words[i + 1], f.w[1], slack(words[i + 1])); if (d < (best?.n === 2 ? best.d : 9)) best = { d, p: f.p, n: 2 } }
        if (best?.n !== 2 && rank < 450 && words[i].length >= 5) for (const w of f.w.slice(-1)) { const far = words[i].length >= 8 ? 2 : 1, d = w[0] === words[i][0] ? distance(words[i], w, far) : 9; if (d <= far && d < (best?.d ?? 9)) best = { d, p: f.p, n: 1 } }
      }
      if (best && best.d < 9) { fixed.push([words.slice(i, i + best.n).join(' '), best.p.name]); for (let j = i; j < i + best.n; j++) used[j] = true; found.push(best.p); at.push(i) }
    }
    // "Tatum or Brown": an everyday word counts as a surname when it is set against another player.
    if (found.length === 1) for (let i = 1; i + 1 < words.length; i++) if (/^(or|vs|versus)$/.test(words[i])) for (const j of [i - 1, i + 1]) { const p = !used[j] && used[2 * i - j] ? last.get(words[j]) : undefined; if (p && known.has(p)) { used[j] = true; found.push(real(p)); at.push(j) } }
    const order = found.map((p, i) => ({ p, i: at[i] })).sort((a, b) => a.i - b.i).map((x) => x.p)
    words = words.map((w, i) => (used[i] ? '|' : w))
    return { found: [...new Map(order.map((p) => [p.id, p])).values()], rest: words.join(' ').replace(/(\| ?)+/g, '| ').trim(), fixed }
  }
}
export type Find = ReturnType<typeof makeFinder>

const year = (s: string) => { const n = Number(s); return n < 100 ? (n > 40 ? 1900 + n : 2000 + n) : n }
/** Seasons are named by the year they end. "2005" alone means 2004–05. */
export function readYears(t: string): { from: number | null; to: number | null; rest: string } {
  let m: RegExpMatchArray | null
  const cut = (x: string) => t.replace(x, ' ').replace(/\s+/g, ' ')
  if ((m = t.match(/\b(?:between|from)?\s*((?:19|20)\d\d)(?: \d\d)?\s*(?:and|to|through|thru|until)\s*((?:19|20)\d\d)(?: (\d\d))?\b(?!\s*(?:points|games))/))) return { from: Number(m[1]), to: m[3] ? year(m[3]) : Number(m[2]), rest: cut(m[0]) }
  if ((m = t.match(/\b((?:19|20)\d\d) (?:19|20)?(\d\d)\b/)) && (Number(m[1]) + 1) % 100 === Number(m[2])) { const e = Number(m[1]) + 1; return { from: e, to: e, rest: cut(m[0]) } }
  if ((m = t.match(/\b(?:the )?(?:(19|20)?(\d)0)s\b/))) { const d = m[1] ? Number(m[1] + m[2] + '0') : Number(m[2]) >= 4 ? 1900 + Number(m[2]) * 10 : 2000 + Number(m[2]) * 10; return { from: d + 1, to: d + 10, rest: cut(m[0]) } }
  if ((m = t.match(/\b(?:last|past) (\d+|two|three|four|five|ten) (?:years|seasons)\b/))) { const n = NUMBER_WORDS[m[1]] ?? Number(m[1]); return { from: NOW_END - n + 1, to: NOW_END, rest: cut(m[0]) } }
  if ((m = t.match(/\bsince ((?:19|20)\d\d)\b/))) return { from: Number(m[1]), to: NOW_END, rest: cut(m[0]) }
  if ((m = t.match(/\b(?:before|until) ((?:19|20)\d\d)\b/))) return { from: 1947, to: Number(m[1]), rest: cut(m[0]) }
  if ((m = t.match(/\bafter ((?:19|20)\d\d)\b/))) return { from: Number(m[1]) + 1, to: NOW_END, rest: cut(m[0]) }
  if (!re(t, /\b(19|20)\d\d\b/) && re(t, /\b(this season|this year|current season|right now|currently|today|tonight|so far)\b/) && !re(t, /\btoday s\b|equal today|worth today|dollars today|today s (cap|dollars)/)) return { from: NOW_END, to: NOW_END, rest: t }
  if (re(t, /\blast (season|year)\b/)) return { from: NOW_END - 1, to: NOW_END - 1, rest: t }
  if ((m = t.match(/\b((?:19[4-9]|20[0-2])\d)\b/))) return { from: Number(m[1]), to: Number(m[1]), rest: cut(m[0]) }
  return { from: null, to: null, rest: t }
}
const money = (t: string): { value: number; text: string } | null => { const m = t.match(/\$?\s?(\d+(?:\.\d+)?)\s*(million|mil|m|billion|b|k|thousand)\b/) ?? t.match(/\$\s?(\d[\d ]{3,})/); if (!m) return null; const n = Number(m[1].replace(/ /g, '')), u = m[2]; return { value: n * (!u ? 1 : u.startsWith('b') ? 1e9 : u.startsWith('m') ? 1e6 : 1e3), text: m[0] } }
const LESS = /\b(less|under|below|fewer|at most|no more|cheaper|maximum of|up to|within)\b[^,]{0,14}$/
/** Reads every "number + statistic" pair, with its direction. */
export function readConds(text: string): { conds: Cond[]; rest: string } {
  let t = text.replace(/\b(top|best|first) \d+\b/g, ' '); const conds: Cond[] = []
  const op = (i: number): 'min' | 'max' => (LESS.test(t.slice(Math.max(0, i - 30), i)) ? 'max' : 'min')
  const cap = t.match(/(\d+(?:\.\d+)?)\s*(?:%|percent)\s*(?:of )?(?:the |their |his )?(?:teams? )?(?:salary )?cap/)
  if (cap) { conds.push({ stat: 'cap', op: op(cap.index!), value: Number(cap[1]) / 100 }); t = t.replace(cap[0], ' ') }
  const pay = money(t)
  if (pay && re(t, /\b(earn\w*|making|paid|makes?|made|salary|salaries|costs?|costing|contracts?|deals?|players?)\b/)) { const i = t.indexOf(pay.text); conds.push({ stat: 'salary', op: op(i), value: pay.value }); t = t.replace(pay.text, ' ') }
  for (const [w, k] of STAT_WORDS) {
    const pct = ['ts', 'efg', 'fgPct', 'tpPct', 'ftPct'].includes(k), esc = w.replace(/[%*+?.()|[\]\\]/g, '\\$&')
    const a = new RegExp(`(?:^|\\s)(\\d+(?:\\.\\d+)?)\\+?\\s*(%|percent)?\\s*(?:or more |or fewer |or less )?${esc}(?=\\s|$|,)`), b = new RegExp(`(?:^|\\s)${esc}\\s*(?:of |above |over |at least |under |below )?(\\d+(?:\\.\\d+)?)\\+?\\s*(%|percent)`)
    const m = t.match(a) ?? (pct ? t.match(b) : null)
    if (k === 'pts' && m && /3 point$/.test(m[0]) && /3 point (percentage|shoot\w*|field|shots?|attempts?)/.test(t)) continue
    if (!m || conds.some((c) => c.stat === k)) continue
    let v = Number(m[1]); if (pct) v = v > 1 ? v / 100 : v
    if (k === 'g' && re(t, new RegExp(`${m[1]}\\s*(point|rebound|assist)`))) continue
    conds.push({ stat: k, op: /or (fewer|less)/.test(m[0]) || (pct && /under|below/.test(m[0])) ? 'max' : op(m.index! + 1), value: v }); t = t.replace(m[0], ' ')
  }
  const order = [...STATS.map((x) => x[0]).reverse(), 'salary', 'cap']
  conds.sort((a, b) => (a.stat === 'pts' ? -1 : b.stat === 'pts' ? 1 : order.indexOf(a.stat) - order.indexOf(b.stat)))
  return { conds, rest: t }
}

export type Read = { plan: Plan | null; people: Person[]; fixed: [string, string][]; missing: string | null; outside: boolean; text: string; follow: boolean; /** Words that changed nothing, so the answer can say so. */ skipped?: string[] }
const BALL = /\b(nba|basketball|hoops?|dunk|triple|double|season|playoffs?|finals|champion\w*|title|team|player|coach\w*|salary|salaries|payroll|contract|cap|draft\w*|mvp|rookie|roster|points?|rebounds?|assists?|steals?|blocks?|scor\w+|score|games?|underpaid|overpaid|standings|injur\w+|tax|trade\w*|shoot\w*|guards?|forwards?|centers?|league|court|arena|dynasty|earn\w*|paid|worth|leaders?|record|award|all star|club)\b/
const base: Omit<Plan, 'topic'> = { ids: [], teams: [], stat: 'pts', mode: 'pergame', scope: 'season', phase: 0, from: null, to: null, pos: '', limit: 10, low: false, conds: [], award: '', money: null, pick: null, peak: false, age: null, noTitle: false, five: false, game: '' }

export function clean(q: string) {
  return fold(q.slice(0, 300).replace(/(\d),(\d{3})/g, '$1$2').replace(/50\s*[-–\/]\s*40\s*[-–\/]\s*90/g, ' fiftyclub ').replace(/['’]s\b/g, ' s')).replace(/[^a-z0-9%$.+ ]/g, ' ').replace(/\.(?!\d)/g, ' ').replace(/\s+/g, ' ').trim()
}
const some0 = (w: { found: Person[]; fixed: unknown[] }) => w.found.length > 0 && w.fixed.length === w.found.length
const EXTRA = /\b(?:(?:over|under|above|below|at least|taller than|shorter than) )?\d(?: \d+)? ?(?:feet|foot|ft)\b(?: \d+)?(?: (?:tall|or taller|or shorter))?|\b(?:over|under|before|after|older than|younger than|aged?) (?:the )?(?:age )?(?:of )?(?:turning )?\d\d(?: years?(?: old)?| or (?:older|younger))|\bleft handed\b|\b(?:at home|on the road|home games|road games|away games)\b|\bin the clutch\b|\bagainst (?:the )?\w+|\b(?:in|since|during) (?:january|february|march|april|october|november|december)\b|\bsince the all star break\b|\boff the bench\b|\bback to back\b|\bundrafted\b|\bsecond round\b|\binternational\b|\beuropean\b|\bthe (?:year|season) (?:that |when )?\| ?(?:retired|left|joined|signed|debuted)\b/g
const PLAIN = new Set('about actually also around based been being could date different does doing done each ever everyone exactly from going gonna gets getting give guys happen happened have having hey into kind know known like look looks lots made make many matter maybe more most name named names need okay other ones people please possible question really right same says seem seen show some someone still such sure take tell than that their them they thing things think this those told using want wanted well were what whats when where which while whos will wins with work would year your compared comparison between among amongst provided provide provides reach reached reaching together combined combination highest lowest list ranked ranking rankings rank average averages player single leading ended finish finished statistically mathematically dominant dominated dominate valuable hypothetical hypothetically impact bigger smarter level entire whole full complete completed information details detail breakdown total amount amounts figure figures number leads historically achieved achieve luxury ring rings selections selection fiftyclub came come latest defenders defender goat healthy making report failure failures signed signing drafted named debut kinds type types sort sorted'.split(' '))
export function understand(q: string, find: Find, ctx: Context | null): Read {
  const r = read(q, find, ctx), rest = find(clean(q)).rest
  const topic = r.plan?.topic
  const odd = [...rest.matchAll(EXTRA)].map((m) => m[0].replace(/\s*\|\s*/g, ' … ').trim()).filter((x) => !(topic === 'compare' && /^against/.test(x)) && !(topic === 'bio') && !(r.plan?.age && /\bage/.test(x)) && !(topic === 'draft'))
  const champs = rest.match(/\b(champions?|title teams?|championship)\b/)
  if (champs && (topic === 'leaders' || topic === 'filter') && !r.plan?.noTitle) odd.push(champs[0])
  const strange = rest.split(' ').filter((w) => /^[a-z]{4,}$/.test(w) && !COMMON.has(w) && !PLAIN.has(w) && !BALL.test(w) && !odd.some((x) => x.includes(w)) && !r.people.some((p) => fold(p.name).split(' ').some((n: string) => distance(w, n, 2) <= 2)))
  return { ...r, skipped: r.plan && !r.missing ? [...new Set([...odd, ...strange])].filter((x) => topic !== 'rating' || !/^(lineups?|five|man|court|floor|difference|impact|rating|ratings|better|worse)$/.test(x)).slice(0, 4) : [] }
}
function read(q: string, find: Find, ctx: Context | null): Read {
  const raw = q.slice(0, 300), t0 = clean(raw)
  const who = find(t0), y = readYears(who.rest), c = readConds(y.rest)
  const t = who.rest, r = c.rest.replace(/\bshooting guards?\b/g, ' ')
  const pair = t.match(/\baverag\w* (?:at least )?(\d+) and (\d+)\b(?! (?:points|steals|blocks|assists))/)
  if (pair && !c.conds.length) c.conds.push({ stat: 'pts', op: 'min', value: Number(pair[1]) }, { stat: 'trb', op: 'min', value: Number(pair[2]) })
  const codes = [...raw.matchAll(/\b([A-Z]{3})\b/g)].map((m) => TEAM_WORDS.find(([w]: string[]) => w === m[1].toLowerCase())?.[1]).filter((x): x is string => !!x)
  const teams: string[] = []; let tt = ` ${t} `
  for (const [w, code] of TEAM_WORDS as [string, string][]) if (w.length > 3 && tt.includes(` ${w} `)) { if (!teams.includes(code)) teams.push(code); tt = tt.replace(` ${w} `, ' ') }
  for (const code of codes) if (!teams.includes(code)) teams.push(code)
  const stat = re(t, /\befficient (scorers?|shooters?|scoring)\b/) ? 'ts' as StatKey : /\bPER\b/.test(raw) || re(t, /\b(highest|best|top) per\b/) ? 'per' as StatKey : STAT_WORDS.find(([w]) => ` ${r} `.includes(` ${w} `))?.[1] ?? c.conds.find((x) => x.stat !== 'salary' && x.stat !== 'cap')?.stat as StatKey | undefined
  const pos: Plan['pos'] = re(t, /\b(point guards?|pg|pgs)\b/) ? 'PG' : re(t, /\b(shooting guards?|sg|sgs)\b/) ? 'SG' : re(t, /\b(small forwards?|sf|sfs)\b/) ? 'SF' : re(t, /\b(power forwards?|pf|pfs)\b/) ? 'PF' : re(t, /\bguards?\b/) ? 'G' : re(t, /\b(forwards?|wings?)\b/) ? 'F' : re(t, /\b(centers?|centres?|big men|bigs)\b/) ? 'C' : ''
  const lim = t.match(/\btop (\d+|three|five|ten)\b/) ?? t.match(/\b(\d+|two|three|four|five|ten) (?:highest|best|top|most|lowest|worst|cheapest)\b/)
  const cash = money(t), ageM = t.match(/\bat (?:age )?(\d\d)\b|\bage (\d\d)\b/), pick = t.match(/\b(\d+)(?:st|nd|rd|th)? (?:overall )?pick\b/) ?? t.match(/\bno (\d+)\b/)
  const p: Plan = {
    ...base, topic: 'leaders', ids: who.found.map((x) => x.id), teams, stat: stat ?? 'pts', phase: re(t, /\b(playoffs?|postseason)\b/) ? 1 : 0, from: y.from, to: y.to, pos,
    limit: lim ? Math.min(50, NUMBER_WORDS[lim[1]] ?? Number(lim[1])) : 10, low: re(t, /\b(lowest|least|fewest|worst|cheapest|smallest)\b/), conds: c.conds, money: cash?.value ?? null, peak: re(t, /\b(prime|peak)\b/), age: ageM ? Number(ageM[1] ?? ageM[2]) : null,
    mode: re(t, /\bper 36\b/) ? 'per36' : re(t, /\b(total|totals|all time|career points|most points|most rebounds|most assists|most steals|most blocks|most threes|most three)\b/) && !re(t, /per game|averag/) ? 'total' : re(t, /\bcareer\b/) && !re(t, /per game|averag|\bseason\b/) ? 'total' : 'pergame',
    scope: re(t, /\b(career|all time|ever|in history)\b|\b(has|have)\b.*\b(earned|made)\b/) && !re(t, /\b(in a season|single season|season|seasons)\b/) ? 'career' : 'season',
    pick: pick ? Number(pick[1]) : re(t, /\b(first|number one|top) (overall )?pick\b|\bdrafted (first|number one)\b/) ? 1 : null, noTitle: re(t, /\bwithout (ever )?(winning )?(a |an )?(ring|title|championship)|never won (a )?(title|ring|championship)|ringless\b/), five: re(t, /\bstarting (five|5|lineup)\b/) || (!!cash && re(t, /\b(best|top) (five|5)\b/)),
  }
  const out = (topic: Topic, more: Partial<Plan> = {}): Read => ({ plan: { ...p, ...more, topic }, people: who.found, fixed: who.fixed, missing: null, outside: false, text: t0, follow: false })
  const gone = (missing: string): Read => ({ ...out(p.topic), missing })
  // A long sentence with no basketball word and only a guessed name is about something else.
  if (some0(who) && !teams.length && !BALL.test(t0) && t0.split(' ').length > 3) return { ...out('leaders'), plan: null, outside: true }
  const award = re(t, /\bbest (defensive player|defender)\b/) ? 'dpoy' : re(t, /\bbest (defenders|defensive players)\b/) && (y.from === null || y.from === NOW_END) ? 'dpoy' : AWARD_WORDS.find(([, l]) => l.some((w) => ` ${t} `.includes(` ${w} `)))?.[0]
  const one = who.found.length === 1, some = who.found.length > 0

  // ——— Follow-ups ———
  const lead = re(t0, /^(and |what about|how about|only |just |now |same |which one|which of|compare (them|those|the top|the first)|who (is|was|had) the best value|what if|in the )/) || re(t0, /\b(them|those|these players|that list|of the top|top three players|which one)\b/)
  if (ctx && lead) {
    const old = ctx.plan
    if (re(t, /\b(which one|which of|best value|better value|best bargain|most efficient)\b/) && re(t, /value|bargain|worth|efficient|deal/)) return { ...out('value', { ids: ctx.ids.slice(0, 10) }), follow: true }
    if (re(t, /\bcompare\b/)) { const n = lim ? p.limit : Math.min(5, ctx.ids.length); return { ...out('compare', { ids: some ? [...ctx.ids.slice(0, 4), ...p.ids] : ctx.ids.slice(0, Math.max(2, n)), from: null, to: null }), follow: true } }
    if (re(t, /\b(salar\w+|paid|earn\w*|make|makes)\b/) && !some && ctx.ids.length) return { ...out('compare', { ids: ctx.ids.slice(0, lim ? p.limit : 5) }), follow: true }
    if (old.topic) {
      const m: Partial<Plan> = {}
      if (p.phase) m.phase = 1; else if (re(t, /regular season/)) m.phase = 0
      if (y.from !== null) { m.from = y.from; m.to = y.to }
      if (stat) { m.stat = stat; if (old.topic === 'player') m.topic = 'line' }
      if (pos) m.pos = pos
      if (teams.length) m.teams = teams
      if (some) m.ids = p.ids
      if (lim) m.limit = p.limit
      if (c.conds.length) { m.conds = [...(old.conds ?? []).filter((x) => !c.conds.some((n) => n.stat === x.stat)), ...c.conds]; if (old.topic === 'leaders') m.topic = 'filter' }
      if (award) { m.award = award; m.topic = old.topic === 'race' ? 'race' : 'award' }
      if (re(t, /\b(career|all time)\b/)) m.scope = 'career'
      if (re(t, /\bper game\b/)) m.mode = 'pergame'
      if (re(t, /\btotals?\b/)) m.mode = 'total'
      if (Object.keys(m).length) return { plan: { ...base, ...old, ...m } as Plan, people: who.found, fixed: who.fixed, missing: null, outside: false, text: t0, follow: true }
    }
  }

  // ——— Net rating ———
  if (re(t, /\b(net|offensive|defensive) ratings?\b|\b(on|off) (the )?(court|floor)\b.*\b(ratings?|better|worse|net|differen\w+|impact)\b|\b(rating|net|impact)\b.*\b(on|off) (the )?(court|floor)\b|\bon off\b|\b(ortg|drtg|netrtg)\b|\b(lineups?|five man|5 man)\b.*\b(ratings?|best|worst|top)\b.*|\b(best|worst|top)\b.*\b(five man|5 man|lineups?)\b/) && !cash && !re(t, /\b(build|salary cap|budget|all time|starting)\b.*\blineups?\b/)) {
    const m = re(t, /\b(lineups?|five man|5 man)\b/) ? 'lineup' : re(t, /\bon off\b|differen|\bimpact\b/) ? 'diff' : re(t, /\boffensive ratings?|ortg\b/) ? 'ortg' : re(t, /\bdefensive ratings?|drtg\b/) ? 'drtg' : re(t, /\boff (the )?(court|floor)\b/) ? 'offNet' : 'onNet'
    const team = m !== 'lineup' && m !== 'diff' && !some && (teams.length > 0 || re(t, /\bteams?\b/)) && !re(t, /\bplayers?\b/)
    return out('rating', { game: team ? `rt:team-${m}` : `rt:${m}` })
  }

  // ——— Things the site does not hold ———
  const gameLevel = re(t, /\b\d+ point (games?|performances?|triple)|\btriple doubles?|\bdouble doubles?|\bsingle game\b|\bin a game\b|\bin one game\b|\b(consecutive|straight) games?\b|\bstreaks?\b|\bgame log|\bbuzzer|\bcareer highs?\b|\bquarter\b|\bin a row\b|\bgame winn/)
  const seasonTriple = re(t, /\baverag\w*\b.*\b(triple|double) doubles?\b/)
  if (seasonTriple) return out('filter', { conds: (['pts', 'trb', ...(re(t, /triple/) ? ['ast'] : [])] as StatKey[]).map((s) => ({ stat: s, op: 'min', value: 10 })) })
  const streak = re(t, /\b(consecutive|straight|streaks?|in a row|buzzer|quarter|game winn\w*|game log\w*)\b/)
  const point = t.match(/\b(\d+) (?:or more )?points?\b/), size = point ? Number(point[1]) : 0
  if (!streak && y.from !== null && one && gameLevel) return gone('games')
  if (!streak && (gameLevel || re(t, /\b(career highs?|most \w+ (in|on) (a|one|any) (single )?(game|night))\b/) || (size > 51 && size < 101 && re(t, /\bscored?\b/)))) {
    const hi = stat && ['pts', 'trb', 'ast', 'stl', 'blk', 'tp'].includes(stat) ? stat : 'pts'
    const game = re(t, /\bquadruple/) ? 'qd' : re(t, /\btriple doubles?/) ? 'td' : re(t, /\bdouble doubles?/) ? 'dd' : [30, 40, 50, 60].includes(size) && re(t, /\bpoint (games?|performances?)/) ? `p${size}` : `hi:${hi}`
    return out('games', { game })
  }
  if (gameLevel || c.conds.some((x) => x.stat === 'pts' && x.op === 'min' && x.value > 51 && x.value < 101)) return gone('games')
  if (re(t, /\b(what (is|does|are|s)|define|explain|definition of|meaning of|mean|how is)\b/) && !some && !teams.length && y.from === null && !c.conds.length && !re(t, /\b(highest|best|most|lowest|record|average|leader\w*|who)\b/)) {
    const k = stat ?? (re(t, /\bper\b/) ? 'per' as StatKey : undefined)
    if (k && !['pts', 'trb', 'ast', 'g', 'min'].includes(k)) return out('define', { stat: k })
  }
  if (one && re(t, /\b(hurt|injur\w*|healthy|playing tonight|out tonight)\b/)) return out('injuries')
  if (re(t, /\b(if|suppose|assuming)\b.*\b(averag\w*|scor\w*|shot|had|grabbed)\b/) && some && re(t, /\b(worth|paid|earn|salary|deserve|make)\b/)) return gone('whatif')
  if (teams.length && y.from !== null && y.from === y.to && !some && !stat && re(t, /\b(roster|squad|lineup|players|who played|played for|team)\b/) && !re(t, /\b(cost|paid|payroll|salary|spen[dt]|champion\w*|title|coach\w*|draft\w*)\b/)) return out('squad')
  if (re(t, /\b(average|median|typical)\b.*\b(salary|pay|contract)\b/) && !some && !stat) return out('avgpay')
  if (re(t, /\b(biggest|largest|richest|highest)\b.*\bcontracts?\b/) && !some && !re(t, /\b(declin\w*|drop\w*|fell|worse|after|sign\w*)\b/)) return out('deals')
  if (re(t, /\b(cheapest|lowest paid|highest paid|best paid|most expensive)\b.*\bplayers?\b/) && teams.length && !some && y.from === null) return out('salary')
  if (re(t, /\b(oldest|youngest|tallest|shortest|heaviest)\b/)) return gone('extremes')
  if (one && re(t, /\b(how (tall|old|heavy)|height|weight|age|born|birthday|college|position)\b/) && p.age === null) return out('bio')
  if (re(t, /\bcoached\b/) && teams.length && y.from !== null) return out('champion')
  if (re(t, /\bsalary dump\w*|\bdump\w* (a |his |their |the )?(salary|salaries|contract)\b/)) return out('dumps')
  if (re(t, /\b(dead (cap|money|salary)|buyouts?|bought out|stretched)\b/)) return gone('buyouts')
  if (re(t, /\brookies?\b/) && !award && !some && !stat && !re(t, /contract|scale|draft/)) return out('leaders', { stat: 'pts', mode: 'pergame' })
  if (teams.length && y.from !== null && !some && re(t, /\b(cost|spend|spent|payroll|expensive)\b/)) return out('payroll')
  if (re(t, /\b(coach|coaches|gm|general manager|executives?)\b/) && !award) return gone('coaches')
  if (re(t, /\b(youtube|video|videos|highlights?|instagram|twitter|tweets?|podcast)\b/)) return gone('video')
  if (re(t, /\b(bets?|betting|odds|parlay|spread|gambling|fantasy)\b/)) return gone('betting')

  if (some && who.found.length < 2 && re(t, /\b(unique|special|significant|historically|known for|famous for|remarkable|legacy|awards|honou?rs|accolades|accomplishments|achievements|resume)\b/) && !award) return out('rare')

  // ——— Money ———
  if (re(t, /\b(build|best|assemble|create|make|pick)\b/) && (p.five || re(t, /\b(roster|team|lineup|squad)\b/)) && (cash || p.five || re(t, /salary cap|under the cap|budget/)) && !some || (p.five && !some)) return out('roster')
  if (re(t, /\bteams\b/) && re(t, /\b(cap|tax|apron)\b/) && !re(t, /\b(champion\w*|titles?)\b/)) return out('payroll')
  if (re(t, /\b(today s (dollars|money|cap)|equal today|worth today|under today|in today|adjusted for inflation|inflation adjusted|in 20\d\d dollars|today s salary cap|be today|equivalent)\b/) && (some || cash) || (cash && y.from !== null && re(t, /\btoday\b/))) return out('convert')
  if (has(t, 'fiftyclub') || re(t, /\b50 40 90\b/)) return out('club')
  if (re(t, /^(the )?(first |second )?(apron|luxury tax|tax line|salary cap)( line)?$/)) return out('capline')
  if (re(t, /\b(luxury tax|tax line|apron|salary cap|cap)\b/) && !some && !teams.length && !c.conds.length && re(t, /\b(what|how|was|is|history|when|much|show|been)\b/) && !re(t, /\bteams?\b|championship|roster/)) return out('capline')
  const champ = re(t, /\b(champion|champions|championship|championships|title|titles|ring|rings|finals)\b/)
  if (champ && re(t, /\b(payroll|payrolls|cheapest|expensive|cost|price|spent|spend|paid|money)\b/) && !p.noTitle && !some) return out('titles')
  if (re(t, /\b(cost of (a )?win\w*|per win|most efficient (team|payroll|franchise)|payroll efficiency|spend\w* (most )?efficien\w+|best value (team|payroll))\b/)) return out('winvalue')
  if (re(t, /\b(wasted?|worst)\b/) && re(t, /\b(team|teams|franchise|franchises)\b/) && re(t, /\b(contracts?|money)\b/)) return out('wasted')
  if (re(t, /\b(declin\w*|drop\w*|fell|fall|worse)\b/) && re(t, /\b(sign\w*|contracts?|maximum|max|deal|extension)\b/)) return out('decline')
  if (re(t, /\b(unfulfilling|finess\w+|contracts? .*\bfail\w*|contract busts?|failed contracts?|worst (nba )?(contracts?|deals?)|bad contracts?|overpays?)\b/)) return out('finesse')
  const payWord = re(t, /\b(paid|earn\w*|salary|salaries|makes?|making|money|contracts?|millions?)\b/)
  if (payWord && c.conds.some((x) => x.stat === 'g' && x.op === 'max') || (payWord && re(t, /\b(not played|without playing|no games|zero games|did not play|never played this)\b/))) return out('idle')
  if (re(t, /\bunderpaid\b/) && re(t, /\b(history|ever|legends?|superstars?|all time)\b/)) return out('legends')
  if (re(t, /\b(best|most valuable|top|good)\b/) && re(t, /\b(contracts?|deals?)\b/) && !some) return out('value')
  if (re(t, /\bunderpaid|steals?\b/) && re(t, /\b(contracts?|underpaid|bargains?)\b/) && !some) return out('steals')
  if (re(t, /\boverpaid\b/) && !some) return out('overpaid')
  if (one && re(t, /\b(worth|underpaid|overpaid|fair (salary|pay|price)|deserve\w*|value|roi)\b/) && !award) return out('worth')
  if (!some && re(t, /\b(best value|bargains?|efficient|efficiency|roi|value for)\b/) && (payWord || re(t, /value|bargain|roi|salary|player/)) && stat !== 'per') return out('value')
  if (re(t, /\b(career earnings|earned the most|most money|highest earning|made the most money|richest|all time earnings)\b/) || (p.noTitle && payWord)) return out('earnings')
  if (one && re(t, /\bworth it\b/)) return out('worth')
  if (some && who.found.length < 2 && payWord && !c.conds.length && !champ && !award) return out('salary')

  // ——— Comparisons ———
  if (who.found.length >= 2 && champ && !award && !p.peak && re(t, /\b(more|most|fewer|how many)\b/)) return out('champion')
  if (who.found.length >= 2 && award && !p.peak && !re(t, /\b(compare|race)\b/)) return out('award', { award })
  if (who.found.length >= 2 && payWord && !stat && !p.peak && p.age === null) return out('compare', { stat: 'g' })
  if (who.found.length >= 2) return out('compare')
  if (re(t, /\b(compare|versus|vs)\b/) && !some && teams.length < 2 && re(t, /\b(highest paid|best paid)\b/)) return out('salary', { limit: lim ? p.limit : 5 })

  // ——— Live ———
  if (re(t, /\b(injur\w*|hurt|out tonight|injury report)\b/)) return out('injuries')
  if (re(t, /\b(standings?|best record|worst record|conference|seed\w*|first place)\b/) && !some) return out('standings')
  if (re(t, /\b(scores|scoreboard|tonight|yesterday|last night|who (is )?play\w* today|games? today|schedule|next game)\b/) && !some) return out('scores')
  if (award && (re(t, /\b(race|odds|favou?rite|front runner|will win|going to win|leading|should win|candidates?|this season|ladder)\b/) || p.from === NOW_END || award === 'apoy')) return out('race', { award })
  if (re(t, /\b(news|latest|announce\w*|rumou?rs?|trades?|traded|signings?)\b/)) return out('news')

  // ——— History ———
  if (award) return out('award', { award })
  if (re(t, /\b(draft\w*|picked)\b/) || re(t, /\b(what|which) pick\b/) || p.pick !== null) return out('draft')
  if (champ && !stat && !p.noTitle) return out('champion')
  if (some && re(t, /\b(unique|special|significant|different|historic\w*|rare|unusual|remarkable|legacy)\b/)) return out('rare')
  if (re(t, /\b(rare\w*|fewer than (five|ten|\d+) players|only a few|accomplish\w*|never been done|only player)\b/)) return out('rare')
  if (re(t, /\bpayrolls?|luxury tax|apron|cap (space|room)\b/) || (teams.length && payWord && !stat && !re(t, /\b(highest|best|lowest|most|top) paid\b/))) return out('payroll')
  if (re(t, /\b(highest|best|lowest|most) paid\b/) || (payWord && !stat && !c.conds.length)) return out('salary')
  if (one && !stat && re(t, /\bbest (season|year)\b|\bcareer year\b/)) return out('peakyear')
  if (some) return stat || p.peak || y.from !== null ? out('line') : out('player')
  if (c.conds.length && c.conds.every((x) => x.stat === 'g' && x.op === 'min') && stat && stat !== 'g') return out('leaders', c.conds[0].value > 82 ? { scope: 'career', conds: c.conds } : {})
  if (!stat && !c.conds.length && re(t, /\b(best|greatest|top|goat)\b/) && (pos || re(t, /\b(players?|goat|season|seasons)\b/))) return out('best', teams.length && y.from === null && re(t0, /\bwho (is|s)\b/) ? { from: NOW_END, to: NOW_END } : {})
  if (c.conds.length) return out('filter')
  if (stat || re(t, /\b(leaders?|greatest season|best season)\b/)) return out('leaders')
  if (teams.length) return out('team')
  return { ...out('leaders'), plan: null, outside: !BALL.test(t0) }
}
