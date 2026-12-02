import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { GOALS } from '@shared/presets'
import type { VideoInfo } from '@shared/types'
import { resolveOptions } from '../src/main/automation/options'
import { buildVideoArgs, computeVideoOutputSize, cpuEncoder, encodeVideo, probeVideo } from '../src/main/services/videoProcessor'
import { hasFfmpeg, makeTestVideo, tempDir } from './helpers'

const ffmpegAvailable = await hasFfmpeg()
const goal = GOALS.find((g) => g.id === 'goal-1080p')!

const sized = (width: number, height: number): VideoInfo => ({
  kind: 'video',
  container: 'mov',
  durationSeconds: 60,
  width,
  height,
  fps: 60,
  totalFrames: 3600,
  videoCodec: 'h264',
  pixelFormat: 'yuv420p',
  bitDepth: 8,
  bitrateKbps: 8000,
  audioCodec: 'aac',
  audioChannels: 2,
  audioBitrateKbps: 128,
  audioStreams: 1,
  subtitleStreams: 0,
})

describe('the Up to 1080p goal', () => {
  it('is found by its short names', () => {
    expect(resolveOptions({ goal: '1080p' }).goal.id).toBe('goal-1080p')
    expect(resolveOptions({ goal: '1080' }).goal.id).toBe('goal-1080p')
    expect(resolveOptions({ goal: 'Up to 1080p' }).goal.id).toBe('goal-1080p')
  })

  it('brings anything bigger down to 1080p on the short side and never upscales', () => {
    const size = (w: number, h: number) => computeVideoOutputSize(sized(w, h), goal.video.scale)
    // Landscape
    expect(size(3840, 2160)).toEqual({ width: 1920, height: 1080 })
    expect(size(2560, 1440)).toEqual({ width: 1920, height: 1080 })
    expect(size(1920, 1080)).toEqual({ width: 1920, height: 1080 })
    expect(size(1280, 720)).toEqual({ width: 1280, height: 720 })
    expect(size(854, 480)).toEqual({ width: 854, height: 480 })
    // Portrait (9:16)
    expect(size(1440, 2560)).toEqual({ width: 1080, height: 1920 })
    expect(size(1080, 1920)).toEqual({ width: 1080, height: 1920 })
    expect(size(720, 1280)).toEqual({ width: 720, height: 1280 })
    // Ultrawide
    expect(size(3440, 1440)).toEqual({ width: 2580, height: 1080 })
  })

  it('keeps the frame rate and audio, and makes Apple-friendly H.265', () => {
    const config = goal.video
    const args = buildVideoArgs({ input: 'in.mp4', output: 'out.mp4', info: sized(1280, 720), config, encoder: cpuEncoder(config), audio: 'copy' })
    expect(args).toContain('libx265')
    expect(args.join(' ')).toContain('-preset slow')
    expect(args.join(' ')).toContain('-crf 22')
    expect(args.join(' ')).toContain('-tag:v hvc1')
    expect(args.join(' ')).toContain('-c:a copy')
    // 720p input: no scaling and no fps filter at all.
    expect(args).not.toContain('-vf')
  })

  it.skipIf(!ffmpegAvailable)(
    'really encodes a 1440p portrait clip to 1080x1920',
    async () => {
      const dir = await tempDir()
      const src = join(dir, 'tall.mp4')
      await makeTestVideo(src, { seconds: 2, width: 1440, height: 2560, fps: 30, audio: true })
      const info = await probeVideo(src)
      const out = join(dir, 'tall-out.mp4')
      await encodeVideo({ input: src, output: out, info, config: { ...goal.video, preset: 'ultrafast' }, hardware: null })
      const result = await probeVideo(out)
      expect([result.width, result.height]).toEqual([1080, 1920])
      expect(result.videoCodec).toBe('hevc')
      expect(Math.round(result.fps)).toBe(30)
      expect(result.audioStreams).toBe(1)
    },
    60_000,
  )
})
