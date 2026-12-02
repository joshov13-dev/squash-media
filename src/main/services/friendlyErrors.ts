// Turns raw Node, sharp and FFmpeg errors into something a person can act on.
import { FFMPEG_MISSING } from '@shared/messages'

interface Rule {
  test: RegExp
  message: string
}

const RULES: Rule[] = [
  {
    test: /could not be moved to the (Recycle Bin|Trash), so it was not replaced/i,
    message: 'The original couldn’t go to the bin, so nothing was changed. Try saving to the same folder or another folder instead.',
  },
  {
    test: /is in use by another program, so it was not replaced/i,
    message: 'Another program has the original open, so nothing was changed. Close it and try again.',
  },
  {
    test: /stopped responding \(no progress/i,
    message:
      'FFmpeg stopped responding, so this file was stopped. If it was on a network drive, copy it to this computer first. Otherwise try the CPU encoder.',
  },
  {
    test: /spawn .*(ffmpeg|ffprobe).* ENOENT|need FFmpeg, which could not be found/i,
    message: FFMPEG_MISSING,
  },
  {
    // FFmpeg is there but will not run: a bad download, a missing system
    // library, the wrong kind of processor, or blocked from running.
    test: /error while loading shared libraries|Library not loaded|Illegal instruction|Exec format error|cannot execute binary|not a valid Win32 application|0xc000007b|spawn .*(ffmpeg|ffprobe).* (EACCES|EPERM|UNKNOWN)/i,
    message: FFMPEG_MISSING,
  },
  {
    test: /ENOSPC|No space left on device|There is not enough space/i,
    message: 'The disk is full. Free up some space or save to another drive.',
  },
  {
    test: /EBUSY|resource busy or locked|being used by another process/i,
    message: 'Another program has this file open. Close it (a photo viewer or video player, say) and try again.',
  },
  {
    test: /EACCES|EPERM|permission denied|operation not permitted|Access is denied/i,
    message: 'The system would not let SquashMedia save here. Pick another output folder, or check the file is not read-only.',
  },
  {
    test: /ENOENT|No such file or directory/i,
    message: 'The file could not be found. It may have been moved, renamed or deleted after it was added.',
  },
  {
    test: /OpenEncodeSessionEx|No capable devices found|nvenc|CUDA|libcuda|nvcuda/i,
    message: 'The NVIDIA encoder would not start. Update the graphics driver, or switch the encoder to CPU.',
  },
  {
    test: /\bqsv\b|MFX|Quick ?Sync|libmfx|libvpl/i,
    message: 'The Intel Quick Sync encoder would not start. Update the graphics driver, or switch the encoder to CPU.',
  },
  {
    test: /\bamf\b|AMFContext|amfrt/i,
    message: 'The AMD encoder would not start. Update the graphics driver, or switch the encoder to CPU.',
  },
  {
    test: /Unknown encoder|Encoder not found/i,
    message: 'This encoder is not in the bundled FFmpeg. Choose a different codec or encoder.',
  },
  {
    test: /Invalid data found|moov atom not found|could not find codec parameters|Invalid argument.*Input|End of file/i,
    message: 'This video looks damaged or incomplete. If it was downloaded, try downloading it again.',
  },
  {
    test: /Unsupported image format|Input buffer contains unsupported image format|Premature end|corrupt|VipsJpeg|VipsForeignLoad/i,
    message: 'This picture looks damaged or uses a format SquashMedia cannot read. Check it opens in another app, or download it again.',
  },
  {
    test: /Input image exceeds pixel limit/i,
    message: 'This picture is too big to open (over 268 megapixels). Make it smaller in another app first.',
  },
  {
    test: /No video stream found/i,
    message: 'This file has no video in it.',
  },
]

export interface FriendlyError {
  message: string
  detail: string
}

export function friendlyError(error: unknown): FriendlyError {
  const detail = error instanceof Error ? error.message : String(error)
  const rule = RULES.find((r) => r.test.test(detail))
  // Unknown errors get a plain message; the technical text stays in detail, behind Copy details.
  return { message: rule?.message ?? 'Something went wrong with this file. Copy the details to report it.', detail }
}
