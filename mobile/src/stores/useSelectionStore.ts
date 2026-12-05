import { create } from 'zustand'

let clearTimer: ReturnType<typeof setTimeout> | null = null

type SelectionState = {
  text: string
  setSelection: (text: string) => void
}

export const useSelectionStore = create<SelectionState>((set) => ({
  text: '',
  setSelection: (text) => {
    if (clearTimer) {
      clearTimeout(clearTimer)
      clearTimer = null
    }
    if (text) {
      set({ text })
      return
    }
    // Blur/caret collapse fires before the copy button press; keep the last range briefly.
    clearTimer = setTimeout(() => {
      set({ text: '' })
      clearTimer = null
    }, 400)
  }
}))
