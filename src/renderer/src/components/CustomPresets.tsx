import { BookmarkPlus, Check, RefreshCw, SlidersHorizontal, Trash2 } from 'lucide-react'
import { matchesSetup } from '@shared/presets'
import { cn } from '@renderer/lib/cn'
import { useSettings } from '@renderer/store/settingsStore'
import { Button, IconButton } from './ui/controls'
import { NamePopover } from './ui/NamePopover'

/**
 * Shown under the goal tiles when Custom is picked: the user's saved presets,
 * each with its own photo and video settings, and ways to save, update or
 * delete them.
 */
export function CustomPresets() {
  const setups = useSettings((s) => s.savedSetups)
  const setupId = useSettings((s) => s.setupId)
  const image = useSettings((s) => s.image)
  const video = useSettings((s) => s.video)
  const applySetup = useSettings((s) => s.applySetup)
  const saveSetup = useSettings((s) => s.saveSetup)
  const updateSetup = useSettings((s) => s.updateSetup)
  const deleteSetup = useSettings((s) => s.deleteSetup)
  const setFineTuneOpen = useSettings((s) => s.setFineTuneOpen)
  const active = setups.find((p) => p.id === setupId)
  const changed = active ? !matchesSetup(active, image, video) : false

  return (
    <div className="space-y-2.5 rounded-lg border border-line bg-raised p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[12px] font-semibold text-ink">Your presets</h3>
        <Button size="sm" variant="plain" onClick={() => setFineTuneOpen(true)}>
          <SlidersHorizontal size={13} /> Change settings
        </Button>
      </div>

      {setups.length === 0 ? (
        <p className="text-[12px] leading-snug text-ink-3">
          Set up photos and videos how you like in Change settings, then save them here. Next time it is one click.
        </p>
      ) : (
        <ul className="space-y-1" aria-label="Your presets">
          {setups.map((p) => {
            const on = p.id === setupId
            return (
              <li key={p.id} className="group flex items-center gap-1">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => applySetup(p.id)}
                  className={cn(
                    'flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-left text-[12px] font-medium transition-colors',
                    on ? 'bg-ember-3 text-ink' : 'text-ink-2 hover:bg-hover hover:text-ink',
                  )}
                >
                  <Check size={13} className={cn('shrink-0 text-ember', !on && 'invisible')} />
                  <span className="truncate">{p.name}</span>
                </button>
                <IconButton label={`Delete the "${p.name}" preset`} onClick={() => deleteSetup(p.id)}>
                  <Trash2 size={13} />
                </IconButton>
              </li>
            )
          })}
        </ul>
      )}

      {active && changed && (
        <div className="flex items-center gap-2 rounded-md bg-ground px-2.5 py-2">
          <p className="min-w-0 flex-1 text-[12px] leading-snug text-ink-3">Settings changed since you picked “{active.name}”.</p>
          <Button size="sm" onClick={() => updateSetup(active.id)}>
            <RefreshCw size={12} /> Update
          </Button>
        </div>
      )}

      <NamePopover label="Name for this preset" placeholder="e.g. Holiday videos" submit="Save preset" align="start" onSave={saveSetup}>
        <Button size="sm" className="w-full">
          <BookmarkPlus size={13} /> Save current settings as a preset
        </Button>
      </NamePopover>
    </div>
  )
}
