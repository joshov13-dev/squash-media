import * as Dialog from '@radix-ui/react-dialog'
import { useState } from 'react'
import { TERMS_SUMMARY } from '@shared/terms'
import { api } from '@renderer/lib/api'
import { useQueue } from '@renderer/store/queueStore'
import { useSettings } from '@renderer/store/settingsStore'
import { useSystem } from '@renderer/store/systemStore'
import { Button, Segmented } from './ui/controls'

const HEADINGS = {
  'first-run': { title: 'Welcome to SquashMedia', lead: 'It makes photos and videos smaller, right here on your computer. Before you start:' },
  expired: { title: 'Terms reminder', lead: 'It’s been six months, so here are the terms again. Nothing else has changed.' },
  changed: { title: 'The terms have changed', lead: 'Please read the updated terms before carrying on.' },
} as const

/**
 * The terms people accept before compressing anything: on first run, every
 * six months, and when they change. Replaces the old first-run view chooser.
 */
export function TermsDialog() {
  const terms = useSystem((s) => s.terms)
  const setTerms = useSystem((s) => s.setTerms)
  const held = useQueue((s) => s.held.length)
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const theme = useSettings((s) => s.theme)
  const setTheme = useSettings((s) => s.setTheme)

  if (!terms?.needed || !terms.reason) return null
  const heading = HEADINGS[terms.reason]

  const accept = async (): Promise<void> => {
    setSaving(true)
    setError(null)
    try {
      setTerms(await api.acceptTerms())
      await useQueue.getState().releaseHeld()
    } catch {
      setError('Couldn’t save that. Check SquashMedia can write to its settings folder, then try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog.Root open>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ground/85" />
        <Dialog.Content
          // Needs an answer, so clicking outside or pressing Escape does nothing.
          onEscapeKeyDown={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
          className="fixed top-1/2 left-1/2 z-50 w-[540px] max-w-[calc(100vw-48px)] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-line bg-raised p-7 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.5)] outline-none"
        >
          <Dialog.Title className="font-display text-[20px] font-semibold text-ink">{heading.title}</Dialog.Title>
          <Dialog.Description className="mt-1.5 text-[13px] leading-relaxed text-ink-2">{heading.lead}</Dialog.Description>

          <ul className="mt-5 space-y-2.5 text-[13px] leading-snug text-ink">
            {TERMS_SUMMARY.map((line) => (
              <li key={line} className="flex gap-2.5">
                <span aria-hidden className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-ember" />
                {line}
              </li>
            ))}
          </ul>

          {terms.reason === 'first-run' && (
            <div className="mt-6 space-y-2">
              <p className="text-[13px] font-semibold text-ink">Light or dark?</p>
              <Segmented
                value={theme}
                onChange={setTheme}
                options={[
                  { value: 'system', label: 'Same as my computer' },
                  { value: 'light', label: 'Light' },
                  { value: 'dark', label: 'Dark' },
                ]}
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => void api.openLegalFile('terms')}
            className="mt-4 text-[12px] text-ink-2 underline underline-offset-2 hover:text-ink"
          >
            Read the full terms
          </button>

          {held > 0 && (
            <p className="mt-4 rounded-lg bg-hover px-3 py-2 text-[12px] text-ink-2">
              {held} {held === 1 ? 'file is' : 'files are'} waiting and will start once you accept.
            </p>
          )}

          <label className="mt-5 flex cursor-pointer items-center gap-2.5 text-[13px] text-ink">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="h-4 w-4 accent-[var(--color-ember)]" />
            I’ve read and accept the terms
          </label>

          {error && (
            <p role="alert" className="mt-3 text-[12px] text-brick">
              {error}
            </p>
          )}

          <div className="mt-6 flex justify-end">
            <Button variant="primary" onClick={() => void accept()} disabled={!agreed || saving} className="h-9 px-5">
              Continue
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
