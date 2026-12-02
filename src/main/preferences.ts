import { readFileSync } from 'node:fs'
import { mkdir, rename, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import { dirname } from 'node:path'
import { DEFAULT_PREFERENCES } from '@shared/presets'
import { isPlainVersion } from './updateCore'
import type { AppPreferences } from '@shared/types'

let current: AppPreferences = { ...DEFAULT_PREFERENCES }
let file: string | null = null
let listeners: Array<(prefs: AppPreferences) => void> = []

export function getPreferences(): AppPreferences {
  return current
}

function clamp(p: AppPreferences): AppPreferences {
  return {
    ...p,
    videosAtOnce: Math.max(1, Math.min(4, Math.round(p.videosAtOnce) || 1)),
    photosAtOnce: Math.max(0, Math.min(16, Math.round(p.photosAtOnce) || 0)),
    watchFolders: Array.isArray(p.watchFolders) ? p.watchFolders : [],
    skippedVersion: isPlainVersion(p.skippedVersion) ? p.skippedVersion : undefined,
  }
}

/** Read a saved copy, falling back to the defaults for anything missing. */
export function readPreferencesFile(path: string): AppPreferences {
  try {
    return clamp({ ...DEFAULT_PREFERENCES, ...(JSON.parse(readFileSync(path, 'utf8')) as Partial<AppPreferences>) })
  } catch {
    return { ...DEFAULT_PREFERENCES }
  }
}

/**
 * Keep a copy in the settings folder so the command line and AI server use
 * the same choices (low priority, videos at once, and so on) as the app.
 */
export function usePreferencesFile(path: string): void {
  file = path
  current = readPreferencesFile(path)
}

/** Called with the new preferences after every change. */
export function onPreferencesChanged(cb: (prefs: AppPreferences) => void): () => void {
  listeners.push(cb)
  return () => {
    listeners = listeners.filter((l) => l !== cb)
  }
}

/** The UI owns the saved copy and sends it here on start and on every change. */
export function setPreferences(next: Partial<AppPreferences>): void {
  const merged = clamp({ ...current, ...next })
  const priorityChanged = merged.lowPriority !== current.lowPriority
  current = merged
  if (priorityChanged) applyOwnPriority()
  for (const l of listeners) l(current)
  if (file) scheduleSave(file)
}

// Dragging a slider sends a change per frame. Writes go one at a time, a
// moment after the last change, so two never interleave in the same file.
let saveTimer: NodeJS.Timeout | null = null
let saving: Promise<void> = Promise.resolve()
let tempCounter = 0

function scheduleSave(path: string): void {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    saveTimer = null
    saving = saving.then(() => save(path, current))
  }, 150)
}

/** Write any pending change now. Used before quitting, and by tests. */
export async function flushPreferences(): Promise<void> {
  if (saveTimer && file) {
    clearTimeout(saveTimer)
    saveTimer = null
    const path = file
    saving = saving.then(() => save(path, current))
  }
  await saving
}

async function save(path: string, prefs: AppPreferences): Promise<void> {
  const temp = `${path}.${process.pid}.${++tempCounter}.tmp`
  try {
    await mkdir(dirname(path), { recursive: true })
    await writeFile(temp, JSON.stringify(prefs, null, 2))
    await rename(temp, path)
  } catch {
    // Only the command line reads this copy; the app keeps its own.
    await rm(temp, { force: true }).catch(() => undefined)
  }
}

/** Photos are compressed inside this process, so its own priority matters too. */
export function applyOwnPriority(): void {
  const { PRIORITY_BELOW_NORMAL, PRIORITY_NORMAL } = os.constants.priority
  try {
    os.setPriority(0, current.lowPriority ? PRIORITY_BELOW_NORMAL : PRIORITY_NORMAL)
  } catch {
    // Raising priority back can need extra rights on some systems.
  }
}
