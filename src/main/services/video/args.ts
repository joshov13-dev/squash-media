// How SquashMedia turns a video job into FFmpeg arguments: output size,
// encoder choice, quality and audio settings.
import { CODECS, ENCODER_LABELS, ENCODER_NAMES, pickEncoderMode, SCALE_HEIGHTS } from '@shared/codecs'
import type { AudioMode, EncoderMode, HardwareProfile, VideoContainer, VideoInfo, VideoJobConfig, VideoSpeedPreset } from '@shared/types'



// ---------------------------------------------------------------------------
// Planning
// ---------------------------------------------------------------------------

export const even = (n: number): number => Math.max(2, Math.round(n / 2) * 2)

/** Output size for a scale preset. The short side is capped; never upscales. */
export function computeVideoOutputSize(info: VideoInfo, scale: VideoJobConfig['scale']): { width: number; height: number } {
  const { width, height } = info
  if (scale !== 'original') {
    const cap = SCALE_HEIGHTS[scale]
    const short = Math.min(width, height)
    if (short > cap) {
      const factor = cap / short
      return { width: even(width * factor), height: even(height * factor) }
    }
  }
  return { width: even(width), height: even(height) }
}

export interface TrimWindow {
  start: number
  /** Seconds that will be encoded. Falls back to the full length. */
  duration: number
  trimmed: boolean
}

/** The part of the source a job encodes, clamped to the real duration. */
export function trimWindow(info: VideoInfo, config: Pick<VideoJobConfig, 'trimStart' | 'trimEnd'>): TrimWindow {
  const total = info.durationSeconds
  const start = Math.max(0, Math.min(config.trimStart ?? 0, total > 0 ? total : Number.POSITIVE_INFINITY))
  let end = config.trimEnd && config.trimEnd > 0 ? config.trimEnd : total
  if (total > 0) end = Math.min(end, total)
  const trimmed = start > 0.01 || (total > 0 && end < total - 0.01)
  const duration = end - start
  return { start, duration: trimmed && duration > 0 ? duration : total, trimmed: trimmed && duration > 0 }
}

export function computeOutputFps(info: VideoInfo, fpsLimit: number): number {
  if (fpsLimit > 0 && info.fps > fpsLimit + 0.01) return fpsLimit
  return info.fps
}

export interface ResolvedEncoder {
  mode: EncoderMode
  name: string
  note?: string
}

export function cpuEncoder(config: VideoJobConfig): ResolvedEncoder {
  return { mode: 'cpu', name: ENCODER_NAMES[config.codec].cpu! }
}

/**
 * The encoder a job will use. "auto" takes the first graphics card encoder
 * that passed the start-up test for this codec, otherwise the CPU. A named
 * encoder this PC cannot run also falls back to the CPU, with a note.
 */
export function resolveEncoder(config: VideoJobConfig, hw: Pick<HardwareProfile, 'encoderSupport'> | null): ResolvedEncoder {
  const supported = hw?.encoderSupport[config.codec] ?? ['cpu']
  const wanted = config.encoderMode
  if (wanted === 'auto') {
    const mode = pickEncoderMode('auto', config.codec, supported)
    return { mode, name: ENCODER_NAMES[config.codec][mode]! }
  }
  const name = ENCODER_NAMES[config.codec][wanted]
  if (name && (wanted === 'cpu' || supported.includes(wanted))) return { mode: wanted, name }
  return {
    ...cpuEncoder(config),
    note: `${ENCODER_LABELS[wanted]} is not available for ${CODECS[config.codec].label}, used the CPU`,
  }
}

/** Video bitrate (kbps) that lands the whole file under `targetBytes`. */
export function computeTargetBitrate(
  durationSeconds: number,
  targetBytes: number,
  audioKbps: number,
  audioStreams: number,
): number {
  if (durationSeconds <= 0) return 1000
  // Keep ~4% back for container overhead and encoder overshoot.
  const totalKbps = (targetBytes * 8 * 0.96) / 1000 / durationSeconds
  const videoKbps = totalKbps - audioKbps * Math.max(0, audioStreams)
  return Math.max(40, Math.floor(videoKbps))
}

export function audioKbpsFor(config: VideoJobConfig, info: VideoInfo, audio: AudioMode): number {
  if (audio === 'none') return 0
  if (audio === 'copy') return info.audioBitrateKbps ?? 192
  return config.audioBitrateKbps
}

// ---------------------------------------------------------------------------
// Argument building
// ---------------------------------------------------------------------------

export const X26X_PRESET: Record<VideoSpeedPreset, string> = { ultrafast: 'ultrafast', fast: 'fast', medium: 'medium', slow: 'slow' }
export const SVT_PRESET: Record<VideoSpeedPreset, string> = { ultrafast: '12', fast: '10', medium: '8', slow: '5' }
export const NVENC_PRESET: Record<VideoSpeedPreset, string> = { ultrafast: 'p1', fast: 'p3', medium: 'p5', slow: 'p7' }
export const QSV_PRESET: Record<VideoSpeedPreset, string> = { ultrafast: 'veryfast', fast: 'faster', medium: 'medium', slow: 'slower' }
export const AMF_QUALITY: Record<VideoSpeedPreset, string> = { ultrafast: 'speed', fast: 'speed', medium: 'balanced', slow: 'quality' }

export const MUXERS: Record<VideoContainer, string> = { mp4: 'mp4', mkv: 'matroska', webm: 'webm' }

/** Where phones and cameras put the GPS position in a video's metadata. */
export const LOCATION_TAGS = ['location', 'location-eng', 'com.apple.quicktime.location.ISO6709']

export interface BuildArgsInput {
  input: string
  /** Output file, or null for an analysis pass that discards output. */
  output: string | null
  info: VideoInfo
  config: VideoJobConfig
  encoder: ResolvedEncoder
  audio: AudioMode
  videoBitrateKbps?: number
  pass?: 1 | 2
  /** File name (relative to the working directory) for two-pass statistics. */
  passLogFile?: string
  seekSeconds?: number
  durationSeconds?: number
  /** Decode on the graphics card (-hwaccel auto). */
  hwDecode?: boolean
}

export function wantsTenBit(input: BuildArgsInput): boolean {
  if (input.info.bitDepth <= 8) return false
  if (input.config.codec === 'h264') return false
  if (input.config.codec === 'vp9' && input.encoder.mode !== 'cpu') return false
  return true
}

export function pixelFormat(input: BuildArgsInput): string {
  const ten = wantsTenBit(input)
  if (input.encoder.mode === 'cpu') return ten ? 'yuv420p10le' : 'yuv420p'
  return ten ? 'p010le' : 'nv12'
}

export function qualityArgs(input: BuildArgsInput): string[] {
  const { config, encoder, videoBitrateKbps: kbps, pass, passLogFile } = input
  const crf = Math.round(config.crf)
  const bitrateMode = kbps !== undefined
  const args: string[] = []

  switch (encoder.name) {
    case 'libx264': {
      args.push('-preset', X26X_PRESET[config.preset])
      if (bitrateMode) args.push('-b:v', `${kbps}k`)
      else args.push('-crf', String(crf))
      if (pass) args.push('-pass', String(pass), '-passlogfile', passLogFile ?? 'ffpass')
      break
    }
    case 'libx265': {
      args.push('-preset', X26X_PRESET[config.preset])
      const params = ['log-level=error']
      if (bitrateMode) args.push('-b:v', `${kbps}k`)
      else args.push('-crf', String(crf))
      // x265 splits its params on ':', so the stats file must be a plain relative name.
      if (pass) params.push(`pass=${pass}`, `stats=${passLogFile ?? 'x265'}.log`)
      args.push('-x265-params', params.join(':'))
      break
    }
    case 'libsvtav1': {
      args.push('-preset', SVT_PRESET[config.preset])
      if (bitrateMode) args.push('-b:v', `${kbps}k`)
      else args.push('-crf', String(Math.min(63, crf)))
      break
    }
    case 'libvpx-vp9': {
      if (config.preset === 'ultrafast') args.push('-deadline', 'realtime', '-cpu-used', '8')
      else args.push('-deadline', 'good', '-cpu-used', { fast: '4', medium: '2', slow: '1' }[config.preset])
      args.push('-row-mt', '1', '-tile-columns', '2')
      if (bitrateMode) args.push('-b:v', `${kbps}k`)
      else args.push('-crf', String(Math.min(63, crf)), '-b:v', '0')
      if (pass) args.push('-pass', String(pass), '-passlogfile', passLogFile ?? 'ffpass')
      break
    }
    default: {
      if (encoder.mode === 'nvenc') {
        args.push('-preset', NVENC_PRESET[config.preset], '-tune', 'hq', '-rc', 'vbr')
        if (bitrateMode) {
          args.push('-multipass', 'fullres', '-b:v', `${kbps}k`, '-maxrate', `${Math.round(kbps! * 1.3)}k`, '-bufsize', `${kbps! * 2}k`)
        } else {
          args.push('-cq', String(crf), '-b:v', '0')
        }
      } else if (encoder.mode === 'qsv') {
        args.push('-preset', QSV_PRESET[config.preset])
        if (bitrateMode) {
          args.push('-b:v', `${kbps}k`, '-maxrate', `${Math.round(kbps! * 1.5)}k`, '-bufsize', `${kbps! * 2}k`)
        } else {
          // QSV's ICQ scale is 1-51 for every codec.
          const scaled = CODECS[config.codec].crfMax > 51 ? Math.round((crf * 51) / 63) : crf
          args.push('-global_quality', String(Math.max(1, scaled)))
        }
      } else if (encoder.mode === 'videotoolbox') {
        if (bitrateMode) {
          args.push('-b:v', `${kbps}k`, '-maxrate', `${Math.round(kbps! * 1.5)}k`, '-bufsize', `${kbps! * 2}k`)
        } else {
          // Constant quality runs 1-100 (higher is better). Map the CRF so
          // each codec's sweet spot lands around 55-65.
          const spec = CODECS[config.codec]
          const q = Math.round(100 - ((crf - spec.crfMin) / (spec.crfMax - spec.crfMin)) * 100 * 1.1)
          args.push('-q:v', String(Math.max(1, Math.min(100, q))))
        }
        // Fall back to Apple's software encoder instead of failing on odd sizes.
        args.push('-allow_sw', '1')
      } else if (encoder.mode === 'amf') {
        args.push('-quality', AMF_QUALITY[config.preset])
        if (bitrateMode) {
          args.push('-rc', 'vbr_peak', '-b:v', `${kbps}k`, '-maxrate', `${Math.round(kbps! * 1.5)}k`, '-bufsize', `${kbps! * 2}k`)
        } else {
          // AV1 on AMF uses a 0-255 QP scale.
          const qp = config.codec === 'av1' ? Math.min(255, crf * 4) : crf
          args.push('-rc', 'cqp', '-qp_i', String(qp), '-qp_p', String(qp))
          if (config.codec === 'h264') args.push('-qp_b', String(qp))
        }
      }
    }
  }
  return args
}

export function audioArgs(input: BuildArgsInput): string[] {
  const { audio, config, info } = input
  if (audio === 'none' || input.pass === 1) return ['-an']
  if (audio === 'copy') return ['-c:a', 'copy']
  const args = audio === 'aac' ? ['-c:a', 'aac'] : ['-c:a', 'libopus']
  args.push('-b:a', `${config.audioBitrateKbps}k`)
  if (config.downmixStereo && (info.audioChannels ?? 2) > 2) {
    args.push('-ac', '2')
  } else if (audio === 'opus' && (info.audioChannels ?? 2) > 2) {
    // libopus rejects some surround layouts (e.g. 5.1(side)); normalise them.
    args.push('-mapping_family', '1', '-af', 'aformat=channel_layouts=7.1|5.1|stereo')
  }
  return args
}

export function buildVideoArgs(input: BuildArgsInput): string[] {
  const { info, config, encoder } = input
  const args = ['-hide_banner', '-nostdin', '-y', '-loglevel', 'error']
  // Preview clips pass an explicit window; jobs use the file's trim.
  const trim = trimWindow(info, config)
  const seek = input.seekSeconds ?? (trim.trimmed ? trim.start : 0)
  const length = input.durationSeconds ?? (trim.trimmed ? trim.duration : 0)
  if (input.hwDecode) args.push('-hwaccel', 'auto')
  if (seek > 0) args.push('-ss', seek.toFixed(3))
  args.push('-i', input.input)
  if (length > 0) args.push('-t', length.toFixed(3))

  const analysis = input.pass === 1
  const keepSubs = !analysis && config.container === 'mkv' && info.container === 'matroska' && info.subtitleStreams > 0
  args.push('-map', '0:v:0')
  if (!analysis && input.audio !== 'none') args.push('-map', '0:a?')
  if (keepSubs) args.push('-map', '0:s?', '-map', '0:t?', '-c:s', 'copy', '-c:t', 'copy')
  if (!analysis) args.push('-map_metadata', '0', '-map_chapters', '0')
  // Dates and titles are kept, but where the video was filmed is private.
  // An empty value removes the tag; these are the names phones use.
  if (!analysis && !config.keepLocation) {
    for (const tag of LOCATION_TAGS) args.push('-metadata', `${tag}=`)
  }
  // -map_metadata should carry this across on its own, but re-asserting it
  // explicitly means the recording date survives even on a muxer that does
  // not otherwise round-trip it. Phones store it on the video stream itself,
  // not just the container, so it is set in both places.
  if (!analysis && info.creationTime) {
    args.push('-metadata', `creation_time=${info.creationTime}`, '-metadata:s:v:0', `creation_time=${info.creationTime}`)
  }

  // Filters: drop frames first, then scale fewer of them.
  const filters: string[] = []
  const outFps = computeOutputFps(info, config.fpsLimit)
  if (outFps < info.fps) filters.push(`fps=${outFps}`)
  const size = computeVideoOutputSize(info, config.scale)
  if (size.width !== info.width || size.height !== info.height) {
    filters.push(`scale=${size.width}:${size.height}:flags=lanczos`)
  }
  if (filters.length) args.push('-vf', filters.join(','))

  args.push('-c:v', encoder.name, ...qualityArgs(input), '-pix_fmt', pixelFormat(input))
  if (config.codec === 'hevc' && config.container === 'mp4') args.push('-tag:v', 'hvc1')
  args.push(...audioArgs(input))

  args.push('-progress', 'pipe:1', '-nostats')
  if (analysis || !input.output) {
    args.push('-f', 'null', '-')
  } else {
    // +use_metadata_tags: some FFmpeg builds otherwise drop creation_time
    // from MP4 output, since it isn't one of the handful of tags the mov
    // muxer writes by default.
    if (config.container === 'mp4') args.push('-movflags', '+faststart+use_metadata_tags')
    args.push('-f', MUXERS[config.container], input.output)
  }
  return args
}
