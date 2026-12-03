import {
  Bookmark,
  Feather,
  FolderOpen,
  Gem,
  Mail,
  MessageCircle,
  MonitorPlay,
  Play,
  Share2,
  Shrink,
  SlidersHorizontal,
  Square,
  type LucideIcon,
} from 'lucide-react'
import { formatBytes } from '@shared/format'
import { exampleName } from '@shared/naming'
import { goalDescription, GOALS } from '@shared/presets'
import type { OutputMode } from '@shared/types'
import { api } from '@renderer/lib/api'
import { cn } from '@renderer/lib/cn'
import { useQueue, useQueueKinds, useRunState } from '@renderer/store/queueStore'
import { useSettings } from '@renderer/store/settingsStore'
import { CustomPresets } from './CustomPresets'
import { binName } from './HelpPopover'
import { Button, onRadioKeys, Segmented, Tip } from './ui/controls'

/** Each goal as a tile: an icon and two words. The full explanation is the tooltip. */
const TILES: Record<string, { icon: LucideIcon; label: string }> = {
  'goal-smaller': { icon: Shrink, label: 'Same look' },
  'goal-1080p': { icon: MonitorPlay, label: 'Up to 1080p' },
  'goal-share': { icon: Share2, label: 'Share online' },
  'goal-smallest': { icon: Feather, label: 'Smallest' },
  'goal-discord': { icon: MessageCircle, label: 'Discord' },
  'goal-email': { icon: Mail, label: 'Email' },
  'goal-quality': { icon: Gem, label: 'Best quality' },
}

function Heading({ children }: { children: string }) {
  return <h2 className="text-[13px] font-semibold text-ink">{children}</h2>
}

export function ActionPanel() {
  const goalId = useSettings((s) => s.goalId)
  const applyGoal = useSettings((s) => s.applyGoal)
  const chooseCustom = useSettings((s) => s.chooseCustom)
  const output = useSettings((s) => s.output)
  const setOutput = useSettings((s) => s.setOutput)
  const setFineTuneOpen = useSettings((s) => s.setFineTuneOpen)
  const kinds = useQueueKinds()
  const start = useQueue((s) => s.start)
  const stopAll = useQueue((s) => s.stopAll)
  const waitingBytes = useQueue((s) =>
    s.jobs.filter((j) => j.status === 'pending' || j.status === 'failed' || j.status === 'cancelled').reduce((n, j) => n + j.sizeBytes, 0),
  )
  const { running, runnable } = useRunState()
  const hasJobs = useQueue((s) => s.jobs.length > 0)
  const where: OutputMode = output.mode === 'folder' && output.folder ? 'folder' : output.mode === 'overwrite' ? 'overwrite' : 'suffix'
  const activeGoal = GOALS.find((g) => g.id === goalId)
  const custom = !activeGoal

  const chooseFolder = async (): Promise<void> => {
    const folder = await api.chooseOutputFolder()
    if (folder) setOutput({ folder, mode: 'folder' })
  }
  const pickWhere = (mode: OutputMode): void => {
    if (mode === 'folder' && !output.folder) void chooseFolder()
    else setOutput({ mode })
  }

  return (
    <aside aria-label="How to compress" className="flex w-[320px] shrink-0 flex-col border-l border-line bg-panel">
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-4 pt-4 pb-4">
        <section className="space-y-2.5">
          <Heading>What are they for?</Heading>
          <div role="radiogroup" aria-label="What the files are for" onKeyDown={onRadioKeys} className="grid grid-cols-3 gap-1.5">
            {GOALS.map((goal) => {
              const tile = TILES[goal.id]
              if (!tile) return null
              const Icon = tile.icon
              const active = goal.id === goalId
              return (
                <Tip key={goal.id} label={goalDescription(goal, kinds)}>
                  {/** biome-ignore lint/a11y/useSemanticElements: styled ARIA role on purpose; revisit with the UI kit */}
                  <button
                    type="button"
                    role="radio"
                    aria-checked={active}
                    tabIndex={active ? 0 : -1}
                    aria-label={goal.name}
                    onClick={() => applyGoal(goal)}
                    className={cn(
                      'flex h-[68px] flex-col items-center justify-center gap-1.5 rounded-lg border text-[12px] font-medium transition-colors',
                      active ? 'border-ember bg-ember-3 text-ink' : 'border-line bg-raised text-ink-2 hover:border-ink-3 hover:text-ink',
                    )}
                  >
                    <Icon size={18} strokeWidth={1.75} className={active ? 'text-ember' : 'text-ink-3'} />
                    {tile.label}
                  </button>
                </Tip>
              )
            })}
            <Tip label="Your own settings. Save them as presets to use again with one click.">
              {/** biome-ignore lint/a11y/useSemanticElements: styled ARIA role on purpose; revisit with the UI kit */}
              <button
                type="button"
                role="radio"
                aria-checked={custom}
                tabIndex={custom ? 0 : -1}
                aria-label="Custom"
                onClick={chooseCustom}
                className={cn(
                  'flex h-[68px] flex-col items-center justify-center gap-1.5 rounded-lg border text-[12px] font-medium transition-colors',
                  custom ? 'border-ember bg-ember-3 text-ink' : 'border-line bg-raised text-ink-2 hover:border-ink-3 hover:text-ink',
                )}
              >
                <Bookmark size={18} strokeWidth={1.75} className={custom ? 'text-ember' : 'text-ink-3'} />
                Custom
              </button>
            </Tip>
          </div>
          {activeGoal ? <p className="text-[12px] leading-snug text-ink-3">{goalDescription(activeGoal, kinds)}</p> : <CustomPresets />}
        </section>

        <section className="space-y-2.5">
          <Heading>Save new files</Heading>
          <Segmented
            value={where}
            onChange={pickWhere}
            options={[
              { value: 'suffix' as const, label: 'Same folder' },
              { value: 'folder' as const, label: 'Other folder' },
              { value: 'overwrite' as const, label: 'Replace' },
            ]}
          />
          <p className="text-[12px] leading-snug text-ink-3">
            {where === 'suffix' && <>Named like {exampleName(output.nameTemplate)}. Originals untouched.</>}
            {where === 'folder' && <>All new copies go in one folder. Originals untouched.</>}
            {where === 'overwrite' && <>Originals go to the {binName()}. History can bring them back.</>}
          </p>
          {where === 'folder' && (
            <div className="flex items-center gap-2">
              <span
                className="min-w-0 flex-1 truncate rounded-md border border-line bg-raised px-2.5 py-1.5 text-[12px] text-ink-2"
                title={output.folder ?? ''}
              >
                {output.folder}
              </span>
              <Button size="sm" onClick={() => void chooseFolder()}>
                <FolderOpen size={13} /> Change
              </Button>
            </div>
          )}
        </section>

        <button
          type="button"
          onClick={() => setFineTuneOpen(true)}
          className="flex w-full items-center gap-2.5 rounded-lg border border-line bg-raised px-3 py-2.5 text-left hover:border-ink-3"
        >
          <SlidersHorizontal size={16} className="text-ink-3" />
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-medium text-ink">Fine-tune</span>
            <span className="block truncate text-[12px] text-ink-3">Format, quality, size, trim, names</span>
          </span>
        </button>
      </div>

      <div className="shrink-0 border-t border-line px-4 pt-3 pb-4">
        {running ? (
          <Button variant="primary" onClick={stopAll} className="h-11 w-full text-[14px]">
            <Square size={12} strokeWidth={2.5} /> Stop
          </Button>
        ) : (
          <Button variant="primary" onClick={() => void start()} disabled={!runnable} className="h-11 w-full text-[14px]">
            <Play size={13} strokeWidth={2.5} className="fill-current" />
            {runnable ? `Compress ${runnable} ${runnable === 1 ? 'file' : 'files'}` : 'Compress'}
          </Button>
        )}
        <p className="num mt-2 text-center text-[12px] text-ink-3">
          {running
            ? 'Stopping keeps the files that already finished.'
            : runnable
              ? `${formatBytes(waitingBytes)} to squash · Ctrl+Enter`
              : hasJobs
                ? 'All done. Add more files to go again.'
                : 'Add files first'}
        </p>
      </div>
    </aside>
  )
}
