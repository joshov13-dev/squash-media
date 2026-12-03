import * as Popover from '@radix-ui/react-popover'
import { CircleHelp } from 'lucide-react'
import { exampleName } from '@shared/naming'
import type { OutputSettings } from '@shared/types'
import { useSettings } from '@renderer/store/settingsStore'
import { useSystem } from '@renderer/store/systemStore'
import { POPUP_COLLISION } from './ui/controls'

export function whereFilesGo(output: OutputSettings): string {
  if (output.mode === 'folder' && output.folder) {
    const renamed = output.renameInFolder ? ` holiday.jpg becomes ${exampleName(output.nameTemplate)}.` : ''
    return `New files are saved in ${output.folder}.${renamed}`
  }
  if (output.mode === 'overwrite') return `New files replace the originals. The originals go to the ${binName()}.`
  return `New files are saved next to the originals. holiday.jpg becomes ${exampleName(output.nameTemplate)}.`
}

/** What the recycle bin is called on this system. */
export function binName(): string {
  return window.api.platform === 'win32' ? 'Recycle Bin' : 'Trash'
}

/** Keys, what they do, and whether they act on the comparison picture. */
const SHORTCUTS: Array<[string, string, boolean?]> = [
  ['Ctrl + O', 'Add files'],
  ['Ctrl + Enter', 'Start compressing'],
  ['Up / Down', 'Move through the list'],
  ['Delete', 'Remove the selected file'],
  ['Mouse wheel', 'Zoom the comparison', true],
  ['Double-click', 'Zoom to 100% and back', true],
]

export function HelpPopover() {
  const output = useSettings((s) => s.output)
  const app = useSystem((s) => s.app)
  const ffmpeg = useSystem((s) => s.hardware?.ffmpegVersion)
  const steps = [
    'Drag photos or videos onto this window, or use Add files. Whole folders work too.',
    'Pick what they are for on the right. Not sure? Leave it on Same look.',
    'Click a file to compare the original with the compressed version.',
    `Press Compress. ${whereFilesGo(output)}`,
  ]

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          className="no-drag flex h-8 items-center gap-1.5 rounded-md px-2.5 text-on-shell-2 transition-colors hover:bg-white/10 hover:text-on-shell data-[state=open]:bg-white/15 data-[state=open]:text-on-shell"
        >
          <CircleHelp size={15} strokeWidth={1.75} />
          Help
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          collisionPadding={POPUP_COLLISION}
          align="end"
          sideOffset={6}
          className="z-50 w-[400px] rounded-lg border border-line bg-raised p-5 text-[12px] shadow-[0_24px_60px_-12px_rgba(0,0,0,0.75)]"
        >
          <h3 className="font-display text-[14px] font-semibold text-ink">How to use SquashMedia</h3>
          <ol className="mt-3 space-y-2.5">
            {steps.map((step, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed list that never reorders
              <li key={i} className="flex gap-3 leading-relaxed text-ink-2">
                <span className="num w-3 shrink-0 font-semibold text-ember">{i + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <p className="mt-3 leading-relaxed text-ink-3">
            Fine-tune has every setting. Rest the mouse on an option to see what it does. Pick Custom to save your own settings as presets. To give one file its
            own settings, select it, open Fine-tune and choose “This photo only” or “This video only”.
          </p>

          <h4 className="mt-5 font-display text-[13px] font-semibold text-ink">Keyboard</h4>
          <dl className="mt-2 grid grid-cols-[110px_1fr] gap-x-3 gap-y-1.5">
            {SHORTCUTS.map(([keys, what]) => (
              <div key={keys} className="contents">
                <dt className="num text-ink">{keys}</dt>
                <dd className="text-ink-2">{what}</dd>
              </div>
            ))}
          </dl>

          <p className="num mt-5 text-ink-3">
            SquashMedia {app?.version ?? ''}
            {ffmpeg ? ` · FFmpeg ${ffmpeg}` : ''}
          </p>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
