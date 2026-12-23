#!/usr/bin/env node
// Tests the award-race formulas on past seasons and stores the result in data/awards/calibration.json.
//   node --import ./scripts/lib/register.mjs scripts/calibrate-awards.mjs
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { calibration } from './lib/backtest.mjs'
const c = calibration()
writeFileSync(fileURLToPath(new URL('../data/awards/calibration.json', import.meta.url)), JSON.stringify(c).replace(/\],\[/g, '],\n[') + '\n')
for (const [k, v] of Object.entries(c.races)) console.log(k, 'steepness', v.steepness, v.seasons ? `favorite won ${v.favoriteWon}, top five ${v.topFive} of ${v.seasons}, average favorite ${v.averageFavorite}%` : 'untested')
