import { ESTIMATE } from '@/lib/ratings/store'
import awardModel from '@/data/awards/model.json'
import REPORT from '@/data/careers/archive-report.json'
import type { Metadata } from 'next'
import { DataBadge, SourceLink } from '@/components/data-badge'
import { PAYROLL_SOURCES, PLAYER_SOURCES } from '@/lib/salary/history'
import { CPI_MONTH, CPI_NOW, CPI_SOURCE_URL, CPI_UPDATED } from '@/lib/cpi'
import { LABEL_DESCRIPTIONS, type DataLabel } from '@/lib/data-labels'
import { FORBES_LISTS } from '@/lib/franchises'
import { REPEATER_RATES, STANDARD_RATES, TAX_LEVEL_2025_26 } from '@/lib/luxury-tax'
import { usd } from '@/lib/payroll'
import { CURRENT_CAP, CURRENT_CAP_SEASON, CURRENT_CAP_SOURCE, SALARY_CAP_SOURCE } from '@/lib/salary-cap'
import { MEMBERS_SOURCE } from '@/lib/shooting/history'
import { RANKING_FORMULA } from '@/lib/shooting/ranking'

export const metadata: Metadata = {
  title: 'Methodology & Sources | A Basketball Omnia',
  description: 'How A Basketball Omnia labels, sources and calculates every figure: CPI-U inflation, Forbes estimates, luxury tax and financial ratios.',
}

const SOURCES = [
  { label: 'Proof Sports', url: 'https://proofsports.github.io/', use: 'Independent NBA methodology, ranking, awards and contract-valuation reference; individual current salaries cross-checked, no bulk data or proprietary scores copied' },
  { label: 'Spreadsheet Sports', url: 'https://spreadsheetsports.com/', use: 'Salary cap and contract context; discrepancies require separate verification; no bulk import' },
  { label: 'Sleeper', url: 'https://sleeper.com/', use: 'External fantasy and sports reference only; its API is not an authorized public NBA stats feed for this project' },
  { label: 'Real', url: 'https://www.realapp.com/', use: 'External live-game reference only; no extraction of its live feed' },
  { label: 'Stathead Basketball', url: 'https://www.sports-reference.com/stathead/basketball/', use: 'External historical research and discovery; no paywall bypass or bulk export' },

  { label: 'BALLDONTLIE NBA API', url: 'https://nba.balldontlie.io/', use: 'Live scores, schedule, results and box scores once connected; its terms allow public display and storage' },
  { label: 'Basketball-Reference', url: 'https://www.basketball-reference.com/', use: 'Rosters, coaches, executives, records, playoff results, attendance' },
  { label: 'HoopsHype salaries', url: 'https://hoopshype.com/salaries/', use: 'Historical player salaries and team payrolls' },
  { label: 'Spotrac', url: 'https://www.spotrac.com/nba/', use: 'Team payrolls and luxury-tax estimates' },
  { label: 'Patricia Bender NBA salary archive', url: 'https://www.eskimo.com/~pbender/', use: 'Player salaries for title seasons 2000–01 to 2015–16 (cross-checked against existing entries)' },
  { label: 'SalarySwish', url: 'https://www.salaryswish.com/', use: 'Player contracts for title seasons 2018–19 onward, including two-way deals' },
  { label: 'Mark Deeks luxury-tax data (via Sky Sport, ShamSports, ESPN)', url: 'https://sport.sky.it/nba/2022/10/16/nba-luxury-tax-storia-classifica', use: 'Official luxury-tax bills of every champion since 2002–03' },
  { label: FORBES_LISTS['2025–26'].source.label, url: FORBES_LISTS['2025–26'].source.url, use: '2025–26 revenue, operating income and value for all 30 teams' },
  { label: FORBES_LISTS['2024–25'].source.label, url: FORBES_LISTS['2024–25'].source.url, use: '2024–25 revenue, operating income and value for all 30 teams' },
  { label: 'U.S. Bureau of Labor Statistics CPI-U', url: CPI_SOURCE_URL, use: 'Inflation adjustment' },
  { label: SALARY_CAP_SOURCE.label, url: SALARY_CAP_SOURCE.url, use: 'Salary cap by season, 1984–85 to 2026–27 (cap share and cap-dollar figures)' },
  { label: CURRENT_CAP_SOURCE.label, url: CURRENT_CAP_SOURCE.url, use: '2026–27 salary cap ($164.961M)' },
  { label: 'Basketball-Reference player pages and season totals', url: 'https://www.basketball-reference.com/', use: '50–40–90 makes, attempts and games of past seasons' },
  { label: MEMBERS_SOURCE.label, url: MEMBERS_SOURCE.url, use: 'List of official 50–40–90 seasons and qualification rules' },
  { label: 'NBA.com stats and image CDN', url: 'https://www.nba.com/stats', use: 'Fallback current-season totals, player index for headshot IDs, team logos and player headshots' },
  { label: 'ShamSports CBA Glossary (luxury tax)', url: 'https://www.shamsports.com/cbaglossary/luxurytax.htm', use: '2023 CBA tax rates' },
  { label: 'Sheppard Mullin — 2023 CBA summary', url: 'https://www.sheppard.com/insights/blogs/from-soft-caps-to-hard-lines-how-the-nbas-latest-cba-reshapes-spending-and-teambuilding-strategy', use: '2025–26 tax level' },
]

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 rounded-2xl border border-white/15 bg-slate-950/80 p-5 text-sm leading-relaxed text-slate-300 md:p-6">
      <h2 className="mb-3 text-xl font-semibold text-white">{title}</h2>
      {children}
    </section>
  )
}

const AW = awardModel.awards

export default function MethodologyPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-10 md:px-8 md:py-14">
      <header>
        <p className="text-sm font-medium text-[var(--team-accent)]">A Basketball Omnia · Methodology</p>
        <h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">How every number is sourced and calculated</h1>
      </header>

      <Section id="labels" title="Data labels">
        <ul className="space-y-2">
          {(Object.keys(LABEL_DESCRIPTIONS) as DataLabel[]).map((l) => (
            <li key={l} className="flex flex-col gap-1 sm:flex-row sm:items-start sm:gap-3">
              <DataBadge label={l} />
              <span>{LABEL_DESCRIPTIONS[l]}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3">
          A reported $0 (for example, a team that paid no luxury tax) is a true zero. A missing figure is always shown as
          “Data unavailable” and is excluded from totals — partial totals are labelled as partial.
        </p>
      </Section>

      <Section id="records" title="Records, milestones and the Record Books">
        <p>
          Every morning ABO replays this season’s box scores from the first game and compares every player with everyone on file since 1946–47. No player is
          picked by hand. The same rules ran over all seasons since 2001–02, which is how past records got their dates.
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><strong>All-time leaders:</strong> each top 50 is the start of the matching Record Book, so the two always agree. The highlighted player climbed most this season, or is the highest one still playing. Where a published total is one or two away from ABO’s, the list says so.</li>
          <li><strong>Missing playoff figures:</strong> the season files have no playoff steals or blocks for 1973–74 to 1976–77, and no split of playoff rebounds before 1979–80. They count as missing, not as zero. Published career totals are used for five leaders from those years.</li>
          <li><strong>Races:</strong> a player’s average this season, times the games his team has left, is the most he adds by never missing one. Few players do. ABO looks at regular players since 2022–23 at the same point of the season, with a similar record of staying in the lineup, and counts how much of that they really added. The chance is the share of them who added enough. A rival who is still playing keeps adding too. On seasons the method had not seen, it was about five points off on average and a little too hopeful.</li>
          <li><strong>One of a kind:</strong> each entry is a rule checked against every NBA regular season of 20 games or more. It shows only while exactly one player meets it. The rules are chosen by ABO; the names and numbers come from the search.</li>
          <li><strong>What counts as close:</strong> what he still needs, divided by his recent rate (half this season, half his last ten games). First place all-time can show from 40 games away, a top-10 place from 25, smaller marks only from the last few games.</li>
          <li><strong>What comes first:</strong> a higher place on an all-time list, a smaller club or a rarer game scores higher. The home page shows one entry for each player.</li>
          <li><strong>Final or live:</strong> entries come from final box scores, never from a game still being played. On game nights ABO checks every ten minutes for games that have finished. Those box scores come from <a href="https://highlightly.net/nba-api/" target="_blank" rel="noreferrer" className="underline">Highlightly</a>, and are used only when every line adds up to the final score. The open box scores replace them the next morning. A corrected box score corrects the entry.</li>
          <li><strong>Witnessing Greatness:</strong> current players scored by their places on all-time lists, playoff lists, major awards, titles and league records. One rule for everybody.</li>
          <li><strong>History Being Made:</strong> the newest and rarest entries of the last ten days, one for each player. A story also checks whether the player now stands high on two career lists at once, who else does, and who once did. Rookie, youngest, oldest, perfect-shooting and team records are found the same way.</li>
          <li><strong>Faces on the game cards:</strong> each team’s best player who is there that day. Before tip-off that is the highest season average of game score among players who are not listed out and played in the team’s last game. About half an hour before the game the team’s own lineup, from Highlightly, decides. After the game it is the best game score of the night.</li>
          <li><strong>League announcements:</strong> a feat announced on nba.com can show before the box score arrives. It is marked, and ABO’s own count replaces it once the box score is in.</li>
          <li><strong>Videos and posts:</strong> shown through YouTube’s, Threads’ and Instagram’s own players, with a link to the original. ABO stores only the address. Media never decides what counts as a record.</li>
          <li><strong>Franchise lists:</strong> a team keeps the history of every city and name it has used. Seasons split between teams are divided correctly.</li>
        </ul>
        <p className="mt-2">
          <strong>What is missing.</strong> Open box scores begin in 2001–02. Counts of games (such as 30-point games), streaks, single-game lists, games won and NBA Finals totals start there, and each list says so.
          The NBA’s all-time single-game records and career triple-double totals for earlier stars come from <a className="underline" href="https://en.wikipedia.org/wiki/List_of_NBA_regular_season_records" target="_blank" rel="noreferrer">Wikipedia’s record lists</a> (CC BY-SA), and champions from its <a className="underline" href="https://en.wikipedia.org/wiki/List_of_NBA_champions" target="_blank" rel="noreferrer">list of champions</a>, checked against playoff records.
          ABA statistics are not counted. Points by quarter and Olympic medals are not on file.
        </p>
      </Section>

      <Section id="inflation" title="Inflation adjustment (CPI-U)">
        <p>
          Salary Now = original amount × (latest CPI-U ÷ average CPI-U for the calendar year the season ended).
          CPI-U is the BLS all-items, U.S. city average, not seasonally adjusted index (1982–84 = 100). The latest
          index is {CPI_MONTH}, {CPI_NOW.toFixed(3)}, updated {CPI_UPDATED}. The site checks BLS each month and every figure recalculates when a new
          index arrives. The same rule is used for every player and team.
        </p>
        <p className="mt-2">
          Career earnings adjust each season on its own and then add the results. The season under way is already in today&apos;s
          dollars, so both amounts match. Future contract years are never adjusted. The 2025 average excludes October 2025,
          which BLS did not collect, and a season that ended this year uses the months published so far.
        </p>
        <p className="mt-2">
          Inflation-adjusted figures measure purchasing power only.
          They are not what a roster would cost under today&apos;s salary cap, because NBA salaries have grown much faster
          than consumer prices. Cap-adjusted figures are always labelled separately.
        </p>
        <p className="mt-2">
          Past salaries start in 1990–91, with some earlier stars. They come from openly licensed copies of
          Basketball-Reference, ESPN and HoopsHype salary lists: {PLAYER_SOURCES.map((s, i) => <span key={s.url}>{i ? '; ' : ''}<a className="underline" href={s.url} target="_blank" rel="noreferrer">{s.label}</a></span>)}. Salaries ABO checked itself come first.
          When a second source differs by more than 5%, the season is left out; that check covers 2005–06 on. Payrolls:{' '}
          {PAYROLL_SOURCES.map((s, i) => <span key={s.url}>{i ? '; ' : ''}<a className="underline" href={s.url} target="_blank" rel="noreferrer">{s.label}</a></span>)}. A total marked “may be low” is well under the sum of the
          player salaries on file, usually because pay to released players is missing.
        </p>
      </Section>

      <Section id="forbes" title="Revenue, operating income and franchise value">
        <p className="mb-2">
          Forbes lists published before October 2021 used the previous season&apos;s financials (the January 2016 list
          reflects 2014–15). Each historical figure is matched to the season it describes, and its value comes from that
          same list. Older figures are cited from news coverage of each Forbes list, linked beside every number.
        </p>
        <p>
          Team-level revenue, operating income and value are Forbes estimates. Forbes revenue is net of revenue sharing
          and arena debt service; operating income is earnings before interest, taxes, depreciation and amortization
          (EBITDA); value is enterprise value (equity plus net debt). NBA teams are private, so no audited statements
          exist. A Basketball Omnia labels these figures “Reported” because they are published by a credible source, and
          always captions them as Forbes estimates.
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Operating expenses (implied) = revenue − operating income. <DataBadge label="Estimated" /></li>
          <li>Operating margin = operating income ÷ revenue. <DataBadge label="Estimated" /></li>
          <li>Payroll-to-revenue = player payroll ÷ revenue, only where both exist for the same season. <DataBadge label="Estimated" /></li>
          <li>Revenue growth = (this season ÷ prior season − 1). <DataBadge label="Estimated" /></li>
          <li>Implied annual appreciation = (latest value ÷ purchase price)^(1 ÷ years) − 1. Nominal; not an investor return. <DataBadge label="Estimated" /></li>
          <li>Net income, balance-sheet assets, liabilities and book equity are not published for NBA teams. <DataBadge label="Data unavailable" /></li>
        </ul>
      </Section>

      <Section id="luxury-tax" title="Luxury tax">
        <p>
          Reported tax bills for championship teams come from Spotrac data as published by Bleacher Report and others. The
          simulator estimates tax with the 2023 CBA schedule for 2025–26 onward: for each bracket above the tax level
          ({usd.format(TAX_LEVEL_2025_26)} in 2025–26) the rate per $1 is {STANDARD_RATES.map((r) => `$${r.toFixed(2)}`).join(', ')}
          {' '}(repeaters: {REPEATER_RATES.map((r) => `$${r.toFixed(2)}`).join(', ')}), then +$0.50 per further bracket.
          The bracket size grows with the cap; the simulator uses a $6M bracket as an <DataBadge label="Assumption" />.
          Official tax is computed on CBA “team salary”, which can differ from a simple payroll sum.
        </p>
      </Section>

      <Section id="financial-history" title="NBA Financial History">
        <ul className="list-disc space-y-2 pl-5">
          <li>Luxury-tax bills from 2002–03 to 2021–22 were compared with the season and team totals Mark Deeks published in Forbes. All agree to within $0.1 million. Nine that did not fit were worked out from those totals and are marked Calculated.</li>
          <li>The tax formula uses the rates, bracket size and repeater rule of each season. It matches all 34 bills checked from 2022–23 to 2025–26, where both the payroll and the bill were published.</li>
          <li>Championship efficiency = (salaries + luxury tax) ÷ that season&apos;s cap ÷ wins, with short seasons scaled to 82 games.</li>
          <li>Owner totals count only the seasons each owner ran the team. A motive is given only when someone stated or reported it.</li>
          <li>Repeater status is counted from the bills on file: three paying seasons in the last four, or all three before 2014–15.</li>
        </ul>
        <p className="mt-3"><a href="/financial-history" className="underline underline-offset-4">Open NBA Financial History</a></p>
      </Section>

      <Section id="payroll" title="Payroll and staff pay">
        <p>
          Player salaries are entered individually from the sources listed on each season. Where a source publishes a
          team total, that total is used; otherwise the payroll is the sum of verified salaries and marked partial when
          any salary is missing. Staff pay appears only where a contract was reported by a major outlet, converted to a
          per-season average and labelled Estimated. Other staff categories are Data unavailable.
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Players traded during a title season keep their full-season salary, with a note.</li>
          <li>Partial-season contracts (10-day, late signings) show the prorated amount actually earned.</li>
          <li>2011–12 salaries are full contract amounts; that lockout season paid 66 of 82 games.</li>
          <li>Two-way contracts are listed per player but excluded from payroll, because they are not CBA team salary.</li>
          <li>Players bought out elsewhere and re-signed for a prorated minimum stay unavailable rather than showing another team&apos;s contract.</li>
        </ul>
      </Section>

      <Section id="salary-cap" title="Cap-adjusted salaries">
        <p>
          Share of cap = salary ÷ that season&apos;s salary cap. {CURRENT_CAP_SEASON} cap dollars = share of cap ×{' '}
          {usd.format(CURRENT_CAP)} (the {CURRENT_CAP_SEASON} cap). <DataBadge label="Estimated" />
        </p>
        <p className="mt-2">
          Cap dollars answer a different question from CPI dollars: not &ldquo;what is this money worth today?&rdquo; but
          &ldquo;how big a slice of a team&apos;s spending room was this contract?&rdquo;. Because league revenue (and so the
          cap) grew much faster than prices, cap dollars are usually far higher than CPI dollars for older seasons. A
          payroll above 100% of the cap is normal for contenders; the cap is soft.
        </p>
      </Section>

      <Section id="fifty-forty-ninety" title="50–40–90 Club">
        <ul className="list-disc space-y-1 pl-5">
          <li>A 50–40–90 season: FG% ≥ .500, 3P% ≥ .400 and FT% ≥ .900 on the published three-decimal figures, in one regular season.</li>
          <li>Official seasons follow {MEMBERS_SOURCE.label}; every season&apos;s makes and attempts are copied from Basketball-Reference and checked by the identity points = 2 × FG + 3P + FT.</li>
          <li>&ldquo;Qualified&rdquo; uses today&apos;s minimums (300 FG, 82 3P, 125 FT made), prorated for shortened seasons. Earlier eras used other minimums, so older near misses are judged by today&apos;s rule.</li>
          <li>In the current season a player is &ldquo;on pace&rdquo; when his makes clear the minimums prorated by the most games any player has played so far (a proxy for team games).</li>
          <li>&ldquo;Makes short&rdquo; = the fewest misses that would have had to go in, with the same attempts, to reach the published threshold.</li>
          <li>The main near-miss list covers the full careers of the tracked shooters and uses today&apos;s minimums.</li>
          <li>&ldquo;Every shooter&rdquo; checks every player season from 1979–80 to 2025–26, using the minimums in force that season or, if you choose, today&apos;s. That scan finds all 14 official seasons and no others.</li>
        </ul>
        <p className="mt-3 rounded-lg border border-amber-300/40 bg-amber-300/10 p-3 text-amber-50">
          <strong>Temporary ranking formula.</strong> {RANKING_FORMULA.summary} It is a placeholder written by
          A Basketball Omnia and does not come from the reference video, which could not be accessed when it was built.
        </p>
      </Section>

      <Section id="automation" title="Automatic updates">
        <p>
          Every morning a job adds up the box scores of every game played so far this season, from{' '}
          <a href="https://github.com/sportsdataverse/hoopR-nba-data" target="_blank" rel="noreferrer" className="underline underline-offset-4">SportsDataverse</a>{' '}
          (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className="underline underline-offset-4">CC BY 4.0</a>, collected by them from ESPN). It updates every player&apos;s totals, averages, last 5, 10 and 20 games, game highs and
          rankings. Each game must match the final score, no player may lose games, and the site&apos;s full tests must pass. If anything
          fails, the last good numbers stay up with their date.
        </p>
        <p className="mt-2">Salaries, injuries and trades are not part of this job. They keep the date shown next to them.</p>
      </Section>

      <Section id="advanced" title="This season's advanced stats">
        <p>
          PER, true shooting and defensive win shares use the published formulas. Box plus-minus and VORP are ABO&apos;s estimate, built on
          the published BPM 2.0 method. For games through December 19, 2026, they were compared with Basketball-Reference for 307 players with
          250 or more minutes: PER was 0.06 apart on average, box plus-minus 0.24 and VORP 0.03. A single player can differ by more.
        </p>
      </Section>

      <Section id="images" title="Logos and headshots">
        <p>
          Team logos and player headshots load from the NBA&apos;s public image CDN for identification. A headshot is shown
          only when the player&apos;s NBA ID was matched by name and career years; otherwise, or if an image fails to load,
          the site shows the player&apos;s initials or the team code in team colours — never a guessed photo.
        </p>
      </Section>

      <Section id="causation" title="Correlation is not causation">
        <p>
          The relationships section reports Pearson correlation across all 30 teams. Large markets, new arenas and local
          media deals raise both revenue and value, and championships can follow or precede spending. A Basketball Omnia does
          not claim that payroll causes titles or that titles cause valuation gains.
        </p>
      </Section>

      <Section id="award-races" title="Award races">
        <p><strong>Two separate things.</strong> ABO Player of the Year is ABO’s own award. Its formula was set by ABO (overall impact 30%, production 25%, efficiency 20%, two-way play 15%, availability and consistency 10%) and is never adjusted to match a vote. The NBA award races predict what voters will decide.</p>
        <p className="mt-2"><strong>From statistics to a score.</strong> Every number is compared with regular rotation players (18 or more minutes a game, 40% of team games) and turned into standard deviations above or below their average, limited to 4. Statistics that say nearly the same thing share one part, so they are not counted several times: box plus-minus, VORP, win shares and PER are averaged into one impact index, with the on/off difference as 15% of it. Rates are mixed with 400 minutes of average play, and on/off with 1,000, so a small sample cannot lead. The score shown is 50 plus 15 for each standard deviation.</p>
        <p className="mt-2"><strong>Learning and testing.</strong> Each formula began with weights ABO chose. They were adjusted on 2006–07 to 2017–18 with a choice model: the chance voters pick a player rises with his score. For MVP and Rookie of the Year it learned from full vote counts, for the others from winners and selections. No weight may go below zero, and the fit is pulled toward the starting weights. The adjusted weights were kept only when they predicted left-out seasons from those same years better. 2018–19 to 2025–26 were used only to judge the result.</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {([['mvp', 'MVP'], ['dpoy', 'Defensive Player'], ['roy', 'Rookie'], ['smoy', 'Sixth Man'], ['mip', 'Most Improved'], ['coy', 'Coach']] as const).map(([k, n]) => <li key={k}>{n}: the favorite won {AW[k].after.test.first} of {AW[k].after.test.seasons} unseen seasons, and the winner was in the top three {AW[k].after.test.three} times. The starting weights got {AW[k].before.test.first}.</li>)}
          {([['all-nba', 'All-NBA'], ['all-defensive', 'All-Defensive'], ['all-rookie', 'All-Rookie']] as const).map(([k, n]) => <li key={k}>{n}: named {AW[k].after.test.hits} of {AW[k].after.test.of} players on unseen seasons. The starting weights named {AW[k].before.test.hits}.</li>)}
        </ul>
        <p className="mt-2"><strong>Chances.</strong> For each of the last 20 seasons ABO rebuilt the standings with 20%, 35%, 50%, 65%, 80% and all of the season played, and predicted the winner with a formula that had not seen that season. A percentage is shown only if, at the nearest of those points, it beat an even guess and favorites won about as often as they should. A small share is always kept for surprises, and no chance is shown above the highest one the tests produced; it then reads “over”. Clutch Player has been given four times, which is too few, so it shows none.</p>
        <p className="mt-2"><strong>Eligibility.</strong> MVP, Defensive Player, Most Improved, All-NBA and All-Defensive need 65 games of 20 minutes or more, of which two may be 15 to 19 minutes. The NBA Cup final does not count. A player who can no longer reach 65 is taken off the list. The league can still clear a player after a season-ending injury at 62 games or in extraordinary circumstances, and ABO does not try to predict that. Sixth Man needs more games off the bench than started. Rookie, All-Rookie, Sixth Man, Clutch Player and Coach have no 65-game rule.</p>
        <p className="mt-2"><strong>Movement.</strong> Past days are worked out again from the box scores up to that day, so every point on a chart uses today’s formula.</p>
        <p className="mt-2"><strong>Limits.</strong> Most of the tested seasons had no 65-game rule, so a favorite’s chance can be a little high while an injury could still rule him out. Box scores miss much of defense, such as who guarded whom. Win shares and box plus-minus are ABO’s calculations from the published methods and can differ slightly from Basketball-Reference. Estimated plus-minus (EPM) is another site’s own number and is not used. On/off is not available for players who changed teams. The voter-sentiment part of the MVP score, 5%, is the NBA.com ladder; past ladders are not on file, so that part could not be tested, and it is dropped when the ladder is more than 21 days old. All-NBA and All-Defensive teams were picked by position before 2023–24, which ABO ignores.</p>
      </Section>

      <Section id="salary-value" title="Player Salary and Team Salary estimates">
        <p>These estimates compare modeled basketball production with pay. They are not profit, revenue or money earned.</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Impact reading: the total pay of all rated players is shared out by production above a replacement player, which is (BPM + 2) × minutes. Everyone gets at least the lowest salary among rated players.</li>
          <li>Market reading: what the player at the same place in ABO’s performance ranking would earn if pay followed performance exactly.</li>
          <li>Estimated production value is the average of the two. The two readings are the range shown with it.</li>
          <li>Estimated surplus = production value − salary. ABO ROI = surplus ÷ salary × 100.</li>
          <li>Salary Efficiency Index: 0 to 100, half from the rank in surplus dollars and half from the rank in value per salary dollar. Using both keeps cheap contracts from winning on the ratio alone. 90 and up is exceptional, 75 high, 50 moderate, 25 low.</li>
          <li>Teams: total league payroll is shared out by winning above a 10-win team, once by record and once by points scored and allowed. The value is the average of the two.</li>
          <li>Colors: green when the whole range is above pay, red when it is all below, neutral when pay falls inside the range.</li>
        </ul>
        <p className="mt-2">To be rated, a player needs 25% of his team’s games, 10 minutes a game and a listed salary. Limits: part-season results are compared with full-season salaries by share, so early numbers move a lot. BPM measures defense only roughly. Missed games lower value whatever the reason. The model has not been tested on past seasons, because full past salary lists are not on file.</p>
      </Section>

      <Section id="ask" title="Ask ABO">
        <p>Ask ABO reads a question with rules, not with an AI service. It looks for players, teams, seasons, statistics, amounts and conditions, then runs a fixed calculation on this site’s own data. The numbers are never written by a language model.</p>
        <p>It can misread a question. When it cannot use part of one, it says which words it left out. Unusual wording can still slip past that check, so read the title of each answer: it says what was looked up.</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>A single year means the season that ended then: 2005 is 2004–05. “The 1990s” means 1990–91 to 1999–00.</li>
          <li>Per-game lists need 70% of the season’s games, or 5 playoff games. Percentages and PER also need 1,500 minutes. Career averages need up to 400 games.</li>
          <li>“Prime” means a player’s best three seasons in a row on file by PER. Age is his age on February 1 of that season.</li>
          <li>Full statistics cover every season since 1946–47. Career highs and counts such as triple-doubles start in 2001–02. Logs of every game, buyouts, trades and career coaching records are not on file, and the answer says so.</li>
          <li>Best rosters come from an exact search over salaries in steps of $250,000.</li>
          <li>Questions are not stored on the server. Recent questions are kept in your own browser until you clear them.</li>
        </ul>
      </Section>

      <Section id="player-worth" title="What Is This Player Worth?">
        <ul className="list-disc space-y-1 pl-5">
          <li>His production: rated players’ total pay, shared by (BPM + 2) × minutes. With “played every game” on, his minutes are counted for every team game.</li>
          <li>His place in the league: the salary found at the same place in the pay order as he holds in ABO’s performance order.</li>
          <li>Similar players: the middle salary of the five closest players of the same position type aged 25 or older, matched on points, rebounds, assists, steals and blocks, true shooting, offensive and defensive BPM, minutes, games and age. Younger players are left out because most are on draft-position pay.</li>
          <li>Fair salary is the plain average of the three. The lowest and highest are the range.</li>
          <li>New contracts: each later year is multiplied by the usual change at that age, from +25% at 19 to −19% at 35 and over. That was measured on regulars from 1996–97 to 2009–10 and smoothed. Pay stays between the league minimum and the maximum: 25%, 30% or 35% of the cap by years in the league.</li>
        </ul>
        <p className="mt-2">Check: for the 234 rated players aged 25 or older, fair salary and real salary move together (correlation 0.69), and half the estimates land within $6.5 million of real pay. Real pay is not proof of fair pay, so this only shows the scale is sensible. A third of a season is a small sample, and hot starts look too expensive.</p>
      </Section>

      <Section id="roster" title="Build Your Own Roster">
        <ul className="list-disc space-y-1 pl-5">
          <li>Minutes: 240 a game are shared by each player’s usual minutes. Starters get 15% more, nobody plays over 38, and nobody goes more than 35% above his usual load. Leftover minutes go to a replacement player (BPM −2).</li>
          <li>Each player’s BPM is pulled toward −2 by mixing in 300 minutes of backup play, so a few hot games count for less.</li>
          <li>Point difference per game = 4.65 + 1.378 × the minutes-weighted total. That line was fitted to the 30 real teams on 23 December 2026. It matched their point differences closely (correlation 0.97, typical miss 1.5 points) for the same games it was fitted to, so it has not been tested on future games.</li>
          <li>Wins = 41 + 2.7 × point difference, from 4 to 78. The range shown is 3 points either way.</li>
          <li>Everyone is assumed healthy. Fit, coaching and how players share the ball are not modeled.</li>
          <li>GM mode checks: 15-player limit, cap room, taking back up to 125% plus $250,000 in a trade, 100% above the first apron, no combining salaries above the second apron, the mid-level exceptions, minimum signings, and the hard caps some moves trigger. Luxury tax uses the team’s real repeat-taxpayer status.</li>
          <li>Left out: the other team’s side of a trade, draft picks, no-trade clauses, sign-and-trades, the bi-annual exception, trade exceptions, buyouts, spreading out waived pay, and the larger matching allowance for smaller contracts.</li>
        </ul>
      </Section>

      <Section id="finesse" title="Unfulfilling Salaries and the ABO Finesse Index">
        <p>A higher Finesse Index means a contract paid more than the basketball it got back. It says nothing about honesty or effort.</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Value of a season, as a share of the cap = 0.01447 × points + 0.01436 × rebounds + 0.01577 × assists + 0.07706 × steals + 0.04593 × blocks − 0.01025 × minutes, all per game, then multiplied by the share of games played. It cannot go below zero.</li>
          <li>Those weights were fitted to this season’s Player Salary estimates for 348 players and explain about 75% of the differences. The typical miss is 5% of the cap for a full season, which sets the range shown.</li>
          <li>Older seasons are restated at 2025–26 league scoring, rebounding, assists, steals and blocks, then turned into dollars with that season’s cap.</li>
          <li>Season pay is estimated by giving each year the same share of the cap. The contract total is the reported figure.</li>
          <li>Index: overpayment 35, games missed 25, production when he played 20, drop from the three seasons before 10, size of the contract 10. Overpayment is in cap dollars and production is per game played, so missed games do not count in both.</li>
          <li>Levels: 90 historic, 75 severe, 50 significant, 25 moderate.</li>
          <li>Weight test: each weight is halved and then raised by half. Every contract page shows the best and worst place that produces.</li>
          <li>Seasons after a player left count as pay with no production, since his later games were for someone else.</li>
        </ul>
        <p className="mt-2">Limits: box scores miss most defense, shooting efficiency is not included, and buyout savings or suspended pay are subtracted only where an amount was reported. Only researched contracts are ranked, chosen from well-known cases, so this is not a ranking of every contract. Underpaid seasons on the Player Salary page use the same formula and cover 1996–97 to 2025–26.</p>
      </Section>

      <Section id="contracts" title="Contracts, payrolls and luxury tax">
        <ul className="list-disc space-y-1 pl-5">
          <li>Maximum salary: 25%, 30% or 35% of the cap by years of service. Raises are 8% (own team) or 5% (new team) of the first season’s pay, not compounded.</li>
          <li>Extension totals are shown as reported. A maximum deal is recalculated once the cap for its first season is final. Otherwise it stays a labelled projection.</li>
          <li>Team payroll adds the listed salaries. A player paid by two teams is listed in full under both, so those teams show a range.</li>
          <li>Luxury tax: each $6.064 million over the 2026–27 line is taxed at a rising rate, from $1.00 per dollar, or $3.00 for repeat taxpayers. ABO’s formula reproduces all 16 published bills to within $3.</li>
          <li>Then and now: cap dollars apply the salary’s share of its own cap to today’s cap. Price-adjusted dollars use CPI-U.</li>
        </ul>
        <p className="mt-2">Limits: ticket revenue, team expenses by type and most staff pay are private, so they stay unavailable. Guarantees, incentives and pay for released players are mostly not on file.</p>
      </Section>

      <Section id="history" title="All-time leaders, advanced stats and rare feats">
        <p>Seasons to 2009–10, and playoffs to 2009, come from the DatabaseBasketball archive, which may be reused with credit. Later ones are added up by ABO from <a href="https://github.com/sportsdataverse/hoopR-nba-data" target="_blank" rel="noreferrer" className="underline underline-offset-4">SportsDataverse’s hoopR box scores</a>, published under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className="underline underline-offset-4">CC BY 4.0</a> and collected by them from ESPN. Where a game had no box score, their published season total is used. All-Star Games, play-in games and NBA Cup finals are not counted. ABA seasons are left out. ABO counts everything itself, so no claim is written by hand.</p>
        <p className="mt-2">The archive has errors. ABO corrects a season only when complete box scores, the team’s own total or published career figures prove it, and adds NBA seasons the archive left out. <a href="https://github.com/arafatnorman931-alt/arafat-norman-knickonomics/blob/main/data/careers/corrections.json" target="_blank" rel="noreferrer" className="underline underline-offset-4">Every change and its source is listed</a>, with the few career totals that are still one or two off.</p>
        <p className="mt-2">Heights, weights, birth dates and positions change only when two other sources agree against the archive, or, for a few positions, when another list disagrees and the player’s height all but rules the archive’s position out. Each player has one main position. Half inches are rounded up. Listed sizes vary by source and by year, so an inch or a few pounds of difference is normal. <a href="https://github.com/arafatnorman931-alt/arafat-norman-knickonomics/blob/main/data/players/detail-corrections.json" target="_blank" rel="noreferrer" className="underline underline-offset-4">See every change</a>.</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>True shooting: points ÷ (2 × (FGA + 0.44 × FTA)). Effective FG%: (FG + 0.5 × 3P) ÷ FGA. Turnover rate: turnovers ÷ (FGA + 0.44 × FTA + turnovers).</li>
          <li>PER: John Hollinger’s published formula, adjusted for team pace and scaled so the league average is 15 each season.</li>
          <li>Usage, assist and rebound rates and per-100 figures use team totals and pace, with 48 minutes a game because the archive has no overtime minutes.</li>
          <li>Season averages need 70% of the schedule. Season percentages need 300 field goals, 55 threes or 125 free throws made, prorated. Career averages need 400 games.</li>
          <li>Rare combinations use round-number bars only, then count every player who cleared all of them in one season.</li>
          <li>Similar careers: distance between players on ten per-36, shooting and playing-time measures, each scaled by how much it varies.</li>
        </ul>
        <p className="mt-2">Regular-season career lists, rankings and milestones include this season and update each morning. Single-season lists, full-season claims, PER rankings and playoff lists use finished seasons only, because a season in progress cannot be compared with a full one. Limits: totals can differ from official ones by a point or two, and minutes are rounded by game. Steals and blocks start in 1973–74, turnovers in 1977–78 and threes in 1979–80. {REPORT.invalidRowsSkipped} archive rows whose points do not add up were left out.</p>
      </Section>

      <Section id="net-rating" title="Net Rating">
        <p>Every rating is points per 100 possessions. ABO calculates all of them; none are copied from another site.</p>
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>Teams.</strong> Possessions come from the usual box-score formula: shots, free throws, turnovers and the share of misses rebounded, averaged over both teams. It needs turnovers and offensive rebounds, kept since 1973–74.</li>
          <li><strong>Home, away and last 10.</strong> This season’s splits use the same formula on just those games. Home and away follow the official schedule, neutral sites included. The records are checked against a separate standings feed.</li>
          <li><strong>Player contributions.</strong> On a team’s page for this season, every point scored and allowed is split evenly among the five players on the floor, per 100 team possessions. The shares add up to the team’s net rating.</li>
          <li><strong>Estimates before 1973–74.</strong> Possessions are estimated as {ESTIMATE.ratio} × (shots + 0.44 × free throws tried). The factor was set on {ESTIMATE.tested} team seasons from 1973–74 to 1979–80. There it missed offense and defense by {ESTIMATE.miss[0]} points on average and net rating by {ESTIMATE.miss[2]}.</li>
          <li><strong>A player’s own ratings.</strong> Dean Oliver’s published method, from <em>Basketball on Paper</em>: points produced per 100 possessions he uses, and points allowed per 100 he faces. They need player turnovers, kept since 1977–78.</li>
          <li><strong>On and off the court.</strong> ABO rebuilds the ten players on the floor for every play since 2002–03. Free throws count for the ten who were there at the foul. Off-court numbers use only games he played in. In checks, rebuilt plus-minus was within two points of the official figure for 95% to 99.9% of player games since 2008–09.</li>
          <li><strong>Missing games.</strong> A game whose rebuilt score is more than four points off is left out. Since 2003–04 at least 90% of regular-season games are in; 2002–03 has about three in four, so it is not ranked. The 2004–05 and 2005–06 playoffs have about two in three.</li>
          <li><strong>Careers.</strong> Points and possessions are added up over all seasons, never averaged.</li>
          <li><strong>League-relative.</strong> The rating minus the league average that season, weighted by his possessions.</li>
          <li><strong>Lineups.</strong> Five-man units with at least 100 minutes together in a season, or 40 in one postseason.</li>
        </ul>
      </Section>
      <Section id="trades" title="Trade Watch and the trade simulator">
        <p>A situation page keeps three things apart. <strong>Official</strong> means the player, the team or the league said it on the record. <strong>Reported</strong> means a named reporter said it, often from unnamed sources. <strong>ABO analysis</strong> is worked out from this site’s own data. Stories and their status are written by hand from linked reports. Headlines under them are collected several times a day and are not checked.</p>
        <p className="mt-3">The trade score has ten weighted parts, listed with every other rule on the <a className="underline" href="/trades#method">Trade Watch page</a>. Parts that rest on judgment, such as whether a smaller role would upset a player, say “ABO’s judgment” in the reason. Projections use the roster builder’s model and are usually within about 3 points per 100 possessions, so small gaps mean little.</p>
        <p className="mt-3">Not covered: who owns which draft picks, trade exceptions, no-trade clauses, trade bonuses, player and team options, and anything private between people.</p>
      </Section>
      <Section id="live-data" title="How current-season data is kept consistent">
        <p>Current-season pages read one shared data store. When the live feed is connected, a scheduled job adds up box scores after games finish. It checks that every team&apos;s player points equal its final score, and that its totals match the last verified snapshot before replacing it. A failed check keeps the last verified data and marks it delayed. See <a className="underline" href="/data-status">Data status</a>.</p>
      </Section>

      <Section id="coverage-review" title="Coverage and data rights">
        <p>December 20, 2026 review: selected public factual season salaries, player box-score totals, and published historical business figures were checked individually. Current stats are dated snapshots, not live feeds. Verified scheduled salary is not cash received, and coach pay is reported or estimated, not audited. Conflicting amounts, unreported staff salaries, and missing advanced metrics remain unavailable.</p>
        <p className="mt-2">Source attribution is not a redistribution license. No new bulk imports from the six external sites were enabled. Read the <a className="underline" href="https://www.sports-reference.com/data_use.html" target="_blank" rel="noreferrer">Sports Reference data use policy</a>, <a className="underline" href="https://docs.sleeper.com/" target="_blank" rel="noreferrer">Sleeper API terms</a> and <a className="underline" href="https://docs.realapp.link/policies/terms-of-use" target="_blank" rel="noreferrer">Real terms</a>. See <a className="underline" href="/analytics-lab">Analytics Lab</a> for the exact source and coverage of each displayed metric.</p>
      </Section>

      <Section id="sources" title="Sources and research references">
        <ul className="space-y-2">
          {SOURCES.map((s) => (
            <li key={s.url}>
              <SourceLink label={s.label} url={s.url} /> — {s.use}
            </li>
          ))}
        </ul>
        <p className="mt-3">Specific articles (ownership sales, coach contracts, tax bills) are linked next to each figure.</p>
      </Section>
    </main>
  )
}

