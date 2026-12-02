import { ArrowDownToLine, ChevronDown, FolderOpen, RotateCw, X } from 'lucide-react'
import { useState } from 'react'
import { api } from '@renderer/lib/api'
import { useRunState } from '@renderer/store/queueStore'
import { useSystem } from '@renderer/store/systemStore'
import { Button, IconButton, ProgressBar } from './ui/controls'

/**
 * A thin strip under the green bar when a new version is out. It never
 * covers the work: Later hides it until the app restarts, Skip hides that
 * version for good (Check now in Settings brings it back).
 */
export function UpdateBanner() {
  const u = useSystem((s) => s.update)
  const { running } = useRunState()
  const [laterFor, setLaterFor] = useState<string | null>(null)
  const [notesOpen, setNotesOpen] = useState(false)
  if (!u?.version || laterFor === u.version) return null

  const manual = !u.selfUpdate
  const show = (u.state === 'available' && manual) || (u.state === 'downloading' && manual) || u.state === 'ready'
  if (!show) return null

  const portable = api.platform === 'win32'
  let text: string
  let action: React.ReactNode = null
  if (u.state === 'available') {
    text = `Version ${u.version} is out.`
    action = (
      <Button variant="primary" size="sm" onClick={() => void api.installUpdate()}>
        <ArrowDownToLine size={13} /> {u.error ? 'Try again' : 'Download'}
      </Button>
    )
  } else if (u.state === 'downloading') {
    text = `Downloading version ${u.version}`
    action = (
      <Button size="sm" variant="plain" onClick={() => void api.cancelUpdate()}>
        Cancel
      </Button>
    )
  } else if (u.selfUpdate) {
    text = `Version ${u.version} is ready.`
    action = (
      <Button variant="primary" size="sm" disabled={running} onClick={() => void api.installUpdate()}>
        <RotateCw size={13} /> {running ? 'Restart when this run ends' : 'Restart to update'}
      </Button>
    )
  } else {
    text = portable ? `Version ${u.version} is in your Downloads folder, checked and ready.` : `Version ${u.version} is downloaded and checked.`
    action = (
      <Button variant="primary" size="sm" onClick={() => void api.installUpdate()}>
        <FolderOpen size={13} /> {portable ? 'Show it' : 'Open it'}
      </Button>
    )
  }

  return (
    // biome-ignore lint/a11y/useSemanticElements: styled ARIA role on purpose; revisit with the UI kit
    <div role="region" aria-label="Update" className="shrink-0 border-b border-line bg-panel">
      <div className="flex h-11 items-center gap-3 px-4 text-[13px]">
        <p className="min-w-0 truncate text-ink">
          {text}
          {!u.selfUpdate && u.state === 'ready' && portable && <span className="text-ink-3"> Close SquashMedia and run the new copy.</span>}
          {u.state === 'available' && u.error && <span className="text-brick"> {u.error}</span>}
        </p>
        {u.state === 'downloading' && (
          <div className="flex w-40 items-center gap-2">
            <ProgressBar value={u.percent ?? 0} />
            <span className="num text-[12px] text-ink-3">{u.percent ?? 0}%</span>
          </div>
        )}
        {u.notes && (
          <button
            type="button"
            aria-expanded={notesOpen}
            onClick={() => setNotesOpen((o) => !o)}
            className="inline-flex shrink-0 items-center gap-1 text-[12px] text-ink-2 hover:text-ink"
          >
            What's new <ChevronDown size={13} className={notesOpen ? 'rotate-180' : undefined} />
          </button>
        )}
        <div className="flex-1" />
        {action}
        {u.state !== 'downloading' && (
          <Button size="sm" variant="plain" onClick={() => void api.skipUpdate(u.version!)}>
            Skip this version
          </Button>
        )}
        <IconButton label="Later" onClick={() => setLaterFor(u.version!)}>
          <X size={15} />
        </IconButton>
      </div>
      {notesOpen && u.notes && (
        <p className="max-h-40 overflow-y-auto border-t border-line px-4 py-3 text-[12px] leading-relaxed whitespace-pre-wrap text-ink-2 select-text">
          {u.notes}
        </p>
      )}
    </div>
  )
}
