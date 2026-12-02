import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

export interface BinaryPaths {
  ffmpeg: string
  ffprobe: string
  /** True when the binaries were found on disk rather than assumed to be on PATH. */
  bundled: boolean
}

const exe = process.platform === 'win32' ? '.exe' : ''

function platformDir(): string {
  if (process.platform === 'win32') return 'win'
  if (process.platform === 'darwin') return process.arch === 'arm64' ? 'mac-arm64' : 'mac-x64'
  return 'linux'
}

let cached: BinaryPaths | null = null

/** True inside an installed copy, for the app and for the CLI it runs as plain Node. */
function isPackagedApp(): boolean {
  // Electron's resources path is inside node_modules/electron when run from source.
  return Boolean(process.resourcesPath) && !/[\\/]node_modules[\\/]electron[\\/]/.test(process.resourcesPath)
}

/**
 * Find ffmpeg/ffprobe. Order:
 * 1. SQUASHMEDIA_FFMPEG_DIR environment variable
 * 2. `resources/bin` inside the packaged app
 * 3. `binaries/<platform>` in the project (development)
 * 4. whatever is on PATH
 */
export function getBinaryPaths(): BinaryPaths {
  if (cached) return cached
  const candidates: string[] = []
  if (process.env.SQUASHMEDIA_FFMPEG_DIR) candidates.push(process.env.SQUASHMEDIA_FFMPEG_DIR)
  if (process.resourcesPath) candidates.push(join(process.resourcesPath, 'bin'))
  candidates.push(resolve(__dirname, '../../binaries', platformDir()))
  // The current folder only when running from source: an installed copy must
  // never run an ffmpeg.exe from whatever folder the command was typed in.
  if (!isPackagedApp()) candidates.push(resolve(process.cwd(), 'binaries', platformDir()))

  for (const dir of candidates) {
    const ffmpeg = join(dir, `ffmpeg${exe}`)
    const ffprobe = join(dir, `ffprobe${exe}`)
    if (existsSync(ffmpeg) && existsSync(ffprobe)) {
      cached = { ffmpeg, ffprobe, bundled: true }
      return cached
    }
  }
  cached = { ffmpeg: `ffmpeg${exe}`, ffprobe: `ffprobe${exe}`, bundled: false }
  return cached
}
