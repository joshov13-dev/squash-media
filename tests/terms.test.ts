import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { TERMS_MAX_AGE_DAYS, TERMS_VERSION, termsState } from '@shared/terms'
import { TermsStore } from '../src/main/terms'

const DAY = 24 * 60 * 60 * 1000
const now = Date.UTC(2026, 11, 2)

describe('termsState', () => {
  it('asks on first run', () => {
    expect(termsState(null, now)).toMatchObject({ needed: true, reason: 'first-run' })
  })

  it('holds for six months', () => {
    expect(termsState({ version: TERMS_VERSION, acceptedAt: now - 30 * DAY }, now)).toMatchObject({ needed: false, reason: null })
    expect(termsState({ version: TERMS_VERSION, acceptedAt: now - TERMS_MAX_AGE_DAYS * DAY }, now).needed).toBe(false)
  })

  it('asks again after six months', () => {
    expect(termsState({ version: TERMS_VERSION, acceptedAt: now - (TERMS_MAX_AGE_DAYS + 1) * DAY }, now)).toMatchObject({
      needed: true,
      reason: 'expired',
    })
  })

  it('asks again when the terms change', () => {
    expect(termsState({ version: TERMS_VERSION - 1, acceptedAt: now - DAY }, now)).toMatchObject({ needed: true, reason: 'changed' })
  })

  it('does not ask again because the clock went backwards', () => {
    expect(termsState({ version: TERMS_VERSION, acceptedAt: now + 10 * DAY }, now).needed).toBe(false)
  })
})

describe('TermsStore', () => {
  it('saves an acceptance and reads it back', async () => {
    const file = join(mkdtempSync(join(tmpdir(), 'sqm-terms-')), 'terms.json')
    const store = new TermsStore(file)
    expect(store.state(now).needed).toBe(true)
    await store.accept(now)
    expect(store.state(now).needed).toBe(false)
    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual({ version: TERMS_VERSION, acceptedAt: now })
    expect(new TermsStore(file).state(now).needed).toBe(false)
  })

  it('treats a damaged file as not accepted', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'sqm-terms-')), 'terms.json')
    writeFileSync(file, '{not json')
    expect(new TermsStore(file).state(now)).toMatchObject({ needed: true, reason: 'first-run' })
  })
})
