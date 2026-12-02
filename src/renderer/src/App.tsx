import * as Tooltip from '@radix-ui/react-tooltip'
import { useEffect, useRef, useState } from 'react'
import type { JobUpdate } from '@shared/types'
import { api } from './lib/api'
import { PowerCountdown } from './components/PowerCountdown'
import { UpdateBanner } from './components/UpdateBanner'
import { TopBar } from './components/TopBar'
import { StatusBar } from './components/hardware/StatusBar'
import { ActionPanel } from './components/ActionPanel'
import { FineTuneDrawer } from './components/FineTuneDrawer'
import { PreviewPanel } from './components/preview/PreviewPanel'
import { DropZone, FileShelf } from './components/queue/FileShelf'
import { useApplyTheme } from './lib/theme'
import { TermsDialog } from './components/TermsDialog'
import { useQueue } from './store/queueStore'
import { useSettings } from './store/settingsStore'
import { useSystem } from './store/systemStore'

// Progress arrives many times a second per file. Collect it and apply it in
// one go every 50 ms, so a big batch re-renders the list 20 times a second at
// most. (A timer rather than animation frames, which stop while minimised.)
let pendingUpdates: JobUpdate[] = []
let flushTimer: number | null = null
function queueUpdate(u: JobUpdate): void {
  pendingUpdates.push(u)
  if (flushTimer !== null) return
  flushTimer = window.setTimeout(() => {
    flushTimer = null
    const list = pendingUpdates
    pendingUpdates = []
    useQueue.getState().applyUpdates(list)
  }, 50)
}

function useBridge(): void {
  useEffect(() => {
    const system = useSystem.getState()
    void api.getHardwareProfile().then(system.setHardware)
    void api.getAppInfo().then(system.setApp)
    void api.getUpdateState().then(system.setUpdate)
    void api.getTerms().then((terms) => {
      system.setTerms(terms)
      // Files a watched folder found during start-up were held until we knew.
      void useQueue.getState().releaseHeld()
    })
    // The app can stay open in the background for months; ask again when the six months are up.
    const termsTimer = window.setInterval(() => void api.getTerms().then(useSystem.getState().setTerms), 6 * 60 * 60 * 1000)
    const offs = [
      api.onJobUpdate((u) => queueUpdate(u)),
      api.onQueueStats((s) => useSystem.getState().setStats(s)),
      api.onSystemLoad((l) => useSystem.getState().setLoad(l)),
      api.onOpenPaths((paths) => void useQueue.getState().addPaths(paths)),
      api.onUpdateState((u) => useSystem.getState().setUpdate(u)),
      api.onWatchFound(({ watchId, paths }) => void useQueue.getState().addWatched(watchId, paths)),
    ]
    // Subscribe first, then collect anything opened before the window was ready.
    void api.takeOpenPaths().then((paths) => useQueue.getState().addPaths(paths))
    // The main process runs the queue, so it needs the saved preferences.
    void api.setPreferences(useSettings.getState().preferences)
    offs.push(
      useSettings.subscribe((s, prev) => {
        if (s.preferences !== prev.preferences) void api.setPreferences(s.preferences)
      }),
    )
    return () => {
      window.clearInterval(termsTimer)
      for (const off of offs) off()
    }
  }, [])
}

/** Whole-window drop target for files and folders. */
function useFileDrop(): boolean {
  const [over, setOver] = useState(false)
  const depth = useRef(0)
  useEffect(() => {
    const hasFiles = (e: DragEvent): boolean => Array.from(e.dataTransfer?.types ?? []).includes('Files')
    const enter = (e: DragEvent): void => {
      if (!hasFiles(e)) return
      e.preventDefault()
      depth.current++
      setOver(true)
    }
    const leave = (e: DragEvent): void => {
      if (!hasFiles(e)) return
      depth.current = Math.max(0, depth.current - 1)
      if (depth.current === 0) setOver(false)
    }
    const overFn = (e: DragEvent): void => {
      if (!hasFiles(e)) return
      e.preventDefault()
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'
    }
    const drop = (e: DragEvent): void => {
      e.preventDefault()
      depth.current = 0
      setOver(false)
      const paths = Array.from(e.dataTransfer?.files ?? [])
        .map((f) => api.getPathForFile(f))
        .filter(Boolean)
      if (paths.length) void useQueue.getState().addPaths(paths)
    }
    window.addEventListener('dragenter', enter)
    window.addEventListener('dragleave', leave)
    window.addEventListener('dragover', overFn)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('dragenter', enter)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('dragover', overFn)
      window.removeEventListener('drop', drop)
    }
  }, [])
  return over
}

function useShortcuts(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const target = e.target as HTMLElement
      if (target.closest('input, textarea, [role="slider"], [role="combobox"]')) return
      // Dialogs, menus and pickers own their keys; so does any open dialog.
      if (target.closest('[role="dialog"], [role="alertdialog"], [role="menu"], [role="radiogroup"]')) return
      if (document.querySelector('[role="dialog"][data-state="open"], [role="alertdialog"]')) return
      // Arrows and Delete act on the file list only when focus is on it or nowhere in particular.
      const listKeys = e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Delete'
      if (listKeys && target !== document.body && !target.closest('[role="list"]')) return
      const q = useQueue.getState()
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        q.selectNext(1)
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        q.selectNext(-1)
      } else if (e.key === 'Delete' && q.selectedId) {
        q.remove(q.selectedId)
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') {
        e.preventDefault()
        void api.pickFiles().then((p) => q.addPaths(p))
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault()
        void q.start()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

export function App() {
  useBridge()
  useShortcuts()
  useApplyTheme()
  const dropping = useFileDrop()
  const empty = useQueue((s) => s.jobs.length === 0)

  return (
    <Tooltip.Provider delayDuration={350} skipDelayDuration={200}>
      <div className="flex h-full flex-col">
        <TopBar />
        <UpdateBanner />
        <div className="flex min-h-0 flex-1 bg-ground">
          {empty ? (
            <DropZone />
          ) : (
            <>
              <FileShelf />
              <PreviewPanel />
            </>
          )}
          <ActionPanel />
        </div>
        <StatusBar />
      </div>
      <FineTuneDrawer />
      <PowerCountdown />
      <TermsDialog />
      {dropping && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-ground/80">
          <div className="rounded-lg border border-ember bg-raised px-10 py-8 text-center shadow-[0_24px_60px_-20px_rgba(0,0,0,0.5)]">
            <p className="font-display text-[18px] font-semibold text-ink">Drop to add</p>
            <p className="mt-1 text-[12px] text-ink-3">Photos, videos and whole folders</p>
          </div>
        </div>
      )}
    </Tooltip.Provider>
  )
}
