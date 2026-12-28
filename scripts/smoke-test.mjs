#!/usr/bin/env node
// Browser smoke tests against a running site (CI runs it against `next start`).
//   BASE_URL=http://127.0.0.1:3000 PW_DIR=/path/with/playwright node scripts/smoke-test.mjs
// Checks every page on a phone and a desktop viewport: loads, no JavaScript errors, no sideways
// page scroll, key content present; plus a few interactions. Failures print as GitHub annotations.

import { createRequire } from 'node:module'

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:3000'
const require = createRequire((process.env.PW_DIR ?? process.cwd()) + '/')
const { chromium } = require('playwright')
// HARNESS=1 maps routes to a single-page test harness (index.html?route=…) instead of real paths.
const url = (path) => {
  if (!process.env.HARNESS) return BASE + path
  const [p, q = ''] = path.split('?')
  const route = { '/champions': 'home', '/': 'home', '/fifty-forty-ninety': 'fifty', '/players': 'players', '/analytic-breakers': 'breakers', '/stats': 'stats', '/awards': 'awards' }[p]
  return route ? `${BASE}/index.html?route=${route}${q ? '&' + q : ''}` : null
}

const PAGES = [
  ...(!process.env.HARNESS ? [{ path: '/', text: 'Discover the Realm of Basketball Analytics' }] : []),
  { path: '/champions', text: 'What does it cost to build an NBA champion?' },
  { path: '/fifty-forty-ninety', text: 'The 50–40–90 Club' },
  { path: '/players', text: 'NBA Player Financial Database' },
  { path: '/analytic-breakers', text: 'The Analytic Breakers' },
  { path: '/stats', text: 'NBA stats center' },
  { path: '/analytics-lab', text: 'NBA Analytics Lab' },
  { path: '/nba-model', text: 'NBA Player Model' },
  { path: '/awards', text: 'ABO Player of the Year' },
  { path: '/finances', text: null },
  { path: '/player-salary', text: 'Player Salary' },
  { path: '/team-salary', text: 'Team Salary' },
  { path: '/unfulfilling-salaries', text: 'Unfulfilling Salaries' },
  { path: '/unfulfilling-salaries/john-wall-2017', text: 'The Financial Damage' },
  { path: '/ask', text: 'Discover basketball beyond the numbers' },
  { path: '/player-worth', text: 'What Is This Player Worth?' },
  { path: '/roster-builder', text: 'Build Your Own Roster' },
  { path: '/contracts', text: 'NBA contracts and the salary cap' },
  { path: '/compare', text: null },
  { path: '/simulator', text: null },
  { path: '/methodology', text: 'How every number is sourced and calculated' },
  { path: '/data-status', text: 'Every category' },
  { path: '/news', text: 'ABO News Center' },
  { path: '/player/201939', text: 'What Makes This Player Different?' },
  { path: '/player/121', text: 'Most similar careers' },
  { path: '/player/406', text: 'Rankings and team highs counted by ABO are listed above.' },
  { path: '/salary-dumps', text: 'Aaron Gordon' },
  { path: '/salary-dumps', text: 'Over the luxury tax now' },
  { path: '/financial-history', text: 'Slide through the money' },
  { path: '/financial-history/timeline', text: 'The modern salary cap' },
  { path: '/financial-history/timeline#cap-spike-2016', text: 'Silver said the league had not planned' },
  { path: '/financial-history/jordan', text: 'One player against whole teams' },
  { path: '/financial-history/luxury-tax', text: 'Where the money goes' },
  { path: '/financial-history/luxury-tax?season=2021-22', text: '7 teams' },
  { path: '/financial-history/luxury-tax?team=NOP', text: 'Has never paid the luxury tax.' },
  { path: '/financial-history/owners', text: 'Jerry Reinsdorf' },
  { path: '/financial-history/champions', text: 'Put two champions side by side' },
  { path: '/financial-history/rules', text: 'Basketball-related income (BRI)' },
  { path: '/financial-history/calculators', text: 'Luxury tax bill' },
  { path: '/financial-history/calculators?tool=trade', text: 'Salary matching' },
  { path: '/financial-history/records', text: 'Largest franchise sales' },
  { path: '/financial-history/records?board=sales', text: 'Not ranked yet' },
  { path: '/financial-history/franchises?team=LAL', text: 'Not final' },
  { path: '/net-rating', text: 'How to read these numbers' },
  { path: '/net-rating/current-season', text: 'ranked by on-court net rating' },
  { path: '/net-rating/current-season?kind=teams', text: 'San Antonio Spurs' },
  { path: '/net-rating/current-season?sort=net&page=2', text: 'Team Net Rating Comparison Chart' },
  { path: '/net-rating/by-team?team=SAS&season=2027', text: 'Roster and player contributions' },
  { path: '/net-rating/regular-season?scope=season&sort=diff', text: 'Draymond Green' },
  { path: '/net-rating/playoffs', text: 'ranked by on-court net rating' },
  { path: '/net-rating/by-year?season=1996', text: 'Chicago Bulls' },
  { path: '/net-rating/by-player?q=jokic', text: 'Nikola Jokić' },
  { path: '/net-rating/by-player?player=203999', text: 'His most-used lineups' },
  { path: '/net-rating/by-team?team=GSW&season=2016', text: 'Most-used lineups' },
  { path: '/net-rating/historical-rankings?list=drtg-best', text: 'David Robinson' },
  { path: '/net-rating/historical-estimates', text: 'Estimated.' },
  { path: '/net-rating/championship-teams', text: 'Chicago Bulls' },
  { path: '/net-rating/lineup-ratings', text: 'five-man units' },
  { path: '/net-rating/league-relative', text: 'ranked by on-court net against the league' },
  { path: '/net-rating/regular-season?sort=bogus&page=-9&team=%3Cx%3E&from=abc&min=-1', text: 'ranked by' },
  { path: '/leaders', text: 'Kareem Abdul-Jabbar' },
  { path: '/', text: 'History in the Making' },
  { path: '/?look=new-year', text: 'New Year’s Eve Games' },
  { path: '/?look=new-year', text: 'New Year’s Eve Games' },
  { path: '/', text: 'Witnessing Greatness' },
  { path: '/', text: 'Game Highlights' },
  { path: '/', text: 'History Being Made' },
  { path: '/records?view=teams', text: 'Team records' },
  { path: '/records?view=all&type=rook&season=2010', text: 'Brandon Jennings' },
  { path: '/trades', text: 'Situation tracker' },
  { path: '/trades/simulator', text: 'Trade simulator' },
  { path: '/trades/demar-derozan-nuggets', text: 'What happened' },
  { path: '/records', text: 'Approaching History' },
  { path: '/records?view=races', text: 'Record races' },
  { path: '/records?view=unique', text: 'Wilt Chamberlain' },
  { path: '/records?view=leaders', text: 'Scoring leaders' },
  { path: '/records?view=leaders&list=playoffs', text: 'Steals leaders' },
  { path: '/records?view=leaders&list=averages', text: 'Points per game' },
  { path: '/records?view=leaders&list=season', text: 'Wilt Chamberlain' },
  { path: '/records?view=all&q=lebron&season=2023', text: 'all-time leader in points' },
  { path: '/records?view=day&date=2026-03-02', text: 'sets the NBA record with 100 points' },
  { path: '/record-books', text: 'Kareem Abdul-Jabbar' },
  { path: '/record-books?board=high-tp', text: 'Klay Thompson' },
  { path: '/record-books?board=g&focus=201144', text: 'Next ahead' },
  { path: '/record-books?board=feat-pts40-trb10&focus=1641705&on=2026-12-25', text: 'Most recent' },
  { path: '/record-books?board=who-pts40-trb10&focus=1641705', text: 'Players with a game of' },
  { path: '/record-books?board=over-pts-30000&focus=2544', text: 'Got there' },
  { path: '/record-books?board=youngest-td', text: 'years' },
  { path: '/record-books?board=team-streak', text: 'Feb 3, 2013 to Mar 25, 2013' },
  { path: '/record-books?board=pts&team=BOS', text: 'John Havlicek' },
  { path: '/record-books?board=nonsense&games=x&decade=y&page=999', text: 'Kept since' },
  { path: '/player/893', text: 'Place in NBA history' },
  { path: '/leaders?scope=season&stat=pts&mode=pergame', text: '50.4' },
  { path: '/leaders?stat=stl&era=1950s', text: 'No player on file' },
  { path: '/leaders?stat=bogus&page=-9&team=%3Cx%3E&season=abc', text: 'Kareem Abdul-Jabbar' },
  { path: '/directory', text: 'Player directory' },
  { path: '/value-index', text: 'Performance against pay' },
  { path: '/value-index?view=careers', text: 'Career performance ranking' },
  { path: '/value-index?w=9-9&pay=abc', text: 'Value Index ranking' },
  { path: '/directory?q=payton&team=OKC&pos=G&status=retired', text: 'Gary Payton' },
  { path: '/about', text: null },
]
const VIEWPORTS = [
  { name: 'phone', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  { name: 'desktop', viewport: { width: 1366, height: 900 } },
]

const failures = []
const notices = []
const fail = (msg) => {
  failures.push(msg)
  console.log(`::error::${msg}`)
}

const browser = await chromium.launch()
try {
  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: vp.viewport, isMobile: vp.isMobile, hasTouch: vp.hasTouch })
    { // NBA Financial History: calculators, filters, lists and links between parts
      const page = await ctx.newPage(), F = BASE + '/financial-history', bad = (m) => fail(`Financial history (${vp.name}): ${m}`), says = async (t) => { try { await page.locator('main').getByText(t).first().waitFor({ timeout: 8000 }); return true } catch { return false } }
      page.on('pageerror', (e) => bad(e.message))
      await page.goto(F + '/calculators'); if (!await says('$176.9M')) bad('the tax calculator does not start with the real Warriors bill')
      await page.getByRole('button', { name: 'Repeater team' }).click(); if (!await says('$136.6M')) bad('turning off the repeater rate changes nothing')
      await page.getByLabel('Payroll, in $ millions').fill('170'); if (!await says('$7.1M')) bad('a new payroll does not change the bill')
      await page.goto(F + '/calculators?tool=tax&season=2025&payroll=214371340&repeater=0'); if (!await says('$152.3M')) bad('a linked tax bill is wrong')
      for (const [name, want] of [['Trade impact', /The team (saves|pays more by)/], ['Roster cost', 'Roster and tax'], ['Inflation', 'In today’s dollars'], ['Compare contracts', 'took the bigger share'], ['Cost per win', 'champions were more efficient']]) { await page.getByRole('button', { name, exact: true }).click(); if (!await says(want)) bad(`${name} is empty`) }
      await page.goto(F + '/luxury-tax'); await page.waitForTimeout(500); await page.locator('main select').first().selectOption('2004–05'); if (!await says('No team paid.')) bad('2004–05 should have no payers')
      await page.getByRole('button', { name: 'All-time ranking' }).click(); if (!await says('$761.2M')) bad('the all-time tax ranking is wrong')
      await page.goto(F + '/records'); await page.getByRole('button', { name: /Largest luxury-tax payments/ }).click(); await page.getByLabel('Find a name or season').fill('Nets'); if (!await says('$97.7M')) bad('searching a record list does not work')
      await page.goBack(); if (!await says('Largest franchise sales')) bad('Back does not return to all records')
      await page.goto(F + '/champions'); await page.waitForTimeout(500); await page.getByRole('button', { name: 'Most efficient' }).click(); if (!(await page.locator('main ol li').first().innerText()).includes('2016–17')) bad('the most efficient champion is wrong')
      await page.goto(F + '/timeline'); await page.waitForTimeout(500); await page.getByRole('button', { name: 'Lockout', exact: true }).click(); if (await page.locator('main ol > li').count() !== 2) bad('the lockout filter should show two events')
      const links = new Set(); for (const p of ['', '/timeline', '/jordan', '/luxury-tax', '/owners', '/champions', '/rules', '/calculators', '/records', '/franchises']) { await page.goto(F + p); if (p === '/timeline') { await page.waitForTimeout(400); await page.getByRole('button', { name: 'Open all' }).click() } for (const h of await page.locator('main a[href^="/"]').evaluateAll((a) => a.map((x) => x.getAttribute('href').split('#')[0]))) links.add(h) }
      if (vp.name === 'desktop') for (const h of links) { const r = await page.request.get(BASE + h); if (r.status() !== 200) bad(`${h} answers ${r.status()}`) }
      await page.close()
    }
    for (const pg of PAGES) {
      const target = url(pg.path)
      if (!target) continue
      const page = await ctx.newPage()
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        // Meta's own embed page logs these two inside its frame. ABO's scripts are not involved.
        const at = m.location()?.url ?? '', meta = /^https:\/\/([\w-]+\.)*(threads\.(com|net)|cdninstagram\.com|instagram\.com|fbcdn\.net)\//.test(at)
        if (meta && /unload is not allowed|is ignored when delivered in a report-only policy/.test(m.text())) return
        if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(`${m.text()}${at.startsWith(BASE) ? '' : ` (from ${at || 'unknown'})`}`)
      })
      const res = await page.goto(target, { waitUntil: 'networkidle', timeout: 45_000 })
      if (!res || res.status() >= 400) fail(`${pg.path} (${vp.name}): HTTP ${res?.status()}`)
      await page.waitForTimeout(300)
      if (pg.text && !(await page.getByText(pg.text, { exact: false }).first().isVisible().catch(() => false))) fail(`${pg.path} (${vp.name}): missing "${pg.text}"`)
      const overflow = await page.evaluate(() => document.scrollingElement.scrollWidth - window.innerWidth)
      if (overflow > 1) fail(`${pg.path} (${vp.name}): page scrolls sideways by ${overflow}px`)
      for (const e of errors) fail(`${pg.path} (${vp.name}): JS error: ${e.slice(0, 200)}`)
      await page.close()
    }

    // ——— Interactions ———
    if (!process.env.HARNESS) {
      const page = await ctx.newPage()
      await page.goto(BASE + '/', { waitUntil: 'networkidle' })
      const categories = page.locator('#categories a')
      {
        const hero = page.locator('main section[aria-labelledby="hbm-h"]'), h1 = await page.locator('main h1').boundingBox(), box = await hero.boundingBox()
        if (!(box && h1 && box.y < h1.y)) fail('Landing page: History Being Made is not first')
        // Early in the day only one game may be over, so there is one story and no next one.
        const many = (await hero.getByRole('button', { name: /^Story \d+:/ }).count()) > 1, first = await hero.locator('[aria-current="true"]').getAttribute('aria-label')
        if (many) { await hero.getByRole('button', { name: 'Next story' }).click(); await page.waitForTimeout(1200) }
        if (many && (await hero.locator('[aria-current="true"]').getAttribute('aria-label')) === first) fail('Landing page: the next story did not open')
        if (!(await hero.getByRole('link', { name: /^Explore (Player Accomplishments|Team Records)/ }).getAttribute('href'))?.startsWith('/')) fail('Landing page: the story has no Explore button')
        const made = page.locator('main').getByRole('button', { name: /^(Approaching History|Career Milestones)$/ })
        for (const b of await made.all()) { await b.click(); if (!(await page.locator('main a:has-text("Learn more about")').first().getAttribute('href'))?.startsWith('/player/')) fail('Landing page: a history card does not open a profile') }
      }
      {
        // A statement opens its list at him, and the way back lands on the same card at the same height.
        const home = page.locator('section[aria-labelledby="hm-h"]'); await home.getByRole('button', { name: 'Approaching History' }).click(); await page.waitForTimeout(300)
        const card = home.locator('article[data-h]').first(), key = await card.getAttribute('data-h'), a = card.locator('h3 a'); await a.scrollIntoViewIfNeeded(); await page.waitForTimeout(800); const was = (await card.boundingBox()).y
        await a.click(); await page.waitForURL(/record-books/); await page.waitForTimeout(1500)
        const seen = await page.evaluate(() => { const r = document.getElementById('me')?.getBoundingClientRect(); return !!r && r.bottom > 0 && r.top < innerHeight }); if (!seen) fail('History links: the player is not on screen when his list opens')
        await page.getByRole('button', { name: /^Back to/ }).click(); await page.waitForTimeout(3000); const now = (await page.locator(`article[data-h="${key}"]`).first().boundingBox().catch(() => null))?.y ?? 1e6
        if (Math.abs(now - was) > 60) fail(`History links: coming back lands ${Math.round(now - was)}px away from the card`)
      }
      {
        const hl = page.locator('section[aria-labelledby="hl-h"]'), slide = hl.locator('li[data-highlight]:not([inert])')
        await hl.locator('input[type=date]').fill('2026-12-23')
        try { await hl.locator('p[aria-live]:has-text("15 games")').waitFor({ timeout: 15000 }) } catch { fail(`Highlights (${vp.name}): December 23 did not open`) }
        await page.waitForTimeout(1500); const first = await slide.getAttribute('data-highlight'); await hl.getByRole('button', { name: 'Previous game', exact: true }).click(); await page.waitForTimeout(1200)
        if ((await slide.getAttribute('data-highlight')) === first) fail(`Highlights (${vp.name}): the arrow did not change the game`)
        await slide.getByRole('button', { name: 'Box score' }).click(); if (await hl.locator('table').count() !== 2) fail(`Highlights (${vp.name}): no box score`)
        if ((await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) > 1) fail(`Highlights (${vp.name}): too wide`)
      }
      if (await page.locator('main article[data-situation] a:has-text("Explore the Situation")').count() !== 1) fail('Landing page: the lead trade story is missing')
      if (await categories.count() !== 26) fail('Landing page: expected all 26 categories')
      for (const href of new Set(await categories.evaluateAll((as) => as.map((a) => a.getAttribute('href').split('#')[0])))) { const r = await page.request.get(BASE + href); if (r.status() !== 200) fail(`Landing page: ${href} returned ${r.status()}`) }
      for (const href of ['/champions', '/stats', '/about', '/news', '/leaders', '/directory', '/value-index', '/champions#inflation-tools']) {
        if (!(await categories.filter({ has: page.locator('h3') }).evaluateAll((as) => as.map(a => a.getAttribute('href')))).includes(href)) fail('Landing page: missing ' + href)
      }
      for (const href of ['/player-salary', '/team-salary', '/unfulfilling-salaries', '/salary-dumps']) if (!(await page.locator(`main section[aria-label="Money"] a[href="${href}"]`).isVisible())) fail('Landing page: missing money card ' + href)
      await page.locator('#categories a[href="/champions"]').click()
      await page.waitForURL(/\/champions/)
      if (!(await page.locator('#season-select').isVisible())) fail('Landing page: Champions link did not open dashboard')
      await page.close()
    }
    if (!process.env.HARNESS) {
      const page = await ctx.newPage(), say = (m) => fail(`Team Net Rating (${vp.name}): ${m}`)
      await page.goto(BASE + '/net-rating/current-season', { waitUntil: 'networkidle' })
      const table = page.locator('[data-team-board]'), rows = table.locator('tbody tr'), chart = page.locator('[data-team-chart] li'), press = (name) => page.locator('#team-net-rating [role="group"]').getByRole('button', { name, exact: true }).click()
      const heads = await page.locator('main h1, main h2').allTextContents(), want = ['Current Season Net Rating', 'Individual Player Net Rating Rankings', 'Team Net Rating Rankings', 'Team Net Rating Comparison Chart'], at = want.map((h) => heads.indexOf(h))
      if (at.some((n, i) => n < 0 || (i && n < at[i - 1]))) say(`sections are out of order: ${heads.join(' | ')}`)
      if (await rows.count() !== 30 || await chart.count() !== 30) say('not all 30 teams are listed')
      const col = async (n) => (await rows.locator(`td:nth-of-type(${n})`).allTextContents()).map((t) => Number(t.replace('−', '-').replace('+', '')))
      const down = (l) => l.every((v, i) => !i || l[i - 1] >= v), nets = await col(6)
      if (!down(nets)) say('not ranked by net rating')
      const colors = await rows.locator('td:nth-of-type(6)').evaluateAll((l) => l.map((e) => [e.textContent, e.className])); if (colors.some(([t, c]) => (t.startsWith('+') && !c.includes('emerald')) || (t.startsWith('−') && !c.includes('rose')))) say('wrong colors')
      for (const [name, n] of [['GP', 2], ['ORTG', 4], ['NETRTG', 6], ['Home', 7], ['Away', 8], ['Last 10', 9]]) { await table.getByRole('button', { name: new RegExp(`^${name}`) }).click(); if (!down(await col(n)) && !down((await col(n)).reverse())) say(`${name} does not sort`) }
      await table.getByRole('button', { name: /^DRTG/ }).click(); if (!down((await col(5)).reverse())) say('DRTG does not start with the best defense')
      for (const name of [/^#/, /^Team/, /^W-L/]) { await table.getByRole('button', { name }).click(); if (!(await table.locator('th[aria-sort]').count())) say(`${name} does not sort`) }
      for (const name of ['Home', 'Away', 'Last 10']) { await press(name); if (await rows.count() !== 30 || await chart.count() !== 30) say(`${name} filter lost teams`) }
      if ((await col(2)).some((g) => g !== 10)) say('Last 10 is not ten games')
      await press('Playoffs'); if (!(await rows.count()) && !(await page.getByText('playoff games have been played yet').isVisible())) say('playoffs without games are not explained')
      await press('Regular season'); await press('All games'); await rows.first().locator('a').click(); await page.waitForURL(/by-team/)
      if (await page.locator('[data-contributions] tbody tr').count() < 8 || !(await page.getByText('Net rating breakdown').isVisible())) say('the team page has no breakdown')
      await page.close()
    }
    const lab = url('/analytics-lab')
    if (lab) {
      const page = await ctx.newPage()
      await page.goto(lab, { waitUntil: 'networkidle' })
      if (!(await page.locator('tbody [role="img"]').first().count())) fail('Analytics Lab: no player headshot or fallback')
      await page.getByRole('button', { name: 'All-around preset' }).click()
      await page.getByRole('button', { name: 'Advanced preset' }).click()
      await page.getByRole('button', { name: 'Scoring preset' }).click()
      await page.getByRole('button', { name: 'Advanced metrics' }).click()
      await page.getByLabel('Sort metric').selectOption({label:'BPM'})
      await page.getByRole('button', { name: 'Player trends' }).click()
      await page.getByRole('button', { name: 'Hot & cold' }).click()
      await page.getByRole('button', { name: 'Compare players' }).click()
      if (!(await page.getByLabel('Player / season A').isVisible())) fail('Analytics Lab: comparison controls missing')
      await page.getByRole('button', { name: 'Award races' }).click()
      if (!(await page.locator('[aria-label="Award races"] ol li').count())) fail('Analytics Lab: MVP race is empty')
      await page.getByLabel('Award', { exact: true }).selectOption('mip')
      await page.getByRole('button', { name: 'Contract efficiency' }).click()
      if (!(await page.getByRole('heading', { name: 'Contract efficiency' }).isVisible())) fail('Analytics Lab: contract view missing')
      if (!(await page.getByRole('heading', { name: 'ABO Index' }).isVisible())) fail('Analytics Lab: ABO Index view missing')
      if (!(await page.getByText('Stephen Curry', { exact: true }).first().isVisible())) fail('Analytics Lab: reviewed salary not visible')
      await page.close()
    }
    const target = url('/fifty-forty-ninety')
    if (target) {
      const page = await ctx.newPage()
      const cdn = {}
      let cdnRequests = 0
      const cdnFailures = new Set()
      page.on('request', (r) => { if (r.url().includes('cdn.nba.com')) cdnRequests++ })
      page.on('requestfailed', (r) => { if (r.url().includes('cdn.nba.com')) cdnFailures.add(r.failure()?.errorText) })
      page.on('response', (r) => {
        if (r.url().includes('cdn.nba.com')) cdn[r.status()] = (cdn[r.status()] ?? 0) + 1
      })
      await page.goto(target, { waitUntil: 'networkidle' })
      const members = await page.locator('#club ol > li').count()
      if (members !== 14) fail(`50–40–90 (${vp.name}): expected 14 member cards, found ${members}`)
      await page.locator('#profiles').getByRole('button', { name: /Steve Nash/ }).first().click()
      await page.waitForTimeout(300)
      const heading = await page.locator('#profiles h3').first().textContent()
      if (!heading?.includes('Steve Nash')) fail(`50–40–90 (${vp.name}): profile did not switch to Steve Nash (got "${heading}")`)
      await page.getByLabel('Include seasons below today').check()
      await page.locator('#compare select').first().selectOption({ index: 3 })
      const rows = await page.locator('#compare table tbody tr').count()
      if (rows !== 3) fail(`50–40–90 (${vp.name}): comparison table should have 3 rows, found ${rows}`)
      const every = page.locator('#all-shooters')
      if (!(await every.locator('ol > li').first().textContent()).includes('Steve Nash')) fail(`Every shooter (${vp.name}): Nash 2006–07 should be the closest miss`)
      await every.getByRole('button', { name: /^Reached it/ }).click()
      if ((await every.locator('ol > li').count()) !== 14) fail(`Every shooter (${vp.name}): expected the 14 official seasons`)
      await every.getByRole('button', { name: 'Today’s rules' }).click()
      if ((await every.locator('ol > li').count()) !== 13) fail(`Every shooter (${vp.name}): Nowitzki should drop out under today’s rules`)
      // Images: logos/headshots should load from the NBA CDN (warn only: the CDN is outside our control).
      const loaded = await page.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth > 0).length)
      const total = await page.evaluate(() => document.images.length)
      // A refused image is swapped for its fallback a moment after the browser reports it, so allow for that.
      const countBroken = () => page.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0).length)
      let broken = await countBroken()
      for (let i = 0; broken > 0 && i < 20; i++) { await page.waitForTimeout(250); broken = await countBroken() }
      const sample = await page.evaluate(() => [...document.images].filter((i) => i.getClientRects().length > 0).slice(0, 2).map((i) => `${i.currentSrc || i.src} loading=${i.loading} complete=${i.complete} w=${i.naturalWidth} top=${Math.round(i.getBoundingClientRect().top)}`).join(' | '))
      notices.push(`50–40–90 (${vp.name}): ${loaded}/${total} images loaded, ${broken} broken; CDN requests ${cdnRequests}, responses ${JSON.stringify(cdn)}, failures ${JSON.stringify([...cdnFailures])}; visible sample: ${sample}`)
      if (broken > 0) fail(`50–40–90 (${vp.name}): ${broken} broken images were not replaced by fallbacks`)
      // The NBA image CDN refuses headless browsers on CI servers (HTTP/2 protocol error), so zero loads here is
      // expected; what matters is that every image shows its fallback instead of an empty box (checked above).
      await page.close()
    }
    const breakers = url('/analytic-breakers?player=bryanko01')
    if (breakers) {
      const page = await ctx.newPage()
      await page.goto(breakers, { waitUntil: 'networkidle' })
      await page.getByRole('button', { name: /Show Kobe/ }).click()
      await page.waitForTimeout(2600)
      const ring = await page.locator('[aria-label*="framed by a black mamba"]').count()
      if (ring !== 1) fail(`Breakers (${vp.name}): Black Mamba frame did not complete`)
      if (!process.env.HARNESS) {
        const profile = page.locator('#breaker-profile')
        await page.getByRole('button', { name: /Michael Jordan/ }).last().click()
        await profile.getByText('1986–87 to 1990–91').first().waitFor()
        const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        if (wide > 1) fail(`Breakers (${vp.name}): Jordan's page is ${wide}px wider than the screen`)
        await profile.getByRole('button', { name: 'PER', exact: true }).click()
        if (!(await profile.locator('[aria-live="polite"]').first().textContent()).includes('31.7')) fail(`Breakers (${vp.name}): Jordan's peak PER should read 31.7`)
        await profile.locator('svg[role="img"]').first().focus()
        await page.keyboard.press('ArrowRight')
        if ((await profile.locator('[aria-live="polite"]').first().textContent()).includes('31.7')) fail(`Breakers (${vp.name}): arrow keys did not move the chart`)
        for (const n of ['Karl Malone', 'John Stockton', 'Joel Embiid']) if (!(await page.getByRole('button', { name: new RegExp(n) }).count())) fail(`Breakers (${vp.name}): ${n} is missing`)
      }
      await page.close()
    }
    if (!process.env.HARNESS) {
      const page = await ctx.newPage(), bad = (m) => fail(`Award races (${vp.name}): ${m}`)
      await page.goto(BASE + '/awards', { waitUntil: 'networkidle' })
      if (await page.locator('[data-race]').count() !== 10) bad('ten NBA races expected')
      for (const id of ['apoy', 'mvp', 'dpoy', 'roy', 'smoy', 'mip', 'clutch', 'coy', 'all-nba', 'all-defensive', 'all-rookie']) {
        const res = await page.goto(`${BASE}/awards/${id}`, { waitUntil: 'load' }), n = await page.locator('[data-candidate]').count()
        if (res.status() !== 200 || n < 10) bad(`${id}: ${res.status()}, ${n} candidates`)
        if ((await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) > 1) bad(`${id} is too wide`)
      }
      await page.goto(`${BASE}/awards/mvp`, { waitUntil: 'networkidle' })
      await page.getByLabel('Against').selectOption('4')
      await page.locator('[data-candidate] a:has-text("Full case")').first().click(); await page.waitForURL(/\/awards\/mvp\/\d+/)
      for (const h of ['Strengths', 'Weaknesses', 'Where the score comes from', 'Season statistics']) if (!(await page.getByRole('heading', { name: h }).isVisible())) bad(`case page has no ${h}`)
      if ((await page.goto(`${BASE}/awards/nonsense`)).status() !== 404) bad('an unknown award should be missing')
      await page.goto(BASE + '/stats', { waitUntil: 'networkidle' })
      for (const label of ['Rebounds', 'FG%', 'Box plus/minus', 'Points']) {
        await page.getByLabel('Statistic').selectOption({ label })
        const n = await page.locator('[aria-labelledby="lead-h"] ol > li').count()
        if (n < 10) fail(`Stats (${vp.name}): ${label} leaderboard has ${n} rows`)
      }
      await page.locator('[aria-labelledby="lead-h"] ol > li button').first().click()
      if (!(await page.locator('[aria-labelledby="lead-h"] svg[role="img"]').count())) fail(`Stats (${vp.name}): rank trend chart missing`)
      const over = await page.evaluate(() => document.scrollingElement.scrollWidth - window.innerWidth)
      if (over > 1) fail(`Stats (${vp.name}): open player row scrolls sideways by ${over}px`)
      await page.close()
    }
    if (!process.env.HARNESS) {
      // Global player search: type, choose, and land on the right career profile.
      const cases = [
        { why: 'current star', q: 'steph curry', name: 'Stephen Curry', id: '201939', how: 'enter' },
        { why: 'retired, career began before 1997–98', q: 'olajuwon', name: 'Hakeem Olajuwon', id: '165', how: 'click' },
        { why: 'one game this season', q: 'zikarsky', name: 'Rocco Zikarsky', how: 'click' },
        { why: 'outside the three old lists', q: 'smush parker', name: 'Smush Parker', how: 'enter' },
        { why: 'accents', q: 'jonas valanciunas', name: 'Jonas Valančiūnas', loose: true, how: 'enter' },
        { why: 'recovered same-name player', q: 'patrick ewing', name: 'Patrick Ewing', id: '121', how: 'enter' },
        { why: 'typing error', q: 'shaquile oneal', name: "Shaquille O'Neal", id: '406', how: 'enter' },
        { why: 'typing error in a long surname', q: 'antetokoumpo', loose: true, name: 'Giannis Antetokounmpo', id: '203507', how: 'click' },
        { why: 'name and team', q: 'bulls jordan', name: 'Michael Jordan', id: '893', how: 'enter' },
        { why: 'alias', q: 'AI', name: 'Allen Iverson', id: '947', how: 'enter' },
      ]
      for (const c of cases) {
        const page = await ctx.newPage()
        await page.goto(BASE + '/about', { waitUntil: 'networkidle' })
        const box = page.locator('#site-search')
        await (vp.hasTouch ? box.tap() : box.click())
        await box.fill(c.q)
        const first = page.locator('#site-search-results [role="option"]').first()
        // The player list loads after the first key press; until then only the Ask ABO row shows.
        await page.locator('#site-search-results [role="option"]').filter({ hasNotText: 'Ask ABO' }).first().waitFor({ timeout: 10_000 })
        const at = await first.boundingBox()
        if (!at || at.x < 0 || at.x + at.width > vp.viewport.width) fail(`Search (${vp.name}): results run off the screen`)
        if (c.how === 'enter') await box.press('Enter')
        else await (vp.hasTouch ? first.locator('a').tap() : first.locator('a').click())
        await page.waitForURL(/\/player\//, { timeout: 15_000 }).catch(() => {})
        const h1 = (await page.locator('h1').first().textContent()) ?? ''
        const plain = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        if (plain(h1) !== plain(c.name) || (c.id && !page.url().endsWith('/' + c.id))) fail(`Search (${vp.name}, ${c.why}): "${c.q}" opened "${h1}" at ${page.url()}`)
        const over = await page.evaluate(() => document.scrollingElement.scrollWidth - window.innerWidth)
        if (over > 1) fail(`Profile ${c.name} (${vp.name}): scrolls sideways by ${over}px`)
        await page.close()
      }
      const page = await ctx.newPage()
      await page.goto(BASE + '/about', { waitUntil: 'networkidle' })
      const box = page.locator('#site-search')
      await box.click()
      await box.fill('marcus williams')
      await page.locator('#site-search-results [role="option"]').nth(1).waitFor()
      const links = await page.locator('#site-search-results a').evaluateAll((as) => as.filter((a) => a.textContent.includes('Marcus Williams')).map((a) => a.getAttribute('href')))
      if (new Set(links).size !== 2) fail(`Search (${vp.name}): expected two Marcus Williams, got ${JSON.stringify(links)}`)
      await box.press('ArrowDown'); await box.press('ArrowDown'); await box.press('Enter')
      await page.waitForURL(/\/player\//, { timeout: 15_000 }).catch(() => {})
      if (!page.url().endsWith(links[1])) fail(`Search (${vp.name}): arrow keys opened ${page.url()} instead of ${links[1]}`)
      for (const [q, href] of [['Boston Celtics', '/finances?team=BOS'], ['50-40-90', '/fifty-forty-ninety']]) {
        await page.goto(BASE + '/about', { waitUntil: 'networkidle' })
        await box.fill(q)
        await page.waitForTimeout(500)
        const hrefs = await page.locator('#site-search-results a').evaluateAll((as) => as.map((a) => a.getAttribute('href')))
        if (!hrefs.includes(href)) fail(`Search (${vp.name}): "${q}" lost its ${href} result`)
      }
      await page.goto(BASE + '/about', { waitUntil: 'networkidle' })
      await box.fill('spurs center')
      await page.locator('#site-search-results a[href^="/player/"]').nth(3).waitFor()
      const texts = await page.locator('#site-search-results a[href^="/player/"]').allTextContents()
      if (!texts.every((t) => t.includes('Center'))) fail(`Search (${vp.name}): "spurs center" returned ${JSON.stringify(texts)}`)
      await page.goto(BASE + '/leaders', { waitUntil: 'networkidle' })
      await page.getByLabel('Statistic').selectOption('ast')
      await page.getByRole('button', { name: 'Show leaders' }).click()
      await page.waitForURL(/stat=ast/)
      if (!(await page.locator('main ol > li').first().textContent()).includes('John Stockton')) fail(`Leaders (${vp.name}): assists filter did not apply`)
      await page.getByRole('link', { name: 'Next' }).click()
      await page.waitForURL(/page=2/)
      if (!/^\s*2[4-6]/.test(await page.locator('main ol > li').first().textContent())) fail(`Leaders (${vp.name}): page 2 does not continue the ranking`)
      await page.goto(BASE + '/value-index', { waitUntil: 'networkidle' })
      await page.getByText('Change what counts').click()
      const first = () => page.locator('main ol.divide-y > li').first().textContent()
      const before = await first()
      await page.getByLabel('How much pay counts').fill('100')
      await page.waitForURL(/pay=100/)
      if ((await first()) === before) fail(`Value Index (${vp.name}): the pay weight changed nothing`)
      await page.reload({ waitUntil: 'networkidle' })
      if ((await first()) === before) fail(`Value Index (${vp.name}): a shared link lost its weights`)
      for (const s of await page.locator('input[type=range]').all()) await s.evaluate((el) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '0'); el.dispatchEvent(new Event('input', { bubbles: true })) })
      await page.getByText('Every weight is zero').waitFor()
      await page.getByText('Change what counts').click()
      await page.getByRole('button', { name: 'ABO default' }).click()
      if ((await first()) !== before) fail(`Value Index (${vp.name}): ABO default did not restore the ranking`)
      await page.getByLabel('Find a player').fill('jokic')
      if (!(await first()).includes('Jokić')) fail(`Value Index (${vp.name}): player filter`)
      await page.goto(BASE + '/player/121', { waitUntil: 'networkidle' })
      await page.getByRole('button', { name: 'Totals', exact: true }).click()
      if (!(await page.locator('tfoot').first().textContent()).includes('24,815')) fail(`Ewing profile (${vp.name}): career points are not 24,815`)
      // The career row must be right before any script runs, never this season alone.
      const early = (await (await fetch(BASE + '/player/2544')).text()).match(/<tfoot.*?<\/tfoot>/s)?.[0].replace(/<[^>]+>/g, ' ') ?? ''
      if (!(Number(early.match(/Career\s+(\d+)/)?.[1]) >= 1622)) fail(`LeBron profile: the first career row reads "${early.slice(0, 40)}"`)
      await page.goto(BASE + '/player/curryst01', { waitUntil: 'networkidle' })
      if (!page.url().endsWith('/player/201939')) fail('Old player code did not redirect to the profile')
      for (const label of ['Analytic Breakers', '50–40–90 profile', 'Salaries']) if (!(await page.getByRole('link', { name: label, exact: true }).first().count())) fail(`Curry profile: missing ${label} link`)
      const gone = await page.goto(BASE + '/player/999999999')
      if (gone.status() !== 404) fail(`Unknown player returned ${gone.status()}`)
      await page.close()
    }
    const awards = url('/awards')
    if (awards) {
      const page = await ctx.newPage()
      await page.goto(awards, { waitUntil: 'networkidle' })
      const total = await page.locator('tfoot td').nth(1).textContent()
      if (total?.trim() !== '100.00%') fail(`Awards (${vp.name}): vote shares total "${total}" instead of 100.00%`)
      const list = page.locator('[aria-labelledby="winners-h"]')
      for (const id of ['all-nba', 'coy', 'mvp']) { await list.getByLabel('Winners of').selectOption(id); if (!(await list.locator('ul > li').count())) fail(`Awards (${vp.name}): no ${id} winners listed`) }
      await list.getByRole('searchbox').fill('unseld')
      if (!(await list.getByRole('link', { name: 'Wes Unseld' }).first().isVisible())) fail(`Awards (${vp.name}): winner search did not find Wes Unseld`)
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      if (wide > 1) fail(`Awards (${vp.name}): page is ${wide}px too wide`)
      await page.close()
    }
    if (!process.env.HARNESS) {
      const page = await ctx.newPage()
      await page.goto(BASE + '/contracts', { waitUntil: 'networkidle' })
      await page.locator('#extensions').getByRole('searchbox').fill('dončić')
      if ((await page.locator('#extensions ul[aria-label="Contract extensions"] > li').count()) !== 1) fail(`Contracts (${vp.name}): search should find one Dončić extension`)
      await page.locator('#then-now').getByLabel('Salary in US dollars').fill('16496100')
      await page.locator('#then-now').getByLabel('Season').selectOption('2026–27')
      if (!(await page.locator('[data-testid="then-now"]').textContent()).includes('10.0%')) fail(`Contracts (${vp.name}): cap share is wrong`)
      if ((await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) > 1) fail(`Contracts (${vp.name}): page is too wide`)
      for (const [path, views] of [['/player-salary', ['Highest paid', 'Best value for salary', 'Salary vs. production', 'Contract steals', 'Underpaid legends']], ['/unfulfilling-salaries', ['Contract rankings', 'Hall of Fame', 'This season', 'Records']], ['/team-salary', ['Biggest payrolls', 'Payrolls since 1990', 'Best value for payroll', 'Cost of winning', 'Price of a championship', 'Where the money goes']]]) {
        await page.goto(BASE + path, { waitUntil: 'networkidle' })
        for (const v of views) {
          await page.getByRole('button', { name: v, exact: true }).first().click()
          await page.locator('main section li').first().waitFor({ timeout: 10000 }).catch(() => {})
          if (!(await page.locator('main section li').count())) fail(`${path} (${vp.name}): ${v} is empty`)
          const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
          if (wide > 1) fail(`${path} (${vp.name}): ${v} is ${wide}px too wide`)
        }
      }
      // Every page that shows pay shows today's dollars and the date of the price data.
      for (const [path, need] of [['/', 'History in the Making'], ['/records', 'Approaching History'], ['/record-books?board=td', 'Russell Westbrook'], ['/player/201935', 'Career, year by year'], ['/player-salary', 'CPI updated'], ['/team-salary', 'CPI updated'], ['/player/893', 'Salary Now'], ['/players', 'Salary Now'], ['/champions?season=1997–98', 'Team Salary Now'], ['/contracts', 'Salary Now'], ['/finances?team=NYK', 'Team Salary Now'], ['/salary-dumps', 'CPI updated'], ['/unfulfilling-salaries', 'CPI updated'], ['/unfulfilling-salaries/john-wall-2017', 'Pay now'], ['/player-worth', 'CPI updated'], ['/compare', 'Team Salary Now'], ['/analytic-breakers', 'Salary Now']]) {
        await page.goto(BASE + path, { waitUntil: 'networkidle' })
        if (!(await page.locator('main').innerText()).toLowerCase().includes(need.toLowerCase())) fail(`${path} (${vp.name}): “${need}” is missing`)
        if ((await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) > 1) fail(`${path} (${vp.name}): too wide`)
      }
      await page.goto(BASE + '/player-salary', { waitUntil: 'networkidle' })
      const salaries = page.locator('main section[aria-labelledby="ps-h"]')
      await salaries.locator('select').first().selectOption('1997–98')
      await salaries.getByText('Michael Jordan').first().waitFor({ timeout: 15000 }).catch(() => fail(`Player Salary (${vp.name}): 1997–98 did not load`))
      if (!/\$33\.1M\s*(Salary\s*)?Now\s*\$\d+\.\dM/.test(await salaries.locator('ol > li').first().innerText())) fail(`Player Salary (${vp.name}): Jordan’s original and current amounts are not together`)
      await page.goto(BASE + '/team-salary?view=history', { waitUntil: 'networkidle' })
      const old = page.getByTestId('payroll-history')
      await old.getByLabel('Season').selectOption('1997–98')
      if (!(await old.locator('li').first().innerText()).includes('Chicago Bulls')) fail(`Payroll history (${vp.name}): the 1997–98 Bulls are not first`)
      await old.getByLabel('Order').selectOption('l')
      if ((await old.locator('li').first().innerText()).includes('Chicago Bulls')) fail(`Payroll history (${vp.name}): the order did not change`)
      for (const [path, link, pick] of [['/news', '[data-h^="news-"] a[href^="/record-books"]'], ['/awards', '[data-h="win-2016"] a[href*="board=smoy"]', 'smoy'], ['/awards/mvp', '[data-h^="res-"] a[href*="board=mvp"]']]) {
        await page.goto(BASE + path, { waitUntil: 'networkidle' })
        try {
          if (pick) await page.locator('section[aria-labelledby="winners-h"] select').first().selectOption(pick)
          await page.locator(link).first().click(); await page.waitForURL(/record-books\?board=/, { timeout: 15000 }); await page.locator('#me').waitFor({ timeout: 15000 })
          await page.getByRole('button', { name: /^Back to/ }).click(); await page.waitForURL(BASE + path, { timeout: 15000 }); await page.locator(link).first().waitFor({ timeout: 15000 })
        } catch { fail(`${path} (${vp.name}): a historical link did not open its list and come back`) }
      }
      await page.goto(BASE + '/ask', { waitUntil: 'networkidle' })
      const box = page.getByRole('combobox', { name: 'Ask anything about basketball' })
      const say = async (q, want) => { await box.fill(q); await page.keyboard.press('Enter'); try { await page.locator('main article').getByText(want).first().waitFor({ timeout: 15000 }) } catch { fail(`Ask ABO (${vp.name}): “${q}” did not show ${want}`) } }
      await say('Who are the highest-paid players?', 'Highest-paid players')
      await say('Which one provided the best value?', 'Best value among those players')
      await say('Compare prime Kobe Bryant and prime Michael Jordan', 'Kobe Bryant vs. Michael Jordan')
      if ((await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) > 1) fail(`Ask ABO (${vp.name}): too wide`)
      await say('most career points', 'Most total points')
      await page.locator('main article').last().locator('tbody a[href*="focus=977"]').click()
      try { await page.waitForURL(/record-books\?board=pts&focus=977/, { timeout: 15000 }); await page.locator('#me').getByText('Kobe Bryant').first().waitFor({ timeout: 15000 }); await page.getByRole('button', { name: /^Back to/ }).click(); await page.locator('main article').getByText('Most total points').first().waitFor({ timeout: 15000 }) } catch { fail(`Ask ABO (${vp.name}): a number did not open its list and come back`) }
      await page.getByRole('button', { name: 'New conversation' }).click()
      if (await page.locator('main article').count()) fail(`Ask ABO (${vp.name}): conversation did not clear`)
      await page.goto(BASE + '/', { waitUntil: 'networkidle' })
      await page.locator('#site-search').fill('Who won MVP in 2011?'); await page.keyboard.press('Enter')
      try { await page.locator('main article').getByText('Derrick Rose').first().waitFor({ timeout: 15000 }) } catch { fail(`Header search (${vp.name}): a question did not open Ask ABO`) }
      await page.goto(BASE + '/player-worth', { waitUntil: 'networkidle' })
      await page.getByRole('searchbox', { name: 'Find a player' }).fill('jokic')
      await page.getByRole('button', { name: /Nikola Jokić/ }).first().click()
      if (!(await page.getByRole('heading', { name: 'Nikola Jokić' }).isVisible())) fail(`Player worth (${vp.name}): could not pick a player`)
      if ((await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) > 1) fail(`Player worth (${vp.name}): too wide`)
      await page.goto(BASE + '/roster-builder', { waitUntil: 'networkidle' })
      for (let i = 0; i < 6; i++) await page.getByRole('button', { name: /^Add / }).first().click()
      if (!(await page.getByText(/^projected, /).isVisible())) fail(`Roster builder (${vp.name}): no projection after six picks`)
      await page.reload({ waitUntil: 'networkidle' })
      if ((await page.getByRole('button', { name: /^Remove / }).count()) !== 6) fail(`Roster builder (${vp.name}): the roster was not saved`)
      await page.getByRole('button', { name: 'Reset team' }).click()
      await page.getByRole('button', { name: 'Realistic GM mode' }).click()
      const boxes = page.locator('fieldset')
      await boxes.nth(0).getByRole('checkbox').first().check(); await boxes.nth(1).getByRole('checkbox').last().check()
      await page.getByRole('button', { name: 'Make this trade' }).click()
      if (!(await page.getByText(/^1\. Traded /).isVisible())) fail(`Roster builder (${vp.name}): trade was not made`)
      await page.getByRole('button', { name: 'Undo last' }).click()
      if (await page.getByText(/^1\. Traded /).count()) fail(`Roster builder (${vp.name}): undo failed`)
      if ((await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) > 1) fail(`Roster builder (${vp.name}): too wide`)
      await page.goto(BASE + '/player-salary', { waitUntil: 'networkidle' })
      await page.getByRole('searchbox', { name: 'Find a player' }).fill('dončić')
      await page.locator('main section summary').first().click()
      if (!(await page.getByText('Estimated production value').first().isVisible())) fail(`Player Salary (${vp.name}): details did not open`)
      await page.goto(BASE + '/finances?team=ORL', { waitUntil: 'networkidle' })
      if (!(await page.locator('#payroll').getByText('Two teams pay Kevin Porter Jr.').isVisible())) fail(`Finances (${vp.name}): shared salary note missing`)
      if ((await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) > 1) fail(`Finances (${vp.name}): page is too wide`)
      await page.close()
    }
    const home = url(process.env.HARNESS ? '/champions?season=2015–16' : '/?season=2015–16')
    if (home) {
      const page = await ctx.newPage()
      await page.goto(home, { waitUntil: 'networkidle' })
      const val = await page.locator('#season-select').inputValue()
      if (val !== '2015–16') fail(`home (${vp.name}): deep link selected ${val}`)
      const logoOk = await page.evaluate(() => [...document.images].some((i) => i.src.includes('/logos/nba/') && i.complete && i.naturalWidth > 0))
      notices.push(`home (${vp.name}): team logo ${logoOk ? 'loaded' : 'not loaded'}`)
      await page.close()
    }
    await ctx.close()
  }
} finally {
  await browser.close()
}

// Direct check of the NBA image CDN URL patterns used by lib/media.ts (diagnostic only).
try {
  const ctx = await (await import('node:module')).createRequire((process.env.PW_DIR ?? process.cwd()) + '/')('playwright').request.newContext()
  for (const u of [
    'https://cdn.nba.com/logos/nba/1610612752/primary/L/logo.svg',
    'https://cdn.nba.com/logos/nba/1610612752/global/L/logo.svg',
    'https://cdn.nba.com/headshots/nba/latest/260x190/1630217.png',
    'https://cdn.nba.com/headshots/nba/latest/1040x760/1630217.png',
  ]) {
    const r = await ctx.get(u, { timeout: 20_000 }).catch((e) => ({ status: () => `error ${e.message.slice(0, 80)}`, headers: () => ({}) }))
    notices.push(`CDN ${u.replace('https://cdn.nba.com', '')}: ${r.status()} ${r.headers()['content-type'] ?? ''}`)
  }
  await ctx.dispose()
} catch (e) {
  notices.push(`CDN check failed: ${e.message.slice(0, 120)}`)
}

// Live-data server routes (only against a real Next.js server, not the local harness).
if (!process.env.HARNESS) {
  const st = await (await fetch(BASE + '/api/status')).json()
  notices.push(`live feed: configured=${st.configured} tier=${st.tier} ok=${st.scores.ok} ${st.scores.error ?? ''}`)
  for (const path of ['/api/nba/scoreboard', '/api/nba/schedule', '/api/nba/boxscore/1', '/api/nba/plays/1']) {
    try {
      const r = await fetch(BASE + path)
      const j = await r.json()
      const count = Array.isArray(j.data) ? j.data.length : j.data?.games?.length
      notices.push(`${path}: HTTP ${r.status}, ${j.data ? `${count} games` : `no data (${j.error})`}, stale=${j.stale}`)
      if (r.status === 200 && !j.fetchedAt) fail(`${path}: 200 without fetchedAt`)
    } catch (e) {
      notices.push(`${path}: request failed ${e.message}`)
    }
  }
}

for (const n of notices) console.log(`::notice::${n}`)
console.log(failures.length ? `${failures.length} smoke-test failure(s)` : 'All smoke tests passed')
process.exit(failures.length ? 1 : 0)

