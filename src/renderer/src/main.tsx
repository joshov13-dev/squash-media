import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { resolveTheme } from './lib/theme'
import { useSettings } from './store/settingsStore'
// Imported here rather than in CSS so the licence check sees the font package.
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import './index.css'

// Saved settings load synchronously, so the first paint is already in the right theme.
document.documentElement.dataset.theme = resolveTheme(useSettings.getState().theme)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
