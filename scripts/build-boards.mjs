// Writes the short list of Record Books that site search uses, so the browser does not load the record files.
import { writeFileSync } from 'node:fs'
import { allBoards } from '../lib/records/books.ts'
const l = allBoards().map((b) => [b.id, b.title, b.group])
writeFileSync(new URL('../data/records/boards.json', import.meta.url), '[\n' + l.map((x) => JSON.stringify(x)).join(',\n') + '\n]\n')
console.log(`${l.length} record books.`)
