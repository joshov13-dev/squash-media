// Remembers when the terms were accepted, in terms.json in the settings
// folder. Kept apart from preferences.json because the window owns that file
// and rewrites it on every settings change.
import { readFileSync } from 'node:fs'
import { mkdir, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { TERMS_VERSION, termsState, type TermsRecord, type TermsState } from '@shared/terms'

export class TermsStore {
  private record: TermsRecord | null

  constructor(private readonly file: string) {
    this.record = TermsStore.read(file)
  }

  static read(file: string): TermsRecord | null {
    try {
      const data = JSON.parse(readFileSync(file, 'utf8')) as Partial<TermsRecord>
      if (typeof data.version === 'number' && typeof data.acceptedAt === 'number') return { version: data.version, acceptedAt: data.acceptedAt }
    } catch {
      // Missing or unreadable: ask again.
    }
    return null
  }

  state(now = Date.now()): TermsState {
    return termsState(this.record, now)
  }

  async accept(now = Date.now()): Promise<TermsState> {
    const record = { version: TERMS_VERSION, acceptedAt: now }
    await mkdir(dirname(this.file), { recursive: true })
    const temp = `${this.file}.${process.pid}.${now}.tmp`
    await writeFile(temp, JSON.stringify(record, null, 2))
    await rename(temp, this.file)
    // Only count it as accepted once it is safely on disk.
    this.record = record
    return this.state(now)
  }
}

export class TermsNotAcceptedError extends Error {
  constructor() {
    super('Accept the terms in SquashMedia before compressing.')
    this.name = 'TermsNotAcceptedError'
  }
}
