import { FolderPlus, ListChecks, Plus, Trash2 } from 'lucide-react'
import { formatBytes } from '@shared/format'
import { FFMPEG_MISSING } from '@shared/messages'
import { api } from '@renderer/lib/api'
import { FINISHED, useQueue } from '@renderer/store/queueStore'
import { useSystem } from '@renderer/store/systemStore'
import { Button, IconButton } from '../ui/controls'
import { FinishBanner } from './FinishBanner'
import { ShelfRow } from './ShelfRow'

async function addFiles(): Promise<void> {
  await useQueue.getState().addPaths(await api.pickFiles())
}
async function addFolder(): Promise<void> {
  const folder = await api.pickFolder()
  if (folder) await useQueue.getState().addPaths([folder])
}

/** An empty tag holder: a rule and a blank "now ?" label waiting for a file. */
function EmptySlot() {
  return (
    <div aria-hidden className="flex items-center gap-3 border-b border-line py-3">
      <span className="h-11 w-11 rounded-md bg-press/60" />
      <span className="flex-1 space-y-1.5">
        <span className="block h-2 w-40 rounded-sm bg-press/60" />
        <span className="block h-2 w-24 rounded-sm bg-press/40" />
      </span>
      <span className="tag-num rounded-md border border-dashed border-line px-3 py-1 text-[19px] font-bold text-ink-3/50">?</span>
    </div>
  )
}

/** The first thing anyone sees: an empty shelf asking for files. */
export function DropZone() {
  const adding = useQueue((s) => s.adding)
  return (
    <div className="flex flex-1 justify-center overflow-hidden px-8 pt-[12vh]">
      <div className="w-full max-w-[640px]">
        <div className="flex items-end justify-between gap-4 border-b border-ink-3/40 pb-3">
          <div className="space-y-1">
            <p className="font-display text-[22px] font-semibold text-ink">{adding ? 'Reading your files…' : 'Drop photos or videos here'}</p>
            <p className="text-[13px] text-ink-3">Whole folders work too. Nothing leaves this computer.</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button variant="primary" onClick={() => void addFiles()} className="h-9 px-4">
              <Plus size={15} /> Add files
            </Button>
            <Button onClick={() => void addFolder()} className="h-9 px-4">
              <FolderPlus size={15} strokeWidth={1.75} /> Add folder
            </Button>
          </div>
        </div>
        <EmptySlot />
        <EmptySlot />
        <EmptySlot />
      </div>
    </div>
  )
}

/** The list of files, each on its own tag. */
export function FileShelf() {
  const jobs = useQueue((s) => s.jobs)
  const selectedId = useQueue((s) => s.selectedId)
  const adding = useQueue((s) => s.adding)
  const notice = useQueue((s) => s.notice)
  const dismissNotice = useQueue((s) => s.dismissNotice)
  const clearFinished = useQueue((s) => s.clearFinished)
  const clearAll = useQueue((s) => s.clearAll)
  const ffmpegMissing = useSystem((s) => s.hardware !== null && !s.hardware.ffmpegAvailable)

  const totalBytes = jobs.reduce((sum, j) => sum + j.sizeBytes, 0)
  const images = jobs.filter((j) => j.type === 'image').length
  const videos = jobs.length - images
  const finished = jobs.filter((j) => FINISHED.includes(j.status)).length
  const counts = [images && `${images} ${images === 1 ? 'photo' : 'photos'}`, videos && `${videos} ${videos === 1 ? 'video' : 'videos'}`]
    .filter(Boolean)
    .join(', ')

  return (
    <section aria-label="Files" className="flex w-[440px] shrink-0 flex-col bg-ground xl:w-[500px]">
      <div className="flex h-11 shrink-0 items-center gap-1 pr-2 pl-4">
        <p className="num min-w-0 flex-1 truncate text-[12px] text-ink-2">
          <span className="font-semibold text-ink">{counts}</span> · {formatBytes(totalBytes)}
          {adding > 0 && ' · reading more…'}
        </p>
        <IconButton label="Clear finished files from the list" onClick={clearFinished} disabled={!finished}>
          <ListChecks size={15} />
        </IconButton>
        <IconButton label="Clear the whole list" onClick={clearAll} disabled={!jobs.length}>
          <Trash2 size={15} />
        </IconButton>
      </div>

      {ffmpegMissing && (
        <p role="alert" className="mx-3 mb-2 rounded-md border border-brick/40 bg-raised px-3 py-2 text-[12px] leading-relaxed text-brick">
          {FFMPEG_MISSING}
        </p>
      )}

      {/** biome-ignore lint/a11y/useSemanticElements: styled ARIA role on purpose; revisit with the UI kit */}
      <div role="list" aria-label="Files" className="flex-1 space-y-1.5 overflow-y-auto px-3 pt-1 pb-3">
        {jobs.map((job) => (
          <ShelfRow key={job.id} job={job} selected={job.id === selectedId} />
        ))}
      </div>

      <FinishBanner />
      {notice && (
        <button
          type="button"
          onClick={dismissNotice}
          className="mx-3 mb-3 line-clamp-2 rounded-lg bg-raised px-3 py-2 text-left text-[12px] text-ink-2 hover:bg-hover"
          title={notice}
        >
          {notice}
        </button>
      )}
    </section>
  )
}
