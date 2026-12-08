import * as Popover from '@radix-ui/react-popover'
import { AlertCircle, ClipboardCopy, Film, FolderOpen, Image as ImageIcon, RotateCcw, X } from 'lucide-react'
import { memo } from 'react'
import type { MediaJob } from '@shared/types'
import { api } from '@renderer/lib/api'
import { cn } from '@renderer/lib/cn'
import { describeImagePlan, describeSource, describeVideoPlan } from '@renderer/lib/describe'
import { effectiveImageConfig, effectiveVideoConfig } from '@renderer/lib/effective'
import { ACTIVE, useQueue } from '@renderer/store/queueStore'
import { useSettings } from '@renderer/store/settingsStore'
import { useSystem } from '@renderer/store/systemStore'
import { IconButton, POPUP_COLLISION, Tip } from '../ui/controls'
import { ShelfTag } from './ShelfTag'

function Thumb({ job }: { job: MediaJob }) {
  const thumb = useQueue((s) => s.thumbnails[job.id])
  const Icon = job.type === 'image' ? ImageIcon : Film
  return (
    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-md bg-press">
      {thumb ? (
        <img src={thumb} alt="" className="h-full w-full object-cover" draggable={false} />
      ) : (
        <Icon size={18} strokeWidth={1.5} className="absolute inset-0 m-auto text-ink-3" />
      )}
      {job.type === 'video' && thumb && (
        <Film size={11} strokeWidth={2} className="absolute bottom-1 left-1 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]" />
      )}
    </div>
  )
}

/** The size limit this file is aiming for, when its goal has one (Discord, email, a max size). */
function useLimit(job: MediaJob): number | undefined {
  const image = useSettings((s) => s.image)
  const video = useSettings((s) => s.video)
  if (job.type === 'image') {
    const c = effectiveImageConfig(job, image)
    return c.mode === 'targetSize' ? c.targetMaxSizeBytes : undefined
  }
  const c = effectiveVideoConfig(job, video)
  return c.rateControl === 'targetSize' ? c.targetMaxSizeBytes : undefined
}

function Plan({ job }: { job: MediaJob }) {
  const image = useSettings((s) => s.image)
  const video = useSettings((s) => s.video)
  const hardware = useSystem((s) => s.hardware)
  const plan =
    job.info.kind === 'image'
      ? describeImagePlan(job.info, effectiveImageConfig(job, image))
      : describeVideoPlan(job.info, effectiveVideoConfig(job, video), hardware)
  const own = job.type === 'image' ? job.imageOverride : job.videoOverride
  return (
    <span className="truncate text-ink-3">
      → {plan}
      {own && <span className="text-ember"> · own settings</span>}
    </span>
  )
}

/** Why it failed, reachable by keyboard, with Copy. */
function FailedTag({ job }: { job: MediaJob }) {
  const copyReport = useQueue((s) => s.copyReport)
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          className="no-drag inline-flex items-center gap-1 rounded-md border border-brick/40 px-2 py-1 text-[12px] font-medium text-brick hover:bg-brick/10"
        >
          <AlertCircle size={13} /> Failed
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          collisionPadding={POPUP_COLLISION}
          side="left"
          sideOffset={8}
          className="z-50 w-72 space-y-2 rounded-lg border border-line bg-raised p-3 text-[12px] leading-snug text-ink shadow-[0_12px_32px_-8px_rgba(0,0,0,0.35)]"
        >
          <p className="font-medium">{job.error ?? 'This file could not be compressed.'}</p>
          {job.errorDetail && job.errorDetail !== job.error && <p className="max-h-28 overflow-y-auto break-words text-ink-3 select-text">{job.errorDetail}</p>}
          <button
            type="button"
            onClick={() => void copyReport([job.id])}
            className="inline-flex items-center gap-1.5 rounded-md bg-hover px-2 py-1 text-ink-2 hover:bg-press hover:text-ink"
          >
            <ClipboardCopy size={13} /> Copy details
          </button>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

/** The fixed right-hand cell: every row's state sits in the same place. */
function StateCell({ job }: { job: MediaJob }) {
  const limit = useLimit(job)
  const held = useQueue((s) => s.held.includes(job.id))
  const p = job.progress
  const small = (text: string) => <span className="mt-1 block text-right text-[11px] leading-none text-ink-3">{text}</span>
  switch (job.status) {
    case 'pending':
    case 'queued':
      return (
        <div>
          <ShelfTag before={job.sizeBytes} limitBytes={limit} />
          {job.status === 'queued' ? small('Next up') : held ? small('Waiting for terms') : null}
        </div>
      )
    case 'analyzing':
    case 'processing':
      return (
        <div>
          <ShelfTag before={job.sizeBytes} progress={p.percent} limitBytes={limit} />
          {small(p.humanReadableEta ? `${p.humanReadableEta} left` : (p.phase ?? 'starting'))}
        </div>
      )
    case 'completed':
      return <ShelfTag before={job.sizeBytes} after={job.compressedSizeBytes ?? job.sizeBytes} limitBytes={limit} />
    case 'skipped':
      return (
        <Tip label={job.note ?? 'Compressing would not have made it smaller, so the original was kept.'}>
          <span className="rounded-md border border-line px-2 py-1 text-[12px] text-ink-2">Original kept</span>
        </Tip>
      )
    case 'failed':
      return <FailedTag job={job} />
    case 'cancelled':
      return <span className="text-[12px] text-ink-3">Stopped</span>
  }
}

export const ShelfRow = memo(function ShelfRow({ job, selected }: { job: MediaJob; selected: boolean }) {
  const select = useQueue((s) => s.select)
  const remove = useQueue((s) => s.remove)
  const retry = useQueue((s) => s.retry)
  const cancel = useQueue((s) => s.cancel)
  const active = ACTIVE.includes(job.status)
  const finished = job.status === 'failed' || job.status === 'cancelled' || job.status === 'completed' || job.status === 'skipped'

  return (
    // biome-ignore lint/a11y/useSemanticElements: styled ARIA role on purpose; revisit with the UI kit
    // biome-ignore lint/a11y/useKeyWithClickEvents: mouse shortcut; the keyboard path is the button inside
    <div
      role="listitem"
      aria-current={selected || undefined}
      data-row
      onClick={() => select(job.id)}
      onDoubleClick={() => job.outputPath && void api.openPath(job.outputPath)}
      className={cn(
        'group relative flex cursor-default items-center gap-3 rounded-md border px-2.5 py-2 transition-colors',
        selected ? 'border-ember bg-raised' : 'border-line bg-raised/70 hover:bg-raised',
      )}
    >
      <Thumb job={job} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-[12px]">
        <button
          type="button"
          tabIndex={selected ? 0 : -1}
          onClick={() => select(job.id)}
          className="truncate text-left text-[13px] font-medium text-ink"
          title={job.filePath}
        >
          {job.fileName}
        </button>
        <span className="num truncate text-ink-3">{describeSource(job)}</span>
        {job.status === 'pending' && selected && <Plan job={job} />}
        {job.status === 'completed' && job.note && <span className="truncate text-ink-3">{job.note}</span>}
      </div>
      <div className="flex w-[150px] shrink-0 justify-end">
        <StateCell job={job} />
      </div>
      {/** biome-ignore lint/a11y/noStaticElementInteractions: mouse shortcut; the keyboard path is the button inside */}
      {/** biome-ignore lint/a11y/useKeyWithClickEvents: mouse shortcut; the keyboard path is the button inside */}
      <div
        className="absolute top-1/2 right-[170px] hidden -translate-y-1/2 items-center gap-0.5 rounded-md border border-line bg-raised p-0.5 shadow-sm group-focus-within:flex group-hover:flex"
        onClick={(e) => e.stopPropagation()}
      >
        {job.outputPath && (
          <IconButton label="Show in folder" onClick={() => void api.revealInFolder(job.outputPath!)}>
            <FolderOpen size={14} />
          </IconButton>
        )}
        {finished && (
          <IconButton label="Do this file again" onClick={() => retry(job.id)}>
            <RotateCcw size={14} />
          </IconButton>
        )}
        <IconButton label={active ? 'Stop this file' : 'Take off the list'} onClick={() => (active ? cancel(job.id) : remove(job.id))}>
          <X size={15} />
        </IconButton>
      </div>
    </div>
  )
})
