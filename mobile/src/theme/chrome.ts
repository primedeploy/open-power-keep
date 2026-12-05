export type ResolvedTheme = 'light' | 'dark'

export type Chrome = {
  window: string
  shell: string
  fg: string
  muted: string
  selectedBg: string
  selectedFg: string
  pin: string
  hover: string
  hoverStrong: string
  border: string
  labelScrim: string
  picker: string
  pickerBorder: string
  overlay: string
  listAccent: string
  danger: string
  yellow: string
  card: string
  synced: string
}

export const CHROME: Record<ResolvedTheme, Chrome> = {
  light: {
    window: '#ffffff',
    shell: '#ffffff',
    fg: '#171717',
    muted: '#737373',
    selectedBg: 'rgba(254, 240, 138, 0.7)',
    selectedFg: '#171717',
    pin: '#2563eb',
    hover: 'rgba(0, 0, 0, 0.05)',
    hoverStrong: 'rgba(0, 0, 0, 0.1)',
    border: 'rgba(0, 0, 0, 0.1)',
    labelScrim: 'rgba(0, 0, 0, 0.1)',
    picker: '#ffffff',
    pickerBorder: 'rgba(0, 0, 0, 0.1)',
    overlay: 'rgba(0, 0, 0, 0.4)',
    listAccent: '#9333ea',
    danger: '#dc2626',
    yellow: '#facc15',
    card: '#ffffff',
    synced: '#86efac'
  },
  dark: {
    window: '#202124',
    shell: '#171717',
    fg: '#f5f5f5',
    muted: '#737373',
    selectedBg: 'rgba(253, 224, 71, 0.2)',
    selectedFg: '#fef9c3',
    pin: '#60a5fa',
    hover: 'rgba(255, 255, 255, 0.1)',
    hoverStrong: 'rgba(255, 255, 255, 0.15)',
    border: 'rgba(255, 255, 255, 0.1)',
    labelScrim: 'rgba(255, 255, 255, 0.15)',
    picker: '#262626',
    pickerBorder: 'rgba(255, 255, 255, 0.15)',
    overlay: 'rgba(0, 0, 0, 0.4)',
    listAccent: '#d8b4fe',
    danger: '#f87171',
    yellow: '#facc15',
    card: '#262626',
    synced: '#86efac'
  }
}
