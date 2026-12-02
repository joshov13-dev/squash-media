// The parts of updating that do not need Electron: which file this copy
// wants, reading SHA256SUMS.txt, and downloading a file with a checksum check.
// Kept free of 'electron' imports so tests can run it against a local server.
import { createHash } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { mkdir, rename, rm } from 'node:fs/promises'
import { dirname } from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import type { ReadableStream as WebReadableStream } from 'node:stream/web'
import { compareVersions } from '@shared/versions'

export const OWNER = 'joshov13-dev'
export const REPO = 'squash-media'
export const GITHUB_RELEASES = `https://github.com/${OWNER}/${REPO}/releases`
/** Written by CI after every other file is attached, so its presence means the release is complete. */
export const SUMS_FILE = 'SHA256SUMS.txt'

/** Copies that cannot replace themselves, and the release file each one wants. */
export type ManualKind = 'portable' | 'mac' | 'deb'

const VERSION = /^\d+\.\d+\.\d+$/
export const isPlainVersion = (v: unknown): v is string => typeof v === 'string' && VERSION.test(v)

/** The release file name for a version. Mirrors artifactName in electron-builder.json5. */
export function assetName(kind: ManualKind, version: string, arch: string): string {
  if (!isPlainVersion(version)) throw new Error(`Not a version number: ${version}`)
  switch (kind) {
    case 'portable':
      return `SquashMedia-Portable-${version}-x64.exe`
    case 'mac':
      return `SquashMedia-${version}-mac-${arch === 'arm64' ? 'arm64' : 'x64'}.dmg`
    case 'deb':
      return `SquashMedia-${version}-amd64.deb`
  }
}

/** The same names as patterns, to find this copy's file in SHA256SUMS.txt and read its version. */
function assetPattern(kind: ManualKind, arch: string): RegExp {
  switch (kind) {
    case 'portable':
      return /^SquashMedia-Portable-(\d+\.\d+\.\d+)-x64\.exe$/
    case 'mac':
      return arch === 'arm64' ? /^SquashMedia-(\d+\.\d+\.\d+)-mac-arm64\.dmg$/ : /^SquashMedia-(\d+\.\d+\.\d+)-mac-x64\.dmg$/
    case 'deb':
      return /^SquashMedia-(\d+\.\d+\.\d+)-amd64\.deb$/
  }
}

/** Reads `sha256sum` output: "<64 hex>  <name>" or "<64 hex> *<name>" per line. */
export function parseSums(text: string): Map<string, string> {
  const sums = new Map<string, string>()
  for (const line of text.split(/\r?\n/)) {
    const m = /^([a-f0-9]{64}) [ *]([^/\\]+)$/i.exec(line.trim())
    if (m) sums.set(m[2], m[1].toLowerCase())
  }
  return sums
}

/** This copy's file in a release, if the release has one. */
export function findOwnAsset(sums: Map<string, string>, kind: ManualKind, arch: string): { name: string; version: string; sha256: string } | null {
  const pattern = assetPattern(kind, arch)
  for (const [name, sha256] of sums) {
    const m = pattern.exec(name)
    if (m && isPlainVersion(m[1])) return { name, version: m[1], sha256 }
  }
  return null
}

/**
 * Whether to tell the person about a version. A skipped version stays quiet
 * until they press Check now, and a newer one replaces the skip.
 */
export function shouldOffer(latest: string, current: string, skipped: string | undefined, manual: boolean): boolean {
  if (compareVersions(latest, current) <= 0) return false
  return manual || skipped !== latest
}

/**
 * Where releases are read from. Tests point it at a server on this computer;
 * anything else is ignored so the setting cannot send people somewhere else.
 */
export function releaseBase(override: string | undefined): string {
  if (!override) return GITHUB_RELEASES
  try {
    const u = new URL(override)
    if (u.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname)) return override.replace(/\/+$/, '')
  } catch {
    // fall through
  }
  return GITHUB_RELEASES
}

export class ChecksumError extends Error {
  constructor() {
    super('The download did not match its checksum, so it was deleted. Try again.')
    this.name = 'ChecksumError'
  }
}

export interface DownloadOptions {
  url: string
  dest: string
  sha256: string
  fetch: (url: string, init: { signal: AbortSignal }) => Promise<Response>
  signal?: AbortSignal
  onProgress?: (percent: number) => void
  /** Give up when no bytes arrive for this long. */
  stallMs?: number
}

/**
 * Download to "<dest>.part", hash while writing, and only rename to dest when
 * the SHA-256 matches. A mismatch, a stall or a cancel deletes the part file.
 */
export async function downloadVerified(o: DownloadOptions): Promise<string> {
  const part = `${o.dest}.part`
  const controller = new AbortController()
  const abort = (): void => controller.abort(o.signal?.reason)
  o.signal?.addEventListener('abort', abort, { once: true })
  let stall: NodeJS.Timeout | undefined
  const arm = (): void => {
    clearTimeout(stall)
    stall = setTimeout(() => controller.abort(new Error('ETIMEDOUT: the download stopped')), o.stallMs ?? 60_000)
  }
  try {
    arm()
    const res = await o.fetch(o.url, { signal: controller.signal })
    if (!res.ok || !res.body) throw new Error(`The download server answered ${res.status}`)
    const total = Number(res.headers.get('content-length')) || 0
    const hash = createHash('sha256')
    let got = 0
    let last = -1
    // Hash and count on the way through. pipeline() turns a write error (no
    // Downloads folder, a full disk) into a rejection instead of a crash, and
    // the abort signal ends it on a stall or cancel.
    const tap = new Transform({
      transform(chunk: Buffer, _enc, done) {
        arm()
        hash.update(chunk)
        got += chunk.length
        const pct = total ? Math.min(99, Math.floor((got / total) * 100)) : 0
        if (pct !== last) {
          last = pct
          o.onProgress?.(pct)
        }
        done(null, chunk)
      },
    })
    await mkdir(dirname(part), { recursive: true })
    await pipeline(Readable.fromWeb(res.body as WebReadableStream<Uint8Array>), tap, createWriteStream(part), { signal: controller.signal })
    if (hash.digest('hex') !== o.sha256.toLowerCase()) throw new ChecksumError()
    await rm(o.dest, { force: true })
    await rename(part, o.dest)
    o.onProgress?.(100)
    return o.dest
  } catch (e) {
    await rm(part, { force: true }).catch(() => undefined)
    throw controller.signal.aborted && !(e instanceof ChecksumError) ? (controller.signal.reason ?? e) : e
  } finally {
    clearTimeout(stall)
    o.signal?.removeEventListener('abort', abort)
  }
}
