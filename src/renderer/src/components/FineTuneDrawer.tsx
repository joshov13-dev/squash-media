import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { useEffect } from 'react'
import { useQueue, useQueueKinds } from '@renderer/store/queueStore'
import { useSettings } from '@renderer/store/settingsStore'
import { ImageSettings } from './settings/ImageSettings'
import { OutputSettings } from './settings/OutputSettings'
import { VideoSettings } from './settings/VideoSettings'
import { Segmented } from './ui/controls'

/** Every setting, one step away from the main window, in a panel that slides in from the right. */
export function FineTuneDrawer() {
  const open = useSettings((s) => s.fineTuneOpen)
  const setOpen = useSettings((s) => s.setFineTuneOpen)
  const tab = useSettings((s) => s.tab)
  const setTab = useSettings((s) => s.setTab)
  const selectedType = useQueue((s) => s.jobs.find((j) => j.id === s.selectedId)?.type)
  const kinds = useQueueKinds()
  const showPhotos = kinds.photos || !kinds.videos
  const showVideos = kinds.videos || !kinds.photos
  // The old Quick tab is the goal tiles now; open on whatever fits the files.
  const current = tab === 'quick' || (tab === 'image' && !showPhotos) || (tab === 'video' && !showVideos) ? (showPhotos ? 'image' : 'video') : tab

  useEffect(() => {
    if (open && selectedType) setTab(selectedType)
  }, [open, selectedType, setTab])

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        {/* Starts below the title bar: the window buttons are drawn over the top 44 px on Windows and Linux. */}
        <Dialog.Overlay className="fixed inset-x-0 top-11 bottom-0 z-40 bg-black/25" />
        <Dialog.Content className="fixed top-11 right-0 bottom-0 z-50 flex w-[380px] flex-col border-l border-line bg-panel shadow-[-16px_0_40px_-16px_rgba(0,0,0,0.35)] outline-none motion-safe:animate-[drawer-in_200ms_cubic-bezier(0.16,1,0.3,1)]">
          <div className="flex shrink-0 items-center gap-2 px-4 pt-4 pb-2">
            <Dialog.Title className="flex-1 text-[15px] font-semibold text-ink">Fine-tune</Dialog.Title>
            <Dialog.Close className="rounded-md p-1 text-ink-3 hover:bg-hover hover:text-ink" aria-label="Close">
              <X size={16} />
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">Photo, video and output settings</Dialog.Description>
          <div className="shrink-0 px-4 pb-1">
            <Segmented
              value={current}
              onChange={setTab}
              options={[
                ...(showPhotos ? [{ value: 'image' as const, label: 'Photos' }] : []),
                ...(showVideos ? [{ value: 'video' as const, label: 'Videos' }] : []),
                { value: 'output' as const, label: 'Names & saving' },
              ]}
            />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto pb-4">
            {current === 'image' && <ImageSettings />}
            {current === 'video' && <VideoSettings />}
            {current === 'output' && <OutputSettings />}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
