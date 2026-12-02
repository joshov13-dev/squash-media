// Writes out/licenses/THIRD_PARTY_LICENSES.txt: the licence of every
// third-party package that ships inside SquashMedia. Runs after
// `electron-vite build` (see the "build" script in package.json).
//
// What ships:
//   - packages Rollup bundled into out/ (recorded per build by
//     scripts/licenses/bundled-packages-plugin.ts in out/.licenses/*.json)
//   - the production node_modules tree that electron-builder copies in
//   - the libraries inside sharp's prebuilt libvips
//
// The build fails if a package has no licence field or a licence outside
// ALLOWED. A package with a licence field but no licence file only warns,
// and gets the standard text for that licence where one is on file.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = resolve(import.meta.dirname, '..')
const outFile = join(root, 'out', 'licenses', 'THIRD_PARTY_LICENSES.txt')
const LICENCE_TEXTS = { 'Apache-2.0': 'Apache-2.0.txt', 'LGPL-3.0-or-later': 'LGPL-3.0.txt', 'GPL-3.0': 'GPL-3.0.txt' }

export const ALLOWED = new Set([
  'MIT',
  'ISC',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'Apache-2.0',
  'BlueOak-1.0.0',
  'Python-2.0',
  '0BSD',
  'CC0-1.0',
  'Unlicense',
  'LGPL-3.0-or-later',
  // Fonts bundled into the interface (Barlow Condensed).
  'OFL-1.1',
])

/** Is an SPDX expression acceptable? OR needs one allowed side, AND needs all. */
export function spdxAllowed(expression, allowed = ALLOWED) {
  const tokens = expression.replace(/\(/g, ' ( ').replace(/\)/g, ' ) ').trim().split(/\s+/)
  let i = 0
  const primary = () => {
    const t = tokens[i++]
    if (t === '(') {
      const v = or()
      i++ // ')'
      return v
    }
    let id = t
    if (tokens[i] === 'WITH') i += 2 // exceptions only ever widen permission
    id = id.replace(/\+$/, '')
    return allowed.has(id) || allowed.has(`${id}-or-later`)
  }
  const and = () => {
    let v = primary()
    while (tokens[i] === 'AND') {
      i++
      v = primary() && v
    }
    return v
  }
  const or = () => {
    let v = and()
    while (tokens[i] === 'OR') {
      i++
      v = and() || v
    }
    return v
  }
  if (!expression.trim()) return false
  return or()
}

function licenceOf(pkg) {
  if (typeof pkg.license === 'string') return pkg.license
  if (pkg.license?.type) return pkg.license.type
  if (Array.isArray(pkg.licenses) && pkg.licenses.length) return pkg.licenses.map((l) => l.type ?? l).join(' OR ')
  return ''
}

function licenceFiles(dir) {
  return readdirSync(dir)
    .filter((f) => /^(licen[cs]e|copying|notice|copyright)(\b|[._-]|$)/i.test(f))
    .sort()
    .map((f) => readFileSync(join(dir, f), 'utf8').trim())
}

/** Where Node would find package `name` when required from inside `fromDir`. */
function resolvePackage(fromDir, name) {
  let dir = fromDir
  for (;;) {
    const candidate = join(dir, 'node_modules', name)
    if (existsSync(join(candidate, 'package.json'))) return candidate
    const parent = dirname(dir)
    if (parent === dir) return null
    dir = parent
  }
}

/** The production dependency tree electron-builder copies into the app. */
function productionDirs() {
  const dirs = new Set()
  const visit = (dir) => {
    if (dirs.has(dir)) return
    dirs.add(dir)
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
    // Optional dependencies only ship when npm installed them for this platform (sharp's @img/* binaries).
    for (const name of Object.keys({ ...pkg.dependencies, ...pkg.optionalDependencies })) {
      const found = resolvePackage(dir, name)
      if (found) visit(found)
    }
  }
  const app = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  for (const name of Object.keys(app.dependencies ?? {})) {
    const found = resolvePackage(root, name)
    if (!found) throw new Error(`Production dependency ${name} is not installed. Run npm ci first.`)
    visit(found)
  }
  return dirs
}

function bundledDirs() {
  const folder = join(root, 'out', '.licenses')
  if (!existsSync(folder)) throw new Error('out/.licenses is missing. Run `electron-vite build` first.')
  const dirs = new Set()
  for (const f of readdirSync(folder)) for (const d of JSON.parse(readFileSync(join(folder, f), 'utf8'))) dirs.add(resolve(root, d))
  return dirs
}

export function collect() {
  const packages = new Map()
  const problems = []
  const warnings = []
  for (const dir of new Set([...bundledDirs(), ...productionDirs()].map((d) => resolve(d)))) {
    const pkgFile = join(dir, 'package.json')
    if (!existsSync(pkgFile)) continue
    const pkg = JSON.parse(readFileSync(pkgFile, 'utf8'))
    const key = `${pkg.name}@${pkg.version}`
    if (packages.has(key)) continue
    const licence = licenceOf(pkg)
    let texts = licenceFiles(dir)
    if (!licence) problems.push(`${key} has no licence field`)
    else if (!spdxAllowed(licence)) problems.push(`${key} is licensed ${licence}, which is not on the allowed list`)
    if (!texts.length) {
      warnings.push(`${key} ships no licence file; using the standard ${licence || 'licence'} text`)
      const standard = LICENCE_TEXTS[licence]
      texts = standard ? [readFileSync(join(root, 'build', 'licenses', standard), 'utf8').trim()] : [standardNotice(pkg, licence)]
    }
    packages.set(key, { name: pkg.name, version: pkg.version, licence, homepage: pkg.homepage ?? pkg.repository?.url ?? pkg.repository, texts })
  }
  return { packages: [...packages.values()].sort((a, b) => a.name.localeCompare(b.name)), problems, warnings }
}

function standardNotice(pkg, licence) {
  const author = typeof pkg.author === 'string' ? pkg.author : pkg.author?.name
  return `${pkg.name} is licensed under the ${licence} licence${author ? ` by ${author}` : ''}. The package does not include a licence file; see https://spdx.org/licenses/${licence}.html for the licence text.`
}

function render({ packages }) {
  const rule = '='.repeat(78)
  const out = [
    'SquashMedia: third-party licences',
    rule,
    '',
    'SquashMedia is MIT licensed. It includes the third-party software listed below, each under its own licence.',
    'FFmpeg, which SquashMedia runs as a separate program, has its own files in the bin folder:',
    'FFMPEG-LICENSE.txt (GNU GPL version 3) and FFMPEG-SOURCE.txt (exact version, source code and written offer).',
    'Electron, Chromium and Node.js notices are in LICENSE and LICENSES.chromium.html next to the SquashMedia program.',
    '',
    `${packages.length} packages:`,
    ...packages.map((p) => `  - ${p.name} ${p.version} (${p.licence})`),
    '',
  ]
  for (const p of packages) {
    out.push(rule, `${p.name} ${p.version}`, `Licence: ${p.licence}`)
    if (p.homepage) out.push(`Source: ${String(p.homepage).replace(/^git\+/, '')}`)
    out.push('', ...p.texts.flatMap((t) => [t, '']))
  }
  out.push(
    rule,
    'Libraries inside libvips (bundled with sharp)',
    '',
    readFileSync(join(root, 'build', 'licenses', 'libvips-THIRD-PARTY-NOTICES.md'), 'utf8').trim(),
    '',
    rule,
    'GNU Lesser General Public License, version 3 (libvips and the LGPL libraries above)',
    '',
    readFileSync(join(root, 'build', 'licenses', 'LGPL-3.0.txt'), 'utf8').trim(),
    '',
  )
  return out.join('\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = collect()
  for (const w of result.warnings) console.warn(`warning: ${w}`)
  if (result.problems.length) {
    console.error('Third-party licence check failed:')
    for (const p of result.problems) console.error(`  - ${p}`)
    process.exit(1)
  }
  mkdirSync(join(root, 'out', 'licenses'), { recursive: true })
  writeFileSync(outFile, render(result))
  console.log(`Wrote ${outFile} (${result.packages.length} packages)`)
}
