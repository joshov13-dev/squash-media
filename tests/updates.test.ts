import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { readPreferencesFile } from '../src/main/preferences'
import {
  assetName,
  ChecksumError,
  downloadVerified,
  findOwnAsset,
  GITHUB_RELEASES,
  parseSums,
  releaseBase,
  shouldOffer,
} from '../src/main/updateCore'
import { tempDir } from './helpers'

const sha = (b: Buffer | string): string => createHash('sha256').update(b).digest('hex')

describe('release files', () => {
  it('names match the build config for every copy that cannot update itself', () => {
    expect(assetName('portable', '0.6.0', 'x64')).toBe('SquashMedia-Portable-0.6.0-x64.exe')
    expect(assetName('mac', '0.6.0', 'arm64')).toBe('SquashMedia-0.6.0-mac-arm64.dmg')
    expect(assetName('mac', '0.6.0', 'x64')).toBe('SquashMedia-0.6.0-mac-x64.dmg')
    expect(assetName('deb', '0.6.0', 'x64')).toBe('SquashMedia-0.6.0-amd64.deb')
    expect(() => assetName('deb', '0.6.0/../../x', 'x64')).toThrow()
  })

  it('reads sha256sum output and finds this copy’s file and version', () => {
    const text = [
      `${'a'.repeat(64)}  SquashMedia-Setup-0.6.0-x64.exe`,
      `${'b'.repeat(64)}  SquashMedia-Portable-0.6.0-x64.exe`,
      `${'c'.repeat(64)} *SquashMedia-0.6.0-mac-arm64.dmg`,
      `${'d'.repeat(64)}  SquashMedia-0.6.0-mac-x64.dmg`,
      `${'e'.repeat(64)}  SquashMedia-0.6.0-amd64.deb`,
      `${'f'.repeat(64)}  ../evil.exe`,
      'not a line',
    ].join('\r\n')
    const sums = parseSums(text)
    expect(sums.has('../evil.exe')).toBe(false)
    expect(findOwnAsset(sums, 'portable', 'x64')).toEqual({ name: 'SquashMedia-Portable-0.6.0-x64.exe', version: '0.6.0', sha256: 'b'.repeat(64) })
    expect(findOwnAsset(sums, 'mac', 'arm64')?.sha256).toBe('c'.repeat(64))
    expect(findOwnAsset(sums, 'mac', 'x64')?.sha256).toBe('d'.repeat(64))
    expect(findOwnAsset(sums, 'deb', 'x64')?.version).toBe('0.6.0')
    expect(findOwnAsset(parseSums(`${'a'.repeat(64)}  SquashMedia-Setup-0.6.0-x64.exe`), 'portable', 'x64')).toBeNull()
  })
})

describe('skip this version', () => {
  it('stays quiet for a skipped version until a newer one or Check now', () => {
    expect(shouldOffer('0.6.0', '0.5.0', undefined, false)).toBe(true)
    expect(shouldOffer('0.6.0', '0.5.0', '0.6.0', false)).toBe(false)
    expect(shouldOffer('0.6.0', '0.5.0', '0.6.0', true)).toBe(true)
    expect(shouldOffer('0.6.1', '0.5.0', '0.6.0', false)).toBe(true)
    expect(shouldOffer('0.5.0', '0.5.0', undefined, true)).toBe(false)
  })

  it('keeps a valid skipped version in saved preferences and drops anything else', async () => {
    const dir = await tempDir()
    const file = join(dir, 'preferences.json')
    await writeFile(file, JSON.stringify({ skippedVersion: '0.6.0', videosAtOnce: 2 }))
    expect(readPreferencesFile(file).skippedVersion).toBe('0.6.0')
    await writeFile(file, JSON.stringify({ skippedVersion: '../../x' }))
    expect(readPreferencesFile(file).skippedVersion).toBeUndefined()
    // A file saved by 0.5.0 has no such field and still loads.
    await writeFile(file, JSON.stringify({ videosAtOnce: 2, checkForUpdates: true }))
    expect(readPreferencesFile(file).videosAtOnce).toBe(2)
  })
})

describe('test server setting', () => {
  it('only accepts a server on this computer', () => {
    expect(releaseBase(undefined)).toBe(GITHUB_RELEASES)
    expect(releaseBase('http://127.0.0.1:4555/releases/')).toBe('http://127.0.0.1:4555/releases')
    expect(releaseBase('http://localhost:80')).toBe('http://localhost:80')
    expect(releaseBase('https://evil.example/releases')).toBe(GITHUB_RELEASES)
    expect(releaseBase('http://127.0.0.1.evil.example/')).toBe(GITHUB_RELEASES)
    expect(releaseBase('file:///C:/x')).toBe(GITHUB_RELEASES)
  })
})

describe('checked download', () => {
  const body = Buffer.alloc(300_000, 7)
  let server: Server
  let url: string
  let stallHits = 0
  beforeAll(async () => {
    server = createServer((req, res) => {
      if (req.url === '/file') {
        res.writeHead(200, { 'content-length': body.length })
        res.end(body)
      } else if (req.url === '/stall') {
        stallHits++
        res.writeHead(200, { 'content-length': body.length })
        res.write(body.subarray(0, 1000))
        // never finishes
      } else {
        res.writeHead(404)
        res.end()
      }
    })
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  })
  afterAll(() => {
    server.closeAllConnections()
    server.close()
  })

  it('saves the file only when the checksum matches, with progress', async () => {
    const dir = await tempDir()
    const seen: number[] = []
    const dest = join(dir, 'SquashMedia-Portable-0.6.0-x64.exe')
    await downloadVerified({ url: `${url}/file`, dest, sha256: sha(body), fetch, onProgress: (p) => seen.push(p) })
    expect((await readFile(dest)).equals(body)).toBe(true)
    expect(seen.at(-1)).toBe(100)
    expect(await readdir(dir)).toEqual(['SquashMedia-Portable-0.6.0-x64.exe'])
  })

  it('deletes a download that does not match, leaving nothing behind', async () => {
    const dir = await tempDir()
    const dest = join(dir, 'x.exe')
    await expect(downloadVerified({ url: `${url}/file`, dest, sha256: 'a'.repeat(64), fetch })).rejects.toBeInstanceOf(ChecksumError)
    expect(await readdir(dir)).toEqual([])
  })

  it('gives up when the download stalls, and cleans up', async () => {
    const dir = await tempDir()
    const dest = join(dir, 'x.exe')
    await expect(downloadVerified({ url: `${url}/stall`, dest, sha256: sha(body), fetch, stallMs: 300 })).rejects.toThrow(/stopped/)
    expect(stallHits).toBe(1)
    expect(existsSync(dest) || existsSync(`${dest}.part`)).toBe(false)
  })

  it('rejects, without crashing, when the file cannot be written', async () => {
    const dir = await tempDir()
    // A file where the folder should be: the download cannot be saved.
    await writeFile(join(dir, 'blocked'), 'x')
    await expect(downloadVerified({ url: `${url}/file`, dest: join(dir, 'blocked', 'x.exe'), sha256: sha(body), fetch })).rejects.toThrow()
    // A missing folder is created.
    const dest = join(dir, 'new', 'x.exe')
    await downloadVerified({ url: `${url}/file`, dest, sha256: sha(body), fetch })
    expect(existsSync(dest)).toBe(true)
  })

  it('stops when cancelled, and a missing file is an error', async () => {
    const dir = await tempDir()
    const cancel = new AbortController()
    const p = downloadVerified({ url: `${url}/stall`, dest: join(dir, 'y.exe'), sha256: sha(body), fetch, signal: cancel.signal })
    setTimeout(() => cancel.abort(), 100)
    await expect(p).rejects.toBeDefined()
    expect(await readdir(dir)).toEqual([])
    await expect(downloadVerified({ url: `${url}/missing`, dest: join(dir, 'z.exe'), sha256: sha(body), fetch })).rejects.toThrow(/404/)
  })
})
