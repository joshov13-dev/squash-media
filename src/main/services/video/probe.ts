// Reading a video's details with ffprobe.
import type { VideoInfo } from '@shared/types'
import { getBinaryPaths } from '../../binaries'
import { runProcess, tailError } from '../../utils/process'


// ---------------------------------------------------------------------------
// Probing
// ---------------------------------------------------------------------------

export interface ProbeStream {
  codec_type?: string
  codec_name?: string
  width?: number
  height?: number
  pix_fmt?: string
  r_frame_rate?: string
  avg_frame_rate?: string
  nb_frames?: string
  duration?: string
  bit_rate?: string
  bits_per_raw_sample?: string
  channels?: number
  tags?: Record<string, string>
  side_data_list?: Array<{ rotation?: number }>
  disposition?: { attached_pic?: number }
}

export interface ProbeJson {
  streams?: ProbeStream[]
  format?: { format_name?: string; duration?: string; bit_rate?: string; tags?: Record<string, string> }
}

export function parseRate(rate: string | undefined): number {
  if (!rate) return 0
  const [n, d] = rate.split('/').map(Number)
  if (!d) return Number.isFinite(n) ? n : 0
  return n / d
}

export function num(value: string | number | undefined): number | null {
  const n = typeof value === 'number' ? value : Number.parseFloat(value ?? '')
  return Number.isFinite(n) ? n : null
}

export function parseProbe(json: ProbeJson): VideoInfo {
  const streams = json.streams ?? []
  const video = streams.find((s) => s.codec_type === 'video' && !s.disposition?.attached_pic)
  if (!video || !video.width || !video.height) throw new Error('No video stream found')
  const audio = streams.filter((s) => s.codec_type === 'audio')
  const subs = streams.filter((s) => s.codec_type === 'subtitle')

  const avg = parseRate(video.avg_frame_rate)
  const fps = avg > 0 && avg < 1000 ? avg : parseRate(video.r_frame_rate) || 30
  const duration = num(json.format?.duration) ?? num(video.duration) ?? 0
  const nbFrames = num(video.nb_frames)
  const totalFrames = nbFrames && nbFrames > 0 ? nbFrames : Math.max(1, Math.round(duration * fps))

  const pix = video.pix_fmt ?? 'yuv420p'
  const depthMatch = pix.match(/p(10|12|16)/)
  const bitDepth = depthMatch ? Number(depthMatch[1]) : num(video.bits_per_raw_sample) ?? 8

  // Phones store portrait video as landscape plus a rotation flag.
  const rotation = video.side_data_list?.find((d) => typeof d.rotation === 'number')?.rotation ?? num(video.tags?.rotate) ?? 0
  const sideways = Math.abs(rotation) % 180 === 90
  const bitrate = num(json.format?.bit_rate)
  const audioBitrate = num(audio[0]?.bit_rate)
  // FFmpeg's demuxer exposes this specially; some muxers only write it back
  // when it is set explicitly, rather than through -map_metadata alone.
  const creationTime = json.format?.tags?.creation_time ?? video.tags?.creation_time

  return {
    kind: 'video',
    container: (json.format?.format_name ?? 'unknown').split(',')[0],
    durationSeconds: duration,
    width: sideways ? video.height : video.width,
    height: sideways ? video.width : video.height,
    fps: Math.round(fps * 1000) / 1000,
    totalFrames,
    videoCodec: video.codec_name ?? 'unknown',
    pixelFormat: pix,
    bitDepth,
    bitrateKbps: bitrate ? Math.round(bitrate / 1000) : null,
    audioCodec: audio[0]?.codec_name ?? null,
    audioChannels: audio[0]?.channels ?? null,
    audioBitrateKbps: audioBitrate ? Math.round(audioBitrate / 1000) : null,
    audioStreams: audio.length,
    subtitleStreams: subs.length,
    creationTime: creationTime || undefined,
  }
}

export async function probeVideo(filePath: string): Promise<VideoInfo> {
  const { ffprobe } = getBinaryPaths()
  const { code, stdout, stderr } = await runProcess(
    ffprobe,
    ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', filePath],
    { timeoutMs: 30_000 },
  )
  if (code !== 0) throw new Error(tailError(stderr) || 'ffprobe failed')
  return parseProbe(JSON.parse(stdout.toString('utf8')) as ProbeJson)
}
