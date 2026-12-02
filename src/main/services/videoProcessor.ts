import { mkdtemp, rm, stat } from 'node:fs/promises'
import os from 'node:os'
import { join } from 'node:path'
import { CONTAINER_EXTENSIONS, ENCODER_LABELS, resolveAudioMode } from '@shared/codecs'
import type { HardwareProfile, VideoInfo, VideoJobConfig, VideoPreviewRequest, VideoPreviewResult } from '@shared/types'
import { getBinaryPaths } from '../binaries'
import { AbortError, runProcess, tailError } from '../utils/process'
import {
  firstPassSpeedRatio,
  outputFrameCount,
  predictVideoFps,
  VideoEtaTracker,
  type CalibrationStore,
  type VideoWorkload,
} from './etaCalculator'
import {
  audioKbpsFor,
  buildVideoArgs,
  computeOutputFps,
  computeTargetBitrate,
  computeVideoOutputSize,
  cpuEncoder,
  resolveEncoder,
  trimWindow,
  type ResolvedEncoder,
} from './video/args'
import { ProgressParser, type FfmpegProgress } from './video/progress'

// Probing, FFmpeg arguments and progress parsing live in ./video/; this file
// runs the encodes and builds previews. Everything is re-exported from here.
export * from './video/probe'
export * from './video/args'
export * from './video/progress'

// ---------------------------------------------------------------------------
// Encoding
// ---------------------------------------------------------------------------

export interface VideoProgressEvent {
  percent: number
  fps: number
  speed: number | null
  etaSeconds: number
  phase?: string
}

export interface EncodeVideoOptions {
  input: string
  output: string
  info: VideoInfo
  config: VideoJobConfig
  hardware: HardwareProfile | null
  calibration?: CalibrationStore
  signal?: AbortSignal
  onProgress?: (p: VideoProgressEvent) => void
  /** Decode on the graphics card when a graphics card encoder is used. */
  hwDecode?: boolean
  /** Run FFmpeg at below-normal priority. */
  lowPriority?: boolean
}

export interface EncodeVideoResult {
  bytes: number
  encoder: ResolvedEncoder
  notes: string[]
  /** Measured average encode fps, for calibration. */
  measuredFps: number
  predictedFps: number
}

const svtEnv = { ...process.env, SVT_LOG: '1' }

async function runFfmpeg(
  args: string[],
  opts: { cwd?: string; signal?: AbortSignal; onProgress?: (p: FfmpegProgress) => void; lowPriority?: boolean },
): Promise<void> {
  const { ffmpeg } = getBinaryPaths()
  const parser = new ProgressParser((p) => opts.onProgress?.(p))
  const { code, stderr } = await runProcess(ffmpeg, args, {
    cwd: opts.cwd,
    env: svtEnv,
    signal: opts.signal,
    priority: opts.lowPriority ? os.constants.priority.PRIORITY_BELOW_NORMAL : undefined,
    // FFmpeg reports progress twice a second, so two silent minutes means it has hung.
    stallMs: 120_000,
    onStdout: (chunk) => parser.push(chunk.toString('utf8')),
  })
  if (code !== 0) throw new Error(tailError(stderr))
}

export function planWorkload(info: VideoInfo, config: VideoJobConfig, encoder: ResolvedEncoder): VideoWorkload {
  const size = computeVideoOutputSize(info, config.scale)
  const bitrateMode = config.rateControl !== 'crf'
  return {
    info,
    codec: config.codec,
    mode: encoder.mode,
    preset: config.preset,
    outputWidth: size.width,
    outputHeight: size.height,
    outputFps: computeOutputFps(info, config.fpsLimit),
    durationSeconds: trimWindow(info, config).duration,
    passes: bitrateMode && config.twoPass && supportsTwoPass(encoder) ? 2 : 1,
  }
}

export function supportsTwoPass(encoder: ResolvedEncoder): boolean {
  return encoder.name === 'libx264' || encoder.name === 'libx265' || encoder.name === 'libvpx-vp9'
}

interface Attempt {
  encoder: ResolvedEncoder
  hwDecode: boolean
}

/**
 * Graphics card encodes can fail on driver quirks or unusual files. Rather
 * than fail the job (and stall a big batch), try again without GPU decoding,
 * then on the CPU.
 */
export function planAttempts(primary: ResolvedEncoder, config: VideoJobConfig, hwDecode: boolean): Attempt[] {
  if (primary.mode === 'cpu') return [{ encoder: primary, hwDecode: false }]
  const attempts: Attempt[] = []
  if (hwDecode) attempts.push({ encoder: primary, hwDecode: true })
  attempts.push({ encoder: primary, hwDecode: false })
  attempts.push({ encoder: cpuEncoder(config), hwDecode: false })
  return attempts
}

export async function encodeVideo(o: EncodeVideoOptions): Promise<EncodeVideoResult> {
  const primary = resolveEncoder(o.config, o.hardware)
  const attempts = planAttempts(primary, o.config, o.hwDecode ?? false)
  let lastError: unknown
  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i]
    try {
      const result = await encodeWith(o, attempt, i > 0 && attempt.encoder.mode === 'cpu' && primary.mode !== 'cpu')
      if (attempt.encoder.mode !== primary.mode) {
        result.notes.unshift(`The ${ENCODER_LABELS[primary.mode]} encoder failed, so the CPU was used`)
      }
      return result
    } catch (e) {
      if (e instanceof AbortError || o.signal?.aborted) throw e
      // Report why the last try failed: if the CPU retry ran out of disk space,
      // "update the graphics driver" from the first try would send people the wrong way.
      lastError = e
    }
  }
  throw lastError
}

async function encodeWith(o: EncodeVideoOptions, plan: Attempt, retryingOnCpu: boolean): Promise<EncodeVideoResult> {
  const { info, config } = o
  const { encoder } = plan
  const audio = resolveAudioMode(config.container, config.audioCodec, info.audioCodec)
  const notes: string[] = []
  if (encoder.note) notes.push(encoder.note)
  if (audio !== config.audioCodec && config.audioCodec !== 'none' && info.audioCodec) {
    notes.push(audio === 'none' ? 'No audio' : `Audio re-encoded as ${audio.toUpperCase()} for ${config.container.toUpperCase()}`)
  }

  const workload = planWorkload(info, config, encoder)
  const predictedFps = predictVideoFps(workload, o.hardware?.performanceScore ?? 1, o.calibration)
  const totalFrames = outputFrameCount(info, workload.outputFps, workload.durationSeconds)

  let bitrate: number | undefined
  if (config.rateControl === 'bitrate') bitrate = config.targetBitrateKbps
  if (config.rateControl === 'targetSize') {
    bitrate = computeTargetBitrate(workload.durationSeconds, config.targetMaxSizeBytes, audioKbpsFor(config, info, audio), audio === 'none' ? 0 : info.audioStreams)
    if (bitrate < 150) notes.push(`Very low bitrate (${bitrate} kbps). Try a smaller resolution`)
  }

  const workDir = await mkdtemp(join(os.tmpdir(), 'squashmedia-'))
  let frameSeconds = 0
  let framesDone = 0
  try {
    const maxAttempts = config.rateControl === 'targetSize' ? 3 : 1
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const tracker = new VideoEtaTracker(totalFrames, predictedFps, workload.passes, firstPassSpeedRatio(config.codec, encoder.mode))
      for (let pass = 1; pass <= workload.passes; pass++) {
        const passArg = workload.passes > 1 ? (pass as 1 | 2) : undefined
        const args = buildVideoArgs({
          input: o.input,
          output: pass === workload.passes ? o.output : null,
          info,
          config,
          encoder,
          audio,
          videoBitrateKbps: bitrate,
          pass: passArg,
          passLogFile: 'ffpass',
          hwDecode: plan.hwDecode,
        })
        const started = Date.now()
        tracker.startPass(pass, started)
        let lastFrame = 0
        const phaseParts: string[] = []
        if (retryingOnCpu) phaseParts.push('Retrying on the CPU')
        if (workload.passes > 1) phaseParts.push(`Pass ${pass} of ${workload.passes}`)
        if (attempt > 1) phaseParts.push(`Refit ${attempt - 1}`)
        await runFfmpeg(args, {
          cwd: workDir,
          signal: o.signal,
          lowPriority: o.lowPriority,
          onProgress: (p) => {
            const frame = p.outTimeSeconds !== null ? p.outTimeSeconds * workload.outputFps : (p.frame ?? 0)
            lastFrame = Math.max(lastFrame, frame)
            const snap = tracker.update(lastFrame)
            o.onProgress?.({
              percent: snap.percent,
              fps: p.fps && p.fps > 0 ? p.fps : snap.fps,
              speed: p.speed,
              etaSeconds: snap.etaSeconds,
              phase: phaseParts.join(' · ') || undefined,
            })
          },
        })
        if (pass === workload.passes) {
          frameSeconds += (Date.now() - started) / 1000
          framesDone += lastFrame
        }
      }

      const bytes = (await stat(o.output)).size
      if (config.rateControl !== 'targetSize' || bytes <= config.targetMaxSizeBytes || attempt === maxAttempts || !bitrate) {
        if (config.rateControl === 'targetSize' && bytes > config.targetMaxSizeBytes) notes.push('Still over the target size')
        if (attempt > 1) notes.push(`Re-encoded ${attempt - 1}× to fit the target`)
        return {
          bytes,
          encoder,
          notes,
          measuredFps: frameSeconds > 0 ? framesDone / frameSeconds : predictedFps,
          predictedFps,
        }
      }
      // Overshot: scale the bitrate down by the miss and go again.
      bitrate = Math.max(40, Math.floor(bitrate * (config.targetMaxSizeBytes / bytes) * 0.97))
    }
    throw new Error('Unreachable')
  } finally {
    await rm(workDir, { recursive: true, force: true }).catch(() => undefined)
  }
}

// ---------------------------------------------------------------------------
// Frames, thumbnails and preview clips
// ---------------------------------------------------------------------------

export async function extractFrame(
  filePath: string,
  atSeconds: number,
  opts: { width?: number; format?: 'png' | 'jpeg'; signal?: AbortSignal } = {},
): Promise<Buffer> {
  const { ffmpeg } = getBinaryPaths()
  const args = ['-hide_banner', '-nostdin', '-loglevel', 'error']
  if (atSeconds > 0) args.push('-ss', atSeconds.toFixed(3))
  args.push('-i', filePath, '-frames:v', '1', '-map', '0:v:0')
  if (opts.width) args.push('-vf', `scale=${opts.width}:-2`)
  if (opts.format === 'jpeg') args.push('-c:v', 'mjpeg', '-q:v', '5', '-f', 'image2pipe', '-')
  else args.push('-c:v', 'png', '-compression_level', '1', '-f', 'image2pipe', '-')
  const { code, stdout, stderr } = await runProcess(ffmpeg, args, { timeoutMs: 60_000, signal: opts.signal })
  if (code !== 0 || stdout.length === 0) throw new Error(tailError(stderr) || 'Could not read a frame')
  return stdout
}

export async function makeVideoThumbnail(filePath: string, info: VideoInfo): Promise<string> {
  const at = Math.min(10, info.durationSeconds * 0.1)
  const data = await extractFrame(filePath, at, { width: 640, format: 'jpeg' })
  return `data:image/jpeg;base64,${data.toString('base64')}`
}

function toUint8(buf: Buffer): Uint8Array {
  return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength)
}

/**
 * Encode a short clip from the middle of the video with the current settings,
 * then grab the same frame from source and clip for a side-by-side view.
 * The clip also gives a real measured encode speed and a size estimate.
 */
export async function generateVideoPreview(
  req: VideoPreviewRequest,
  hardware: HardwareProfile | null,
  signal?: AbortSignal,
): Promise<VideoPreviewResult> {
  const { info, config } = req
  const window = trimWindow(info, config)
  const length = window.duration
  const sampleSeconds = Math.min(4, length > 0 ? length : 4)
  const start = window.start + (length > sampleSeconds * 2 ? length * 0.4 : 0)
  let encoder = resolveEncoder(config, hardware)
  const audio = resolveAudioMode(config.container, config.audioCodec, info.audioCodec)
  const audioKbps = audioKbpsFor(config, info, audio)

  let bitrate: number | undefined
  if (config.rateControl === 'bitrate') bitrate = config.targetBitrateKbps
  if (config.rateControl === 'targetSize') {
    bitrate = computeTargetBitrate(length, config.targetMaxSizeBytes, audioKbps, audio === 'none' ? 0 : info.audioStreams)
  }
  let fallbackNote: string | undefined

  const workDir = await mkdtemp(join(os.tmpdir(), 'squashmedia-preview-'))
  const samplePath = join(workDir, `sample${CONTAINER_EXTENSIONS[config.container]}`)
  try {
    let firstAt = 0
    let firstFrame = 0
    let lastAt = 0
    let lastFrame = 0
    const outFps = computeOutputFps(info, config.fpsLimit)
    let began = Date.now()
    const sample = (): Promise<void> => {
      firstAt = firstFrame = lastAt = lastFrame = 0
      began = Date.now()
      const args = buildVideoArgs({
        input: req.filePath,
        output: samplePath,
        info,
        config,
        encoder,
        audio,
        videoBitrateKbps: bitrate,
        seekSeconds: start,
        durationSeconds: sampleSeconds,
      })
      return runFfmpeg(args, {
        cwd: workDir,
        signal,
        onProgress: (p) => {
          const frame = p.outTimeSeconds !== null ? p.outTimeSeconds * outFps : (p.frame ?? 0)
          const now = Date.now()
          if (!firstAt && frame > 0) {
            firstAt = now
            firstFrame = frame
          }
          lastAt = now
          lastFrame = frame
        },
      })
    }
    try {
      await sample()
    } catch (e) {
      // Same safety net as real jobs: a graphics card failure falls back to the CPU.
      if (encoder.mode === 'cpu' || signal?.aborted) throw e
      fallbackNote = `The ${ENCODER_LABELS[encoder.mode]} encoder failed, so the CPU was used`
      encoder = cpuEncoder(config)
      await sample()
    }
    const elapsed = (Date.now() - began) / 1000
    const steady = lastAt > firstAt && lastFrame > firstFrame ? (lastFrame - firstFrame) / ((lastAt - firstAt) / 1000) : 0
    const encodeFps = steady > 0 ? steady : (sampleSeconds * outFps) / Math.max(0.1, elapsed)

    const sampleBytes = (await stat(samplePath)).size
    const mid = sampleSeconds / 2
    const [before, after] = await Promise.all([
      extractFrame(req.filePath, start + mid, { signal }),
      extractFrame(samplePath, mid, { signal }),
    ])

    let estimatedBytes = Math.round((sampleBytes / sampleSeconds) * length)
    if (config.rateControl === 'targetSize') estimatedBytes = Math.min(estimatedBytes, config.targetMaxSizeBytes)
    if (config.rateControl === 'bitrate') estimatedBytes = Math.round(((bitrate! + audioKbps) * 1000 * length) / 8)

    const workload = planWorkload(info, config, encoder)
    const frames = outputFrameCount(info, workload.outputFps, workload.durationSeconds)
    let estimatedEncodeSeconds = frames / encodeFps
    if (workload.passes > 1) estimatedEncodeSeconds += estimatedEncodeSeconds / firstPassSpeedRatio(config.codec, encoder.mode)

    const size = computeVideoOutputSize(info, config.scale)
    return {
      before: toUint8(before),
      after: toUint8(after),
      mime: 'image/png',
      sampleSeconds,
      sampleBytes,
      estimatedBytes,
      encodeFps: Math.round(encodeFps * 10) / 10,
      estimatedEncodeSeconds,
      outputWidth: size.width,
      outputHeight: size.height,
      encoderUsed: encoder.name,
      note: fallbackNote ?? encoder.note,
    }
  } catch (e) {
    if (signal?.aborted) throw new AbortError()
    throw e
  } finally {
    await rm(workDir, { recursive: true, force: true }).catch(() => undefined)
  }
}
