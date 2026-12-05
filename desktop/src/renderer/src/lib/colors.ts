import { NOTE_COLORS } from '../../../shared/types'

export function colorValue(id: string, theme: 'light' | 'dark'): string {
  const found = NOTE_COLORS.find((c) => c.id === id) ?? NOTE_COLORS[0]
  return theme === 'dark' ? found.dark : found.light
}

export function borderValue(id: string, theme: 'light' | 'dark'): string {
  if (id !== 'default') return 'transparent'
  return theme === 'dark' ? '#5f6368' : '#dadce0'
}
