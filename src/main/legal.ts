// The licence and terms files shipped with the app, for Settings > About.
import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import type { LegalFileId } from '@shared/types'
import { getBinaryPaths } from './binaries'

/** Where each file lives: next to the program when installed, in the project when run from source. */
function candidates(id: LegalFileId): Array<string | null | undefined | ''> {
  const res = process.resourcesPath
  const project = resolve(__dirname, '../..')
  const bin = getBinaryPaths().bundled ? dirname(getBinaryPaths().ffmpeg) : null
  switch (id) {
    case 'licence':
      return [res && join(res, 'SQUASHMEDIA-LICENSE.txt'), join(project, 'LICENSE')]
    case 'terms':
      return [res && join(res, 'DISCLAIMER.md'), join(project, 'DISCLAIMER.md')]
    case 'third-party':
      return [res && join(res, 'THIRD_PARTY_LICENSES.txt'), join(project, 'out', 'licenses', 'THIRD_PARTY_LICENSES.txt')]
    case 'ffmpeg-licence':
      return [bin && join(bin, 'FFMPEG-LICENSE.txt')]
    case 'ffmpeg-source':
      return [bin && join(bin, 'FFMPEG-SOURCE.txt')]
    case 'chromium':
      // Electron puts these next to the program, one folder above resources.
      return [res && join(dirname(res), 'LICENSES.chromium.html')]
  }
}

export const LEGAL_FILE_IDS: LegalFileId[] = ['terms', 'licence', 'third-party', 'ffmpeg-licence', 'ffmpeg-source', 'chromium']

export function legalFilePath(id: LegalFileId): string | null {
  if (!LEGAL_FILE_IDS.includes(id)) return null
  return candidates(id).find((p): p is string => Boolean(p) && existsSync(p as string)) ?? null
}

/** Which files are present in this copy, so the About page only offers those. */
export function availableLegalFiles(): LegalFileId[] {
  return LEGAL_FILE_IDS.filter((id) => legalFilePath(id) !== null)
}
