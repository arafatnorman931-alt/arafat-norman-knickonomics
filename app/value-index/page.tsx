import type { Metadata } from 'next'
import { ValueIndex } from '@/components/value-index'
import { CAREERS, CAREER_MIN_GAMES, CURRENT, CURRENT_META as M, MIN_MINUTES, MIN_SHARE, PAID } from '@/lib/value/data'
import { CAREER_INPUTS, CONTRACT_SHARE, CURRENT_INPUTS, TIERS } from '@/lib/value/model'

export const metadata: Metadata = { title: 'ABO Value Index | A Basketball Omnia', description: 'Which NBA players give their team the most for what they are paid? Rank players with your own weights.' }

const Src = ({ s }: { s: { label: string; url: string } }) => <a href={s.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">{s.label}</a>
const Weights = ({ inputs }: { inputs: typeof CURRENT_INPUTS }) => <table className="mt-3 w-full text-left"><thead className="text-xs text-slate-400"><tr><th scope="col" className="py-1.5 pr-3 font-normal">Input</th><th scope="col" className="pr-3 font-normal">Measured by</th><th scope="col" className="text-right font-normal">Weight</th></tr></thead><tbody>{inputs.map((i) => <tr key={i.key} className="border-t border-white/10"><th scope="row" className="py-2 pr-3 font-medium">{i.label}</th><td className="pr-3">{i.how}</td><td className="text-right tabular-nums">{i.weight}%</td></tr>)}</tbody></table>

export default function ValueIndexPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 md:px-8 md:py-14">
      <header>
        <h1 className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">ABO Value Index</h1>
        <p className="mt-3 max-w-3xl text-slate-300">Who gives his team the most for what he is paid? {CURRENT.length} players are rated on six parts of the game, then compared with their {M.season} salaries. Change the weights to match what you value.</p>
        <p className="mt-2 text-sm text-slate-400">Stats as of {M.statsAsOf}, salaries as of {M.payAsOf}. Not live.</p>
      </header>
      <div className="mt-6"><ValueIndex season={{ players: CURRENT, inputs: CURRENT_INPUTS }} careers={{ players: CAREERS, inputs: CAREER_INPUTS }} seasonLabel={M.season} /></div>

      <section id="method" aria-labelledby="method-h" className="mt-8 rounded-2xl border border-white/15 bg-slate-950/80 p-4 text-sm leading-relaxed text-slate-300 md:p-6">
        <h2 id="method-h" className="text-xl font-semibold text-white md:text-2xl">How it works</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5">
          <li>Each input is turned into a standard score: how far the player is from the average rated player. Scores stop at 4 standard deviations either way.</li>
          <li>The weights combine those scores. The result is shown as a percentile, so 90 means better than 90% of rated players.</li>
          <li>The pay line gives each performance rank the salary found at that rank. The top performer is lined up with the top salary, the middle with the middle.</li>
          <li>Contract value is the percentile of pay line minus actual salary.</li>
          <li>The Value Index is {100 - CONTRACT_SHARE}% performance and {CONTRACT_SHARE}% contract value, unless you change it.</li>
        </ol>
        <h3 className="mt-6 font-semibold text-white">Season weights</h3><Weights inputs={CURRENT_INPUTS} />
        <h3 className="mt-6 font-semibold text-white">Career weights</h3><Weights inputs={CAREER_INPUTS} />
        <p className="mt-4">Tiers come from the performance percentile: {TIERS.map(([t, min]) => `${t} ${min ? `${min}+` : 'below 20'}`).join(', ')}. The weights are ABO’s judgment. They were not fitted to wins or tested as a forecast.</p>
        <h3 className="mt-6 font-semibold text-white">Limits</h3>
        <ul className="mt-2 list-disc space-y-2 pl-5">
          <li><strong>Consistency and playoffs are not in the season view.</strong> A season in progress is too short to judge consistency, and the {M.season} playoffs have not started. Both count in the career view.</li>
          <li>Contract value uses one season’s salary. Years left, options, bonuses and guarantees are not on file.</li>
          <li>Salaries follow league rules. Rookie deals are capped, so good young players look like bargains, and so do veterans on minimum contracts. A dot above the line does not prove that a team made a bad deal.</li>
          <li>Players need {MIN_SHARE * 100}% of their team’s games and {MIN_MINUTES} minutes a game. Early in a season, small samples move ranks a lot, and injured stars can be missing or low.</li>
          <li>Several inputs overlap. Box plus/minus and value over replacement are built from the same box score as production.</li>
          <li>{CURRENT.length - PAID} rated players have no listed salary. They get a performance score only.</li>
          <li>Careers cover {CAREERS.length} players who started in 1977–78 or later and played {CAREER_MIN_GAMES} games by 2025–26. Active players are rated on their careers so far.</li>
          <li>Steals and blocks miss much of what makes a good defender.</li>
        </ul>
        <p className="mt-4 text-xs text-slate-400">Sources: <Src s={M.statsSource} />, <Src s={M.paySource} />, <Src s={{ label: 'DatabaseBasketball archive', url: 'https://www.databasebasketball.com/stats_download.htm' }} />, <Src s={{ label: 'SportsDataverse box scores', url: 'https://github.com/sportsdataverse/hoopR-nba-data' }} />. The index is ABO’s own. The <a href="/analytics-lab" className="underline underline-offset-4">Analytics Lab</a> has a separate, simpler ABO Index with a different formula, so its numbers will not match.</p>
      </section>
    </main>
  )
}
