import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { CODECS, isCodecAllowedInContainer } from '@shared/codecs'
import {
  DEFAULT_IMAGE_CONFIG,
  DEFAULT_OUTPUT,
  DEFAULT_PREFERENCES,
  DEFAULT_VIDEO_CONFIG,
  GOALS,
  IMAGE_PRESETS,
  VIDEO_PRESETS,
  type Goal,
  type Preset,
  type SavedSetup,
} from '@shared/presets'
import type { AppPreferences, ImageJobConfig, OutputSettings, VideoJobConfig } from '@shared/types'

export type SettingsTab = 'quick' | 'image' | 'video' | 'output'

/** Light, dark, or whatever the operating system is set to. */
export type ThemeChoice = 'system' | 'light' | 'dark'

interface SettingsState {
  image: ImageJobConfig
  video: VideoJobConfig
  output: OutputSettings
  imagePresetId: string | null
  videoPresetId: string | null
  customImagePresets: Preset<ImageJobConfig>[]
  customVideoPresets: Preset<VideoJobConfig>[]
  tab: SettingsTab
  /** The Quick tab goal the shared settings came from. Null once edited by hand, or when Custom is picked. */
  goalId: string | null
  /** The user's own presets behind the Custom tile, each with photo and video settings. */
  savedSetups: SavedSetup[]
  /** The Custom preset last loaded or saved. Kept while its settings are edited, so it can be updated. */
  setupId: string | null
  preferences: AppPreferences
  theme: ThemeChoice
  /** Whether the advanced settings drawer is open. */
  fineTuneOpen: boolean

  setImage: (patch: Partial<ImageJobConfig>) => void
  setImageResize: (patch: Partial<ImageJobConfig['resize']>) => void
  setVideo: (patch: Partial<VideoJobConfig>) => void
  setOutput: (patch: Partial<OutputSettings>) => void
  applyImagePreset: (preset: Preset<ImageJobConfig>) => void
  applyVideoPreset: (preset: Preset<VideoJobConfig>) => void
  saveImagePreset: (name: string) => void
  saveVideoPreset: (name: string) => void
  deletePreset: (id: string) => void
  setTab: (tab: SettingsTab) => void
  resetImage: () => void
  resetVideo: () => void
  resetOutput: () => void
  applyGoal: (goal: Goal) => void
  /** Pick the Custom tile: keep the current settings and stop following a goal. */
  chooseCustom: () => void
  applySetup: (id: string) => void
  /** Save the current photo and video settings as a new Custom preset and select it. */
  saveSetup: (name: string) => void
  /** Overwrite a Custom preset with the current settings. */
  updateSetup: (id: string) => void
  deleteSetup: (id: string) => void
  setPreferences: (patch: Partial<AppPreferences>) => void
  setTheme: (theme: ThemeChoice) => void
  setFineTuneOpen: (open: boolean) => void
  /** Everything back to how it was on first launch. Saved presets, Custom presets and the theme are kept. */
  resetAll: () => void
}

/** Keep codec, container and quality scale consistent after any change. */
export function normaliseVideo(prev: VideoJobConfig, next: VideoJobConfig): VideoJobConfig {
  const v = { ...next }
  if (!isCodecAllowedInContainer(v.codec, v.container)) {
    // Prefer changing the container when the user picked a codec, and vice versa.
    if (prev.codec !== v.codec) v.container = CODECS[v.codec].containers[0]
    else v.codec = v.container === 'webm' ? 'vp9' : 'h264'
  }
  if (prev.codec !== v.codec && next.crf === prev.crf) v.crf = CODECS[v.codec].crfDefault
  v.crf = Math.min(CODECS[v.codec].crfMax, Math.max(CODECS[v.codec].crfMin, v.crf))
  if (v.container === 'webm' && v.audioCodec === 'aac') v.audioCodec = 'opus'
  return v
}

let presetCounter = 0
const newId = (kind: string): string => `${kind}-custom-${Date.now().toString(36)}-${presetCounter++}`

export const useSettings = create<SettingsState>()(
  persist(
    (set, get) => ({
      image: DEFAULT_IMAGE_CONFIG,
      video: DEFAULT_VIDEO_CONFIG,
      output: DEFAULT_OUTPUT,
      imagePresetId: IMAGE_PRESETS[0].id,
      videoPresetId: VIDEO_PRESETS[0].id,
      customImagePresets: [],
      customVideoPresets: [],
      tab: 'quick',
      goalId: GOALS[0].id,
      savedSetups: [],
      setupId: null,
      preferences: DEFAULT_PREFERENCES,
      theme: 'system',
      fineTuneOpen: false,

      setImage: (patch) => set((s) => ({ image: { ...s.image, ...patch }, imagePresetId: null, goalId: null })),
      setImageResize: (patch) => set((s) => ({ image: { ...s.image, resize: { ...s.image.resize, ...patch } }, imagePresetId: null, goalId: null })),
      setVideo: (patch) =>
        set((s) => {
          // Switching between the graphics card and the CPU, or keeping the
          // location, is not a change of goal.
          const onlyEncoder = Object.keys(patch).every((k) => k === 'encoderMode' || k === 'keepLocation')
          return {
            video: normaliseVideo(s.video, { ...s.video, ...patch }),
            videoPresetId: onlyEncoder ? s.videoPresetId : null,
            goalId: onlyEncoder ? s.goalId : null,
          }
        }),
      setOutput: (patch) => set((s) => ({ output: { ...s.output, ...patch } })),

      applyImagePreset: (preset) => set({ image: { ...preset.config, resize: { ...preset.config.resize } }, imagePresetId: preset.id, goalId: null }),
      applyVideoPreset: (preset) =>
        set((s) => ({
          // Keep the GPU choice: presets describe the result, not the hardware.
          video: normaliseVideo(s.video, { ...preset.config, encoderMode: s.video.encoderMode, keepLocation: s.video.keepLocation }),
          videoPresetId: preset.id,
          goalId: null,
        })),

      saveImagePreset: (name) => {
        const preset: Preset<ImageJobConfig> = { id: newId('img'), name, description: 'Saved preset', config: get().image }
        set((s) => ({ customImagePresets: [...s.customImagePresets, preset], imagePresetId: preset.id }))
      },
      saveVideoPreset: (name) => {
        const preset: Preset<VideoJobConfig> = { id: newId('vid'), name, description: 'Saved preset', config: get().video }
        set((s) => ({ customVideoPresets: [...s.customVideoPresets, preset], videoPresetId: preset.id }))
      },
      deletePreset: (id) =>
        set((s) => ({
          customImagePresets: s.customImagePresets.filter((p) => p.id !== id),
          customVideoPresets: s.customVideoPresets.filter((p) => p.id !== id),
          imagePresetId: s.imagePresetId === id ? null : s.imagePresetId,
          videoPresetId: s.videoPresetId === id ? null : s.videoPresetId,
        })),
      setTab: (tab) => set({ tab }),
      resetImage: () => set({ image: DEFAULT_IMAGE_CONFIG, imagePresetId: IMAGE_PRESETS[0].id }),
      resetVideo: () =>
        set((s) => ({
          video: { ...DEFAULT_VIDEO_CONFIG, encoderMode: s.video.encoderMode, keepLocation: s.video.keepLocation },
          videoPresetId: VIDEO_PRESETS[0].id,
        })),
      resetOutput: () => set({ output: DEFAULT_OUTPUT }),
      applyGoal: (goal) =>
        set((s) => ({
          image: { ...goal.image, resize: { ...goal.image.resize } },
          video: normaliseVideo(s.video, { ...goal.video, encoderMode: s.video.encoderMode, keepLocation: s.video.keepLocation }),
          imagePresetId: goal.imagePresetId ?? null,
          videoPresetId: goal.videoPresetId ?? null,
          goalId: goal.id,
          setupId: null,
        })),
      chooseCustom: () => set({ goalId: null }),
      applySetup: (id) =>
        set((s) => {
          const setup = s.savedSetups.find((p) => p.id === id)
          if (!setup) return {}
          return {
            image: { ...setup.image, resize: { ...setup.image.resize } },
            // Keep this computer's encoder and the user's location choice.
            video: normaliseVideo(s.video, { ...setup.video, encoderMode: s.video.encoderMode, keepLocation: s.video.keepLocation }),
            imagePresetId: null,
            videoPresetId: null,
            goalId: null,
            setupId: id,
          }
        }),
      saveSetup: (name) =>
        set((s) => {
          const setup: SavedSetup = { id: newId('setup'), name, image: { ...s.image, resize: { ...s.image.resize } }, video: { ...s.video } }
          return { savedSetups: [...s.savedSetups, setup], setupId: setup.id, goalId: null }
        }),
      updateSetup: (id) =>
        set((s) => ({
          savedSetups: s.savedSetups.map((p) => (p.id === id ? { ...p, image: { ...s.image, resize: { ...s.image.resize } }, video: { ...s.video } } : p)),
        })),
      deleteSetup: (id) => set((s) => ({ savedSetups: s.savedSetups.filter((p) => p.id !== id), setupId: s.setupId === id ? null : s.setupId })),
      setPreferences: (patch) => set((s) => ({ preferences: { ...s.preferences, ...patch } })),
      setTheme: (theme) => set({ theme }),
      setFineTuneOpen: (fineTuneOpen) => set({ fineTuneOpen }),
      resetAll: () =>
        set({
          image: DEFAULT_IMAGE_CONFIG,
          video: DEFAULT_VIDEO_CONFIG,
          output: DEFAULT_OUTPUT,
          imagePresetId: IMAGE_PRESETS[0].id,
          videoPresetId: VIDEO_PRESETS[0].id,
          goalId: GOALS[0].id,
          setupId: null,
          preferences: DEFAULT_PREFERENCES,
          tab: 'quick',
        }),
    }),
    {
      name: 'squashmedia-settings',
      version: 5,
      // The drawer always starts closed.
      partialize: (s) => ({ ...s, fineTuneOpen: false }),
      // Version 1 defaulted videos to the CPU. "Auto" uses the graphics card
      // when there is one, and still falls back to the CPU when there is not.
      migrate: (persisted, version) => {
        const p = (persisted ?? {}) as Partial<SettingsState>
        if (version < 2 && p.video?.encoderMode === 'cpu') p.video = { ...p.video, encoderMode: 'auto' }
        // Version 3 swapped the name ending for a full name pattern.
        if (version < 3 && p.output) {
          const { suffix, ...rest } = p.output as OutputSettings & { suffix?: string }
          p.output = { ...rest, nameTemplate: `{name}${suffix?.trim() || '_compressed'}` }
        }
        // Version 4 merged the Simple and Normal views into one window.
        if (version < 4) delete (p as Partial<SettingsState> & { view?: unknown }).view
        // Version 5 added Custom presets (photo and video settings saved together).
        if (version < 5) {
          p.savedSetups = []
          p.setupId = null
        }
        return p as SettingsState
      },
      // Merge saved settings over defaults so new fields get sensible values.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<SettingsState>
        return {
          ...current,
          ...p,
          image: { ...current.image, ...p.image, resize: { ...current.image.resize, ...p.image?.resize } },
          video: { ...current.video, ...p.video },
          output: { ...current.output, ...p.output },
          preferences: { ...current.preferences, ...p.preferences },
          savedSetups: Array.isArray(p.savedSetups) ? p.savedSetups : current.savedSetups,
        }
      },
    },
  ),
)

export const allImagePresets = (custom: Preset<ImageJobConfig>[]): Preset<ImageJobConfig>[] => [...IMAGE_PRESETS, ...custom]
export const allVideoPresets = (custom: Preset<VideoJobConfig>[]): Preset<VideoJobConfig>[] => [...VIDEO_PRESETS, ...custom]
