// Crash and data-loss cases found in the Phase 2 audit. Each test failed
// before its fix.
import { existsSync } from 'node:fs'
import { mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_IMAGE_CONFIG, DEFAULT_OUTPUT, DEFAULT_PREFERENCES } from '@shared/presets'
import type { HardwareProfile, HistoryEntry, JobRequest, JobUpdate } from '@shared/types'
import { CalibrationStore } from '../src/main/services/etaCalculator'
import { HistoryStore } from '../src/main/services/history'
import { readImageInfo } from '../src/main/services/imageProcessor'
import { JobQueue } from '../src/main/services/jobQueue'
import { flushPreferences, readPreferencesFile, setPreferences, usePreferencesFile } from '../src/main/preferences'
import { tempDir } from './helpers'

// Lets a test make one particular rename fail, the way antivirus or a
// preview handler briefly locking a file does on Windows.
const renameFault = vi.hoisted(() => ({ when: null as null | ((from: string, to: string) => boolean) }))
vi.mock('node:fs/promises', async (importOriginal) => {
  const real = await importOriginal<typeof import('node:fs/promises')>()
  const rename = async (from: string, to: string): Promise<void> => {
    if (renameFault.when?.(String(from), String(to))) {
      throw Object.assign(new Error(`EPERM: operation not permitted, rename '${from}' -> '${to}'`), { code: 'EPERM' })
    }
    return real.rename(from, to)
  }
  return { ...real, rename, default: { ...real, rename } }
})

afterEach(() => {
  renameFault.when = null
})

const entry = (jobId: string, finishedAt = Date.now()): HistoryEntry => ({
  jobId,
  type: 'image',
  source: `C:\\in\\${jobId}.png`,
  output: `C:\\in\\${jobId}_compressed.png`,
  originalBytes: 100,
  outputBytes: 50,
  replaced: false,
  sourceMtimeMs: 0,
  finishedAt,
})

describe('History', () => {
  it('survives a failed save, keeps the change and saves it next time', async () => {
    const dir = await tempDir()
    const file = join(dir, 'history.json')
    // A folder where the file should be makes every write fail.
    await mkdir(file)
    const rejections: unknown[] = []
    const onRejection = (e: unknown): void => void rejections.push(e)
    process.on('unhandledRejection', onRejection)
    try {
      const store = new HistoryStore(file, { trash: async () => undefined })
      await store.record('run-1', 'app', 1, entry('a'))
      await new Promise((r) => setTimeout(r, 700))
      expect(rejections).toEqual([])
      await rm(file, { recursive: true })
      await store.flush()
      const saved = JSON.parse(await readFile(file, 'utf8')) as { runs: Array<{ entries: HistoryEntry[] }> }
      expect(saved.runs[0].entries.map((e) => e.jobId)).toEqual(['a'])
    } finally {
      process.off('unhandledRejection', onRejection)
    }
  })

  it('keeps every entry recorded while the file is first being read', async () => {
    const dir = await tempDir()
    const file = join(dir, 'history.json')
    const old = Array.from({ length: 300 }, (_, i) => ({ id: `old-${i}`, origin: 'app', startedAt: i, finishedAt: i, entries: [entry(`o${i}`, i)] }))
    await writeFile(file, JSON.stringify({ version: 1, runs: old }))
    const store = new HistoryStore(file, { trash: async () => undefined })
    await Promise.all(['a', 'b', 'c', 'd'].map((id) => store.record('run-new', 'app', Date.now(), entry(id))))
    await store.flush()
    const run = (await store.list(5)).find((r) => r.id === 'run-new')
    expect(run?.entries.map((e) => e.jobId).sort()).toEqual(['a', 'b', 'c', 'd'])
  })
})

describe('preferences file', () => {
  it('ends with the last change when many arrive at once, and leaves no temp files', async () => {
    const dir = await tempDir()
    const file = join(dir, 'preferences.json')
    usePreferencesFile(file)
    for (let i = 0; i < 30; i++) setPreferences({ videosAtOnce: (i % 4) + 1, photosAtOnce: i % 16 })
    await flushPreferences()
    expect(readPreferencesFile(file)).toMatchObject({ videosAtOnce: (29 % 4) + 1, photosAtOnce: 29 % 16 })
    expect((await readdir(dir)).filter((f) => f.endsWith('.tmp'))).toEqual([])
  })
})

const hardware = {
  cpuModel: 'Test CPU',
  physicalCores: 4,
  logicalCores: 8,
  baseClockGHz: 3,
  boostClockGHz: 4,
  totalMemoryGB: 16,
  gpus: [],
  availableGpuEncoders: [],
  encoderSupport: { h264: ['cpu'], hevc: ['cpu'], av1: ['cpu'], vp9: ['cpu'] },
  performanceScore: 1,
  imageConcurrency: 2,
  ffmpegVersion: 'test',
  ffmpegAvailable: true,
} as HardwareProfile

async function runReplace(src: string): Promise<{ update: JobUpdate; trashed: string[]; history: HistoryStore }> {
  const updates: JobUpdate[] = []
  const trashed: string[] = []
  const trash = async (p: string): Promise<void> => {
    trashed.push(p)
    await rm(p)
  }
  const history = new HistoryStore(null, { trash })
  const queue = new JobQueue({
    getHardware: async () => hardware,
    getPreferences: () => DEFAULT_PREFERENCES,
    calibration: new CalibrationStore(),
    emitUpdate: (u) => updates.push(u),
    emitStats: () => undefined,
    trash,
    history,
  })
  const job: JobRequest = {
    id: 'r1',
    filePath: src,
    type: 'image',
    sizeBytes: (await stat(src)).size,
    info: await readImageInfo(src),
    imageConfig: DEFAULT_IMAGE_CONFIG,
    output: { ...DEFAULT_OUTPUT, mode: 'overwrite' },
  }
  await queue.enqueue([job])
  const started = Date.now()
  for (;;) {
    const done = updates.find((u) => u.jobId === 'r1' && ['completed', 'failed', 'skipped', 'cancelled'].includes(u.status))
    if (done) return { update: done, trashed, history }
    if (Date.now() - started > 30_000) throw new Error('Timed out')
    await new Promise((r) => setTimeout(r, 25))
  }
}

describe('Replace mode', () => {
  it('leaves the original in place when the new file cannot be moved into its spot', async () => {
    const dir = await tempDir()
    const src = join(dir, 'holiday.png')
    await sharp({ create: { width: 300, height: 200, channels: 3, background: '#336699' } })
      .png({ compressionLevel: 0 })
      .toFile(src)
    const before = await readFile(src)
    // The new file's move onto the original's name fails.
    renameFault.when = (from, to) => to === src && from.endsWith('.tmp')
    const { update, trashed } = await runReplace(src)
    expect(update.status).toBe('failed')
    expect(await readFile(src)).toEqual(before)
    expect(trashed).toEqual([])
    expect((await readdir(dir)).sort()).toEqual(['holiday.png'])
  })

  it('puts the original back when it cannot be set aside, and changes nothing', async () => {
    const dir = await tempDir()
    const src = join(dir, 'locked.png')
    await sharp({ create: { width: 300, height: 200, channels: 3, background: '#993366' } })
      .png({ compressionLevel: 0 })
      .toFile(src)
    const before = await readFile(src)
    renameFault.when = (from) => from === src
    const { update } = await runReplace(src)
    expect(update.status).toBe('failed')
    expect(await readFile(src)).toEqual(before)
    expect((await readdir(dir)).sort()).toEqual(['locked.png'])
  })

  it('records where the original went in the bin, so Undo can find it', async () => {
    const dir = await tempDir()
    const src = join(dir, 'beach.png')
    await sharp({ create: { width: 300, height: 200, channels: 3, background: '#669933' } })
      .png({ compressionLevel: 0 })
      .toFile(src)
    const { update, trashed, history } = await runReplace(src)
    expect(update.status).toBe('completed')
    expect(update.outputPath).toBe(src)
    expect(trashed).toHaveLength(1)
    expect(existsSync(trashed[0])).toBe(false)
    const run = (await history.list(1))[0]
    expect(run.entries[0]).toMatchObject({ source: src, replaced: true, trashedAs: trashed[0] })
  })
})

// Make the defaults visible to the type checker so unused imports stay honest.
void DEFAULT_PREFERENCES

describe('cut-off photos', () => {
  it('fails a truncated JPEG instead of saving a half-grey copy', async () => {
    const dir = await tempDir()
    const whole = await sharp({ create: { width: 1200, height: 900, channels: 3, background: '#7a9' } })
      .composite([{ input: Buffer.from('<svg width="1200" height="900"><circle cx="600" cy="450" r="300" fill="#f80"/></svg>') }])
      .jpeg({ quality: 95 })
      .toBuffer()
    const cut = join(dir, 'cut.jpg')
    await writeFile(cut, whole.subarray(0, Math.floor(whole.length * 0.3)))
    const { compressImage } = await import('../src/main/services/imageProcessor')
    await expect(compressImage(cut, { ...DEFAULT_IMAGE_CONFIG, outputPath: join(dir, 'out.jpg') } as never)).rejects.toThrow()
  })
})
