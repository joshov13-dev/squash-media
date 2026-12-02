// The terms people accept before using the app (DISCLAIMER.md). Bump
// TERMS_VERSION whenever DISCLAIMER.md changes in a way people should see.
export const TERMS_VERSION = 1

/** People are asked again after about six months. */
export const TERMS_MAX_AGE_DAYS = 182

const DAY_MS = 24 * 60 * 60 * 1000

export interface TermsRecord {
  version: number
  /** Epoch milliseconds. */
  acceptedAt: number
}

/** Why the terms need accepting, or null when the saved acceptance still holds. */
export type TermsReason = 'first-run' | 'expired' | 'changed'

export interface TermsState {
  needed: boolean
  reason: TermsReason | null
  version: number
  acceptedAt: number | null
}

export function termsState(record: TermsRecord | null, now = Date.now()): TermsState {
  const base = { version: TERMS_VERSION, acceptedAt: record?.acceptedAt ?? null }
  if (!record || !Number.isFinite(record.acceptedAt)) return { ...base, needed: true, reason: 'first-run' }
  if (record.version !== TERMS_VERSION) return { ...base, needed: true, reason: 'changed' }
  // A clock set backwards makes the age negative; treat that as still valid.
  if (now - record.acceptedAt > TERMS_MAX_AGE_DAYS * DAY_MS) return { ...base, needed: true, reason: 'expired' }
  return { ...base, needed: false, reason: null }
}

/** The short version shown on the terms screen. DISCLAIMER.md has the full text. */
export const TERMS_SUMMARY: string[] = [
  'Keep backups of anything you can’t replace, and check the new files before deleting originals.',
  'Only process photos and videos you have the right to use.',
  'SquashMedia is free and comes with no warranty. The author isn’t liable for lost or damaged files, as far as the law allows.',
  'Your files never leave this computer. Only update checks go online.',
]

/** One line for places with no screen to accept on: the command line and AI apps. */
export const TERMS_NOTICE =
  'Use of SquashMedia is subject to its terms (DISCLAIMER.md): no warranty, keep backups, and only process media you have the right to use.'
