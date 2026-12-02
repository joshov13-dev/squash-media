import { FolderPlus, Plus, RotateCw } from 'lucide-react'
import { api } from '@renderer/lib/api'
import { cn } from '@renderer/lib/cn'
import { useQueue, useRunState } from '@renderer/store/queueStore'
import { useSystem } from '@renderer/store/systemStore'
import { HelpPopover } from './HelpPopover'
import { HistoryDialog } from './HistoryDialog'
import { Logo } from './Logo'
import { SettingsDialog } from './settings-window/SettingsDialog'
import { Tip } from './ui/controls'

const SHELL_BUTTON =
  'no-drag inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 font-medium text-on-shell transition-colors hover:bg-white/12 active:bg-white/20'

/** The grocer-green bar: add files on the left, everything else on the right. */
export function TopBar() {
  const addPaths = useQueue((s) => s.addPaths)
  const update = useSystem((s) => s.update)
  const { running } = useRunState()
  const isMac = api.platform === 'darwin'

  const addFiles = async (): Promise<void> => {
    await addPaths(await api.pickFiles())
  }
  const addFolder = async (): Promise<void> => {
    const folder = await api.pickFolder()
    if (folder) await addPaths([folder])
  }

  return (
    <header className={cn('drag flex h-11 shrink-0 items-center gap-1 bg-shell text-on-shell', isMac ? 'pr-3 pl-20' : 'pr-[148px] pl-3')}>
      <div className="flex items-center gap-2 pr-4">
        <Logo />
        <span className="font-display text-[14px] font-semibold tracking-[-0.01em]">SquashMedia</span>
      </div>
      <button type="button" onClick={() => void addFiles()} className={cn(SHELL_BUTTON, 'bg-white/10')}>
        <Plus size={15} strokeWidth={2} /> Add files
      </button>
      <button type="button" onClick={() => void addFolder()} className={SHELL_BUTTON}>
        <FolderPlus size={15} strokeWidth={1.75} /> Add folder
      </button>
      <div className="flex-1" />
      {update?.state === 'ready' && !running && (
        <Tip label={`Version ${update.version} is ready. Restart to start using it.`}>
          <button type="button" onClick={() => void api.installUpdate()} className={cn(SHELL_BUTTON, 'bg-white text-shell hover:bg-white/90')}>
            <RotateCw size={14} /> Restart to update
          </button>
        </Tip>
      )}
      <HistoryDialog />
      <SettingsDialog />
      <HelpPopover />
    </header>
  )
}
