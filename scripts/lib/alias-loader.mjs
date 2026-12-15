// Node module hooks so plain `node` (v22.18+, built-in TypeScript type stripping) can import the
// site's TypeScript modules: resolves the "@/" path alias, extensionless imports and JSON.
// Used by the tests and the data-update scripts; no npm dependencies required.
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { dirname, resolve as resolvePath } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = resolvePath(dirname(fileURLToPath(import.meta.url)), '..', '..')

function withExtension(path) {
  if (existsSync(path) && !existsSync(path + '.ts')) return path
  for (const ext of ['.ts', '.tsx', '.mjs', '.js', '.json']) if (existsSync(path + ext)) return path + ext
  for (const ext of ['/index.ts', '/index.js']) if (existsSync(path + ext)) return path + ext
  return path
}

export async function resolve(specifier, context, next) {
  if (specifier.startsWith('@/')) {
    return { url: pathToFileURL(withExtension(resolvePath(ROOT, specifier.slice(2)))).href, shortCircuit: true }
  }
  if ((specifier.startsWith('./') || specifier.startsWith('../')) && context.parentURL?.startsWith('file:')) {
    const base = dirname(fileURLToPath(context.parentURL))
    const full = withExtension(resolvePath(base, specifier))
    if (existsSync(full)) return { url: pathToFileURL(full).href, shortCircuit: true }
  }
  return next(specifier, context)
}

export async function load(url, context, next) {
  // JSON imported without an import attribute (as the Next.js bundler allows).
  if (url.endsWith('.json')) {
    const text = await readFile(fileURLToPath(url), 'utf8')
    return { format: 'module', source: `export default ${text}`, shortCircuit: true }
  }
  return next(url, context)
}
