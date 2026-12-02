import { CODECS, IMAGE_FORMAT_LABELS, pickEncoderMode, resolveImageFormat } from '@shared/codecs'
import { formatBytes, formatDuration, formatTimecode } from '@shared/format'
import type { HardwareProfile, ImageInfo, ImageJobConfig, MediaJob, VideoInfo, VideoJobConfig } from '@shared/types'

const FORMAT_NAMES: Record<string, string> = {
  jpeg: 'JPEG',
  png: 'PNG',
  webp: 'WebP',
  avif: 'AVIF',
  tiff: 'TIFF',
  bmp: 'BMP',
  heic: 'HEIC',
}

export const formatName = (f: string): string => FORMAT_NAMES[f] ?? f.toUpperCase()

const VIDEO_CODEC_NAMES: Record<string, string> = {
  h264: 'H.264',
  hevc: 'H.265',
  av1: 'AV1',
  vp9: 'VP9',
  vp8: 'VP8',
  prores: 'ProRes',
  mpeg4: 'MPEG-4',
  mpeg2video: 'MPEG-2',
  mjpeg: 'MJPEG',
}

export const videoCodecName = (c: string): string => VIDEO_CODEC_NAMES[c] ?? c.toUpperCase()

export function describeSource(job: MediaJob): string {
  if (job.info.kind === 'image') {
    const i = job.info
    return `${i.width}×${i.height} · ${formatName(i.format)} · ${formatBytes(job.sizeBytes)}`
  }
  const v = job.info
  return `${v.width}×${v.height} · ${videoCodecName(v.videoCodec)} · ${formatDuration(v.durationSeconds)} · ${formatBytes(job.sizeBytes)}`
}

export function describeImagePlan(info: ImageInfo, c: ImageJobConfig): string {
  const format = formatName(resolveImageFormat(c.format, info.format))
  if (c.mode === 'lossless') return `${format}, lossless`
  if (c.mode === 'targetSize') return `${format} under ${formatBytes(c.targetMaxSizeBytes, 0)}`
  return format === 'PNG' ? `PNG, fewer colours (${c.quality})` : `${format}, quality ${c.quality}`
}

export function describeVideoPlan(info: VideoInfo, c: VideoJobConfig, hw: HardwareProfile | null): string {
  const mode = pickEncoderMode(c.encoderMode, c.codec, hw?.encoderSupport[c.codec] ?? ['cpu'])
  const parts = [videoCodecName(c.codec)]
  if (mode !== 'cpu') parts.push(`${mode.toUpperCase()} (graphics card)`)
  if (c.rateControl === 'crf') parts.push(`${c.codec === 'h264' || c.codec === 'hevc' ? 'RF' : 'CRF'} ${c.crf}`)
  else if (c.rateControl === 'targetSize') parts.push(`under ${formatBytes(c.targetMaxSizeBytes, 0)}`)
  else parts.push(`${c.targetBitrateKbps} kbps`)
  if (c.scale !== 'original' && Math.min(info.width, info.height) > Number.parseInt(c.scale, 10)) parts.push(c.scale)
  if (c.trimStart !== undefined || c.trimEnd !== undefined) {
    const start = c.trimStart ?? 0
    const end = c.trimEnd ?? info.durationSeconds
    parts.push(`${formatTimecode(start)} to ${formatTimecode(end)}`)
  }
  parts.push(c.container.toUpperCase())
  return parts.join(' · ')
}

export function codecLabel(codec: VideoJobConfig['codec']): string {
  return CODECS[codec].label
}

export function imageFormatLabel(f: ImageJobConfig['format']): string {
  return IMAGE_FORMAT_LABELS[f]
}
