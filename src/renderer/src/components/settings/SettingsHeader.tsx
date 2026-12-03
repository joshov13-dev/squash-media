import { BookmarkPlus, RotateCcw, Trash2 } from 'lucide-react'
import type { Preset } from '@shared/presets'
import type { MediaJob } from '@shared/types'
import type { SettingsScope } from '@renderer/store/editors'
import { IconButton, Segmented, Select } from '../ui/controls'
import { NamePopover } from '../ui/NamePopover'

/**
 * Top of the Photos and Videos tabs: whether changes apply to every file or
 * only the selected one, the preset picker, and ways to save or reset.
 */
export function SettingsHeader<T>({
  kind,
  job,
  scope,
  onScope,
  presets,
  presetId,
  onPreset,
  onReset,
  onSavePreset,
  onDeletePreset,
}: {
  kind: 'photo' | 'video'
  job?: MediaJob
  scope: SettingsScope
  onScope: (scope: SettingsScope) => void
  presets: Preset<T>[]
  presetId: string | null
  onPreset: (preset: Preset<T>) => void
  onReset: () => void
  onSavePreset: (name: string) => void
  onDeletePreset: (id: string) => void
}) {
  const active = presets.find((p) => p.id === presetId)
  return (
    <div className="space-y-2.5 px-4 pt-3 pb-1">
      {job && (
        <Segmented
          value={scope}
          onChange={onScope}
          options={[
            { value: 'all', label: `All ${kind}s`, hint: `These settings apply to every ${kind} that has no settings of its own` },
            { value: 'file', label: `This ${kind} only`, hint: `Give ${job.fileName} its own settings` },
          ]}
        />
      )}
      <div className="flex items-center gap-0.5">
        <div className="mr-1 min-w-0 flex-1">
          <Select
            ariaLabel="Preset"
            value={presetId ?? ''}
            placeholder="Your own settings"
            onChange={(id) => {
              const preset = presets.find((p) => p.id === id)
              if (preset) onPreset(preset)
            }}
            options={presets.map((p) => ({ value: p.id, label: p.name, detail: p.builtIn ? undefined : 'yours' }))}
          />
        </div>
        {scope === 'all' && (
          <NamePopover
            label="Name for this preset"
            placeholder={kind === 'photo' ? 'e.g. Blog photos' : 'e.g. Game clips'}
            submit="Save preset"
            onSave={onSavePreset}
          >
            <span>
              <IconButton label={`Save these ${kind} settings as a preset`}>
                <BookmarkPlus size={15} />
              </IconButton>
            </span>
          </NamePopover>
        )}
        {active && !active.builtIn && (
          <IconButton label={`Delete the "${active.name}" preset`} onClick={() => onDeletePreset(active.id)}>
            <Trash2 size={14} />
          </IconButton>
        )}
        <IconButton label="Back to the default settings" onClick={onReset}>
          <RotateCcw size={14} />
        </IconButton>
      </div>
      {active && <p className="text-[12px] leading-snug text-ink-3">{active.description}</p>}
      {scope === 'file' && job && (
        <p className="truncate text-[12px] text-ember" title={job.fileName}>
          Only changes {job.fileName}
        </p>
      )}
    </div>
  )
}
