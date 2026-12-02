import { useEffect } from 'react'
import { useSettings, type ThemeChoice } from '@renderer/store/settingsStore'

const dark = (): MediaQueryList => window.matchMedia('(prefers-color-scheme: dark)')

export function resolveTheme(choice: ThemeChoice): 'light' | 'dark' {
  if (choice === 'system') return dark().matches ? 'dark' : 'light'
  return choice
}

/** Keeps <html data-theme> in step with the setting, and with the system when set to follow it. */
export function useApplyTheme(): void {
  const choice = useSettings((s) => s.theme)
  useEffect(() => {
    const apply = (): void => {
      document.documentElement.dataset.theme = resolveTheme(choice)
    }
    apply()
    if (choice !== 'system') return
    const media = dark()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [choice])
}
