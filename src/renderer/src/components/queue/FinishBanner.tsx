import { ClipboardCopy, FolderOpen, History, X } from 'lucide-react'
import { formatEta } from '@shared/format'
import { api } from '@renderer/lib/api'
import { useQueue } from '@renderer/store/queueStore'
import { useSettings } from '@renderer/store/settingsStore'
import { useSystem } from '@renderer/store/systemStore'
import { Button } from '../ui/controls'
import { ShelfTag } from './ShelfTag'

/** When a run ends: one big tag for the whole run, and where the files went. */
export function FinishBanner() {
  const finished = useSystem((s) => s.finished)
  const dismiss = useSystem((s) => s.dismissFinished)
  const output = useSettings((s) => s.output)
  const firstOutput = useQueue((s) => s.jobs.find((j) => j.outputPath)?.outputPath)
  const copyReport = useQueue((s) => s.copyReport)
  if (!finished) return null

  const open = (): void => {
    if (output.mode === 'folder' && output.folder) void api.openPath(output.folder)
    else if (firstOutput) void api.revealInFolder(firstOutput)
  }
  const title = finished.failed
    ? `${finished.failed} of ${finished.total} ${finished.total === 1 ? 'file' : 'files'} failed`
    : `${finished.completed} ${finished.completed === 1 ? 'file' : 'files'} done`

  return (
    <div role="status" className="mx-3 mb-3 rounded-lg border border-line bg-raised p-3 shadow-[0_6px_20px_-12px_rgba(0,0,0,0.4)]">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className={finished.failed ? 'text-[14px] font-semibold text-brick' : 'text-[14px] font-semibold text-ink'}>{title}</p>
          <p className="num mt-0.5 text-[12px] text-ink-3">in {formatEta(finished.elapsedSeconds) || 'under a second'}</p>
        </div>
        {finished.outputBytes > 0 && finished.originalBytes > finished.outputBytes && (
          <ShelfTag before={finished.originalBytes} after={finished.outputBytes} className="mt-1 mr-3" />
        )}
        <button type="button" aria-label="Close" onClick={dismiss} className="-mt-1 -mr-1 rounded p-1 text-ink-3 hover:bg-hover hover:text-ink">
          <X size={14} />
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {(firstOutput || (output.mode === 'folder' && output.folder)) && (
          <Button size="sm" variant="raised" onClick={open}>
            <FolderOpen size={13} /> Open folder
          </Button>
        )}
        <span className="text-[12px] text-ink-3 self-center">
          <History size={12} className="mr-1 inline align-[-2px]" />
          Changed your mind? History can undo it.
        </span>
        {finished.failed > 0 && (
          <Button size="sm" variant="raised" onClick={() => void copyReport()}>
            <ClipboardCopy size={13} /> Copy details
          </Button>
        )}
      </div>
    </div>
  )
}
