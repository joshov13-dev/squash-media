import { describe, expect, it } from 'vitest'
import { packageDirOf, relativeToProject } from '../scripts/licenses/bundled-packages-plugin'
import { spdxAllowed } from '../scripts/third-party-licenses.mjs'

describe('third-party licence check', () => {
  it('accepts plain allowed licences and rejects others', () => {
    expect(spdxAllowed('MIT')).toBe(true)
    expect(spdxAllowed('Apache-2.0')).toBe(true)
    expect(spdxAllowed('GPL-3.0-only')).toBe(false)
    expect(spdxAllowed('SSPL-1.0')).toBe(false)
    expect(spdxAllowed('')).toBe(false)
  })

  it('needs one allowed side of OR and every part of AND', () => {
    expect(spdxAllowed('(MIT OR GPL-3.0-only)')).toBe(true)
    expect(spdxAllowed('GPL-3.0-only OR SSPL-1.0')).toBe(false)
    expect(spdxAllowed('Apache-2.0 AND LGPL-3.0-or-later')).toBe(true)
    expect(spdxAllowed('MIT AND GPL-3.0-only')).toBe(false)
    expect(spdxAllowed('(MIT AND (BSD-3-Clause OR GPL-2.0-only))')).toBe(true)
  })

  it('treats a trailing + as "or later"', () => {
    expect(spdxAllowed('LGPL-3.0+')).toBe(true)
  })
})

describe('bundled package detection', () => {
  it('finds the package folder for a module id', () => {
    expect(packageDirOf('C:\\app\\node_modules\\react\\cjs\\react.js')).toBe('C:/app/node_modules/react')
    expect(packageDirOf('/app/node_modules/@radix-ui/react-dialog/dist/index.mjs?commonjs')).toBe('/app/node_modules/@radix-ui/react-dialog')
    expect(packageDirOf('/app/node_modules/a/node_modules/b/index.js')).toBe('/app/node_modules/a/node_modules/b')
    expect(packageDirOf('\0/app/node_modules/zustand/esm/index.mjs')).toBe('/app/node_modules/zustand')
  })

  it('ignores our own code', () => {
    expect(packageDirOf('/app/src/renderer/src/App.tsx')).toBeNull()
    // Saved without the build machine's folder (which can contain a user name).
    expect(relativeToProject('/home/someone/app/node_modules/react', '/home/someone/app')).toBe('node_modules/react')
  })
})
