# Salaries, payrolls and Salary Now

## The rule
`Salary Now = original amount × latest monthly CPI-U ÷ average CPI-U for the year the season ended`

- `lib/cpi.ts` holds the only formula. `data/cpi.json` holds the numbers (BLS series CUUR0000SA0).
- A year that is not on file returns null and the page says "No CPI on file". Nothing is guessed.
- The season under way is already in today's dollars, so its factor is 1. Future seasons are never adjusted.
- Career totals adjust each season first, then add (`sumNow`).
- This is separate from cap-adjusted dollars (`lib/salary-cap.ts`), which are always labelled as cap dollars.

## Automatic updates
`.github/workflows/cpi.yml` runs `scripts/update-cpi.mjs` every day from the 9th to the 20th of each month. It uses the free BLS public API, with no key. It refuses a wrong series, a changed old month, a future month or a jump over 4%, and keeps the last good file. `data-quality` warns when CPI is more than 50 days old.

## Where the salaries come from
`scripts/build-salaries.mjs --dir <folder of clones>` writes `data/salaries/players.json`, `payrolls.json` and `report.json`.

| Seasons | File | License | Original publisher |
| --- | --- | --- | --- |
| 1990–91 to 2017–18 | jerrytigerxu/NBA-Salary-Prediction | MIT, © 2019 Jere Xu | Basketball-Reference |
| 1999–00 to 2019–20, 2024–25 (gaps) | edwinjeon/NBA-Salary-Prediction, also on Kaggle as ratin21 | CC0 (Kaggle) | ESPN |
| 2019–20 to 2024–25 | TNT57/NBA-fair-value | MIT, © 2026 Nam Trung Tran | ESPN |
| 2021–22 to 2023–24 (gaps) | avan-ramo/nba-player-salary-analysis | MIT, © 2026 Omar Nava | ESPN |
| 2025–26 | MarcBengoechea/nba-roster-optimization-2025-26 | MIT, © 2026 Marc Bengoechea | HoopsHype |
| Payrolls 1990–91 to 2021–22 | loganlauton on Kaggle, copy in SepehrASTANEH/NBA-payroll-performance-analysis | CC0 (Kaggle) | HoopsHype |
| Payrolls 2022–23 to 2024–25 | SalarySwish past team payrolls, "cap hit" | 90 facts, linked | SalarySwish |

The site's own checked salaries (`lib/salary-records.ts`) and complete title-team totals always win over these files.

## Problems found in the files
- The ESPN file's 2020–21 to 2023–24 salaries were **already adjusted for inflation**. They are not used. A test guards this.
- The payroll file repeats 2021–22 where 2022–23 should be. The repeat is dropped.
- SalarySwish addresses before 2022–23 show the current season instead. Check the page title before copying.
- Some payroll totals (mostly 2012–15 and 2019–20) are over 7% below the players' sum. They are marked "May be low".
- From 2005–06, each salary was compared with a second list. A player season that differs by more than 5% is left out. That list has no license, so nothing from it is stored.

**Open question.** The MIT and CC0 licenses were given by the people who collected the figures, not by Basketball-Reference, ESPN or HoopsHype. Salaries are facts, but the owner should know this before relying on them commercially.

## MIT license text
The four MIT files above are used under these terms:

> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
