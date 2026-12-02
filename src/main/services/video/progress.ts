// Parsing the progress FFmpeg reports on stdout (-progress pipe:1).

// ---------------------------------------------------------------------------
// Progress parsing
// ---------------------------------------------------------------------------

export interface FfmpegProgress {
  frame: number | null
  fps: number | null
  outTimeSeconds: number | null
  speed: number | null
  totalSizeBytes: number | null
  done: boolean
}

/** Parses `-progress pipe:1` output. Feed it chunks; it emits once per block. */
export class ProgressParser {
  private buffer = ''
  private current: Record<string, string> = {}

  constructor(private readonly onProgress: (p: FfmpegProgress) => void) {}

  push(chunk: string): void {
    this.buffer += chunk
    for (let newline = this.buffer.indexOf('\n'); newline >= 0; newline = this.buffer.indexOf('\n')) {
      const line = this.buffer.slice(0, newline).trim()
      this.buffer = this.buffer.slice(newline + 1)
      const eq = line.indexOf('=')
      if (eq <= 0) continue
      const key = line.slice(0, eq)
      const value = line.slice(eq + 1)
      this.current[key] = value
      if (key === 'progress') {
        this.onProgress(this.snapshot(value === 'end'))
        this.current = {}
      }
    }
  }

  private snapshot(done: boolean): FfmpegProgress {
    const c = this.current
    const f = (k: string): number | null => {
      const n = Number.parseFloat(c[k] ?? '')
      return Number.isFinite(n) ? n : null
    }
    const us = f('out_time_us') ?? f('out_time_ms')
    return {
      frame: f('frame'),
      fps: f('fps'),
      outTimeSeconds: us !== null && us >= 0 ? us / 1e6 : null,
      speed: c.speed ? Number.parseFloat(c.speed) || null : null,
      totalSizeBytes: f('total_size'),
      done,
    }
  }
}
