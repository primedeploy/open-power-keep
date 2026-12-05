import { Appearance } from 'react-native'
import { create } from 'zustand'
import { openKeepDatabase } from '@/db/client'
import { getSetting, setSetting } from '@/db/settings'
import type { SidebarFeatures, ThemeMode } from '@/shared/types'
import { CHROME, type Chrome, type ResolvedTheme } from '@/theme/chrome'

const FEATURES_KEY = 'sidebar_features'
const THEME_KEY = 'theme_mode'

const DEFAULT_FEATURES: SidebarFeatures = { notes: true, diagrams: true, kanban: true }

function resolve(mode: ThemeMode, system: ResolvedTheme): ResolvedTheme {
  return mode === 'system' ? system : mode
}

function readSystem(): ResolvedTheme {
  return Appearance.getColorScheme() === 'dark' ? 'dark' : 'light'
}

type AppState = {
  hydrated: boolean
  mode: ThemeMode
  system: ResolvedTheme
  resolved: ResolvedTheme
  chrome: Chrome
  features: SidebarFeatures
  hydrate: () => void
  setMode: (mode: ThemeMode) => void
  setSystem: (system: ResolvedTheme) => void
  setFeatures: (features: SidebarFeatures) => void
}

export const useAppStore = create<AppState>((set, get) => ({
  hydrated: false,
  mode: 'system',
  system: readSystem(),
  resolved: readSystem(),
  chrome: CHROME[readSystem()],
  features: DEFAULT_FEATURES,

  hydrate: () => {
    openKeepDatabase()
    const storedMode = getSetting(THEME_KEY)
    const mode: ThemeMode =
      storedMode === 'light' || storedMode === 'dark' || storedMode === 'system' ? storedMode : 'system'
    const system = readSystem()
    const resolved = resolve(mode, system)
    let features = DEFAULT_FEATURES
    const raw = getSetting(FEATURES_KEY)
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<SidebarFeatures>
        features = {
          notes: parsed.notes !== false,
          diagrams: parsed.diagrams !== false,
          kanban: parsed.kanban !== false
        }
      } catch {
        features = DEFAULT_FEATURES
      }
    }
    set({ hydrated: true, mode, system, resolved, chrome: CHROME[resolved], features })
  },

  setMode: (mode) => {
    setSetting(THEME_KEY, mode)
    const resolved = resolve(mode, get().system)
    set({ mode, resolved, chrome: CHROME[resolved] })
  },

  setSystem: (system) => {
    const resolved = resolve(get().mode, system)
    set({ system, resolved, chrome: CHROME[resolved] })
  },

  setFeatures: (features) => {
    setSetting(FEATURES_KEY, JSON.stringify(features))
    set({ features })
  }
}))
