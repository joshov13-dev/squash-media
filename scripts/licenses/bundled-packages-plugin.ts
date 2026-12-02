// Records which npm packages Rollup actually put into each build, so the
// third-party licence file covers exactly what ships (see
// scripts/third-party-licenses.mjs). Writes out/.licenses/<target>.json.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import type { Plugin } from 'vite'

/** The package folder a module id belongs to, or null for our own code. */
export function packageDirOf(id: string): string | null {
  const path = id.replace(/^\0/, '').split('?')[0].replace(/\\/g, '/')
  const at = path.lastIndexOf('/node_modules/')
  if (at < 0) return null
  const rest = path.slice(at + '/node_modules/'.length).split('/')
  const name = rest[0].startsWith('@') ? `${rest[0]}/${rest[1]}` : rest[0]
  return `${path.slice(0, at)}/node_modules/${name}`
}

/**
 * Package folders are saved relative to the project, so the manifest never
 * records where the project sits on the build machine (a user folder name).
 */
export function relativeToProject(dir: string, projectRoot: string): string {
  return relative(projectRoot, dir).split('\\').join('/')
}

export function bundledPackages(target: string, outRoot = resolve(__dirname, '../../out'), projectRoot = resolve(__dirname, '../..')): Plugin {
  return {
    name: 'squashmedia-bundled-packages',
    apply: 'build',
    generateBundle() {
      const dirs = new Set<string>()
      for (const id of this.getModuleIds()) {
        const info = this.getModuleInfo(id)
        // Only modules that made it into the output, not ones tree-shaken away entirely.
        if (info?.isIncluded === false) continue
        const dir = packageDirOf(id)
        if (dir) dirs.add(relativeToProject(dir, projectRoot))
      }
      const folder = join(outRoot, '.licenses')
      mkdirSync(folder, { recursive: true })
      writeFileSync(join(folder, `${target}.json`), JSON.stringify([...dirs].sort(), null, 2))
    },
  }
}
